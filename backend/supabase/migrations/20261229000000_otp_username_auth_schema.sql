-- ============================================================================
-- LivSync Phase 2: Dual OTP, Username/Phone/Email Auth & Profile Columns
-- ============================================================================
-- Adds username, email, phone, verification flags, phone OTP verification
-- table & RPCs, login identifier resolution, and credential completion RPC.
-- ============================================================================

-- ── 1. EXPAND PUBLIC.PROFILES COLUMNS ───────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS auth_setup_complete boolean NOT NULL DEFAULT false;

-- Enforce valid username format when set (3-24 chars, alphanumeric + underscore)
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_username_format_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_username_format_check
  CHECK (username IS NULL OR username ~ '^[a-zA-Z0-9_]{3,24}$');

-- Case-insensitive unique indexes for username and email, exact unique for phone
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL AND username <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email_lower
  ON public.profiles (lower(email))
  WHERE email IS NOT NULL AND email <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone_unique
  ON public.profiles (phone)
  WHERE phone IS NOT NULL AND phone <> '';

-- ── 2. UPDATE AUTH USER -> PROFILE SEED TRIGGER ─────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_phone text;
BEGIN
  v_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''),
    split_part(COALESCE(NEW.email, 'Member'), '@', 1)
  );
  v_phone := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'phone', NEW.phone, '')), '');

  INSERT INTO public.profiles (
    id,
    display_name,
    full_name,
    email,
    phone,
    email_verified,
    phone_verified,
    auth_setup_complete,
    profile_complete,
    is_visible
  )
  VALUES (
    NEW.id,
    v_name,
    v_name,
    NULLIF(lower(trim(COALESCE(NEW.email, ''))), ''),
    v_phone,
    (NEW.email_confirmed_at IS NOT NULL),
    (NEW.phone_confirmed_at IS NOT NULL),
    false,
    false,
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(public.profiles.email, EXCLUDED.email),
    phone = COALESCE(public.profiles.phone, EXCLUDED.phone),
    email_verified = public.profiles.email_verified OR EXCLUDED.email_verified,
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 3. PHONE OTP VERIFICATION TABLE (PRIVATE / RPC-ONLY) ────────────────────
CREATE TABLE IF NOT EXISTS public.phone_otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  expires_at timestamptz NOT NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.phone_otp_codes ENABLE ROW LEVEL SECURITY;
-- No direct table policies for anon/authenticated: all access goes through SECURITY DEFINER RPCs.
REVOKE ALL ON TABLE public.phone_otp_codes FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_phone_otp_codes_phone_created
  ON public.phone_otp_codes (phone, created_at DESC);

-- ── 4. SIGNUP AVAILABILITY CHECK RPC ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.check_signup_availability(
  p_email text,
  p_phone text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email text := lower(trim(COALESCE(p_email, '')));
  v_phone text := regexp_replace(trim(COALESCE(p_phone, '')), '[\s\-()]', '', 'g');
  v_email_taken boolean := false;
  v_phone_taken boolean := false;
BEGIN
  IF v_email <> '' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles WHERE lower(email) = v_email
      UNION ALL
      SELECT 1 FROM auth.users WHERE lower(email) = v_email
    ) INTO v_email_taken;
  END IF;

  IF v_phone <> '' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE regexp_replace(COALESCE(phone, ''), '[\s\-()]', '', 'g') = v_phone
    ) INTO v_phone_taken;
  END IF;

  RETURN jsonb_build_object(
    'email_taken', v_email_taken,
    'phone_taken', v_phone_taken
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_signup_availability(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_signup_availability(text, text) TO anon, authenticated;

-- ── 5. USERNAME AVAILABILITY CHECK RPC ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.check_username_available(p_username text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean text := lower(trim(COALESCE(p_username, '')));
  v_taken boolean := false;
BEGIN
  IF v_clean !~ '^[a-z0-9_]{3,24}$' THEN
    RETURN jsonb_build_object(
      'valid', false,
      'available', false,
      'reason', 'Username must be 3-24 characters using letters, numbers, or underscores.'
    );
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE lower(username) = v_clean
      AND (auth.uid() IS NULL OR id <> auth.uid())
  ) INTO v_taken;

  RETURN jsonb_build_object(
    'valid', true,
    'available', NOT v_taken,
    'reason', CASE WHEN v_taken THEN 'This username is already taken.' ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;

-- ── 6. REQUEST & VERIFY PHONE OTP RPCS ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.request_phone_otp(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone text := regexp_replace(trim(COALESCE(p_phone, '')), '[\s\-()]', '', 'g');
  v_code text;
  v_hash text;
BEGIN
  IF v_phone !~ '^\+?[1-9][0-9]{7,14}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Enter a valid phone number with country code (e.g. +919876543210).');
  END IF;

  -- Invalidate previous unverified OTPs for this phone
  DELETE FROM public.phone_otp_codes
  WHERE phone = v_phone AND verified_at IS NULL;

  -- Generate 6-digit numeric OTP
  v_code := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
  v_hash := encode(sha256(convert_to(v_phone || ':' || v_code, 'UTF8')), 'hex');

  INSERT INTO public.phone_otp_codes (phone, code_hash, expires_at)
  VALUES (v_phone, v_hash, now() + interval '10 minutes');

  -- Note: test_otp is returned so the app works while no external SMS provider is configured.
  -- Once an SMS Edge Function (e.g. Twilio) is connected, remove test_otp from the response.
  RETURN jsonb_build_object(
    'success', true,
    'expires_in_seconds', 600,
    'test_otp', v_code
  );
END;
$$;

REVOKE ALL ON FUNCTION public.request_phone_otp(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_phone_otp(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_phone_otp(p_phone text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone text := regexp_replace(trim(COALESCE(p_phone, '')), '[\s\-()]', '', 'g');
  v_code text := trim(COALESCE(p_code, ''));
  v_hash text;
  v_row public.phone_otp_codes%ROWTYPE;
BEGIN
  IF v_code !~ '^[0-9]{6}$' THEN
    RETURN jsonb_build_object('verified', false, 'error', 'Enter a valid 6-digit phone OTP.');
  END IF;

  SELECT * INTO v_row
  FROM public.phone_otp_codes
  WHERE phone = v_phone
    AND verified_at IS NULL
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('verified', false, 'error', 'No active phone OTP found. Please request a new code.');
  END IF;

  IF v_row.expires_at < now() THEN
    RETURN jsonb_build_object('verified', false, 'error', 'Phone OTP has expired. Please request a new code.');
  END IF;

  IF v_row.attempts >= v_row.max_attempts THEN
    RETURN jsonb_build_object('verified', false, 'error', 'Too many failed attempts. Please request a new phone OTP.');
  END IF;

  v_hash := encode(sha256(convert_to(v_phone || ':' || v_code, 'UTF8')), 'hex');

  IF v_hash <> v_row.code_hash THEN
    UPDATE public.phone_otp_codes
    SET attempts = attempts + 1
    WHERE id = v_row.id;
    RETURN jsonb_build_object('verified', false, 'error', 'Incorrect phone OTP. Please try again.');
  END IF;

  UPDATE public.phone_otp_codes
  SET verified_at = now()
  WHERE id = v_row.id;

  RETURN jsonb_build_object('verified', true, 'error', NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.verify_phone_otp(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_phone_otp(text, text) TO anon, authenticated;

-- ── 7. RESOLVE LOGIN IDENTIFIER (USERNAME / EMAIL / PHONE -> EMAIL) ─────────
CREATE OR REPLACE FUNCTION public.resolve_login_email(p_identifier text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_raw text := trim(COALESCE(p_identifier, ''));
  v_lower text := lower(v_raw);
  v_clean_phone text := regexp_replace(v_raw, '[\s\-()]', '', 'g');
  v_email text;
BEGIN
  IF v_raw = '' THEN
    RETURN NULL;
  END IF;

  -- Strip leading @ if user typed @username
  IF left(v_lower, 1) = '@' THEN
    v_lower := substr(v_lower, 2);
  END IF;

  -- 1. Direct email match
  IF position('@' IN v_lower) > 0 THEN
    SELECT COALESCE(p.email, u.email) INTO v_email
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE lower(u.email) = v_lower OR lower(p.email) = v_lower
    LIMIT 1;
    RETURN v_email;
  END IF;

  -- 2. Phone number match (digits with optional +)
  IF v_clean_phone ~ '^\+?[0-9]{7,15}$' THEN
    SELECT COALESCE(p.email, u.email) INTO v_email
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE regexp_replace(COALESCE(p.phone, ''), '[\s\-()]', '', 'g') = v_clean_phone
       OR (
         length(regexp_replace(v_clean_phone, '^\+', '', 'g')) = 10
         AND right(regexp_replace(COALESCE(p.phone, ''), '[^0-9]', '', 'g'), 10) = regexp_replace(v_clean_phone, '^\+', '', 'g')
       )
    LIMIT 1;
    RETURN v_email;
  END IF;

  -- 3. Username match
  SELECT COALESCE(p.email, u.email) INTO v_email
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE lower(p.username) = v_lower
  LIMIT 1;

  RETURN v_email;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_login_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_login_email(text) TO anon, authenticated;

-- ── 8. COMPLETE USERNAME & CREDENTIALS SETUP RPC ────────────────────────────
CREATE OR REPLACE FUNCTION public.complete_auth_credentials(
  p_username text,
  p_full_name text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_phone_verified boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text := lower(trim(COALESCE(p_username, '')));
  v_name text := NULLIF(trim(COALESCE(p_full_name, '')), '');
  v_phone text := NULLIF(regexp_replace(trim(COALESCE(p_phone, '')), '[\s\-()]', '', 'g'), '');
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated.');
  END IF;

  IF v_username !~ '^[a-z0-9_]{3,24}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Username must be 3-24 characters (letters, numbers, underscores).');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE lower(username) = v_username AND id <> v_uid
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'This username is already taken.');
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  UPDATE public.profiles
  SET
    username = v_username,
    display_name = COALESCE(v_name, display_name),
    full_name = COALESCE(v_name, NULLIF(full_name, ''), display_name),
    email = COALESCE(lower(trim(v_email)), email),
    phone = COALESCE(v_phone, phone),
    email_verified = true,
    phone_verified = phone_verified OR COALESCE(p_phone_verified, false),
    auth_setup_complete = true,
    updated_at = now()
  WHERE id = v_uid;

  RETURN jsonb_build_object('success', true, 'error', NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.complete_auth_credentials(text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_auth_credentials(text, text, text, boolean) TO authenticated;
