-- ============================================================================
-- LivSync: Single-OTP Signup Support (Phone OR Email Verification)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.prepare_phone_verified_auth(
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
  v_verified boolean := false;
BEGIN
  IF v_email = '' OR v_phone = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Email and phone are required.');
  END IF;

  -- Confirm this phone number actually completed OTP verification recently
  SELECT EXISTS (
    SELECT 1 FROM public.phone_otp_codes
    WHERE phone = v_phone
      AND verified_at IS NOT NULL
      AND verified_at >= now() - interval '30 minutes'
  ) INTO v_verified;

  IF NOT v_verified THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Phone OTP verification not found or expired.');
  END IF;

  -- Only remove an unconfirmed, never-signed-in OTP stub matching both email and phone
  DELETE FROM auth.users
  WHERE lower(email) = v_email
    AND email_confirmed_at IS NULL
    AND last_sign_in_at IS NULL
    AND regexp_replace(COALESCE(raw_user_meta_data->>'phone', ''), '[\s\-()]', '', 'g') = v_phone;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.prepare_phone_verified_auth(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.prepare_phone_verified_auth(text, text) TO anon, authenticated;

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
  v_email_confirmed boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated.');
  END IF;
  IF v_username !~ '^[a-z0-9_]{3,24}$' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Username must be 3-24 characters (letters, numbers, underscores).');
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = v_username AND id <> v_uid) THEN
    RETURN jsonb_build_object('success', false, 'error', 'This username is already taken.');
  END IF;

  SELECT email, (email_confirmed_at IS NOT NULL)
  INTO v_email, v_email_confirmed
  FROM auth.users WHERE id = v_uid;

  UPDATE public.profiles
  SET
    username = v_username,
    display_name = COALESCE(v_name, display_name),
    full_name = COALESCE(v_name, NULLIF(full_name, ''), display_name),
    email = COALESCE(lower(trim(v_email)), email),
    phone = COALESCE(v_phone, phone),
    email_verified = email_verified OR v_email_confirmed,
    phone_verified = phone_verified OR COALESCE(p_phone_verified, false),
    auth_setup_complete = true,
    updated_at = now()
  WHERE id = v_uid;

  RETURN jsonb_build_object('success', true, 'error', NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.complete_auth_credentials(text, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_auth_credentials(text, text, text, boolean) TO authenticated;
