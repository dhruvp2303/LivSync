-- ============================================================================
-- LivSync: 2-Minute Expiry for 6-Digit Numeric OTP
-- ============================================================================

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

  DELETE FROM public.phone_otp_codes WHERE phone = v_phone AND verified_at IS NULL;

  v_code := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
  v_hash := encode(sha256(convert_to(v_phone || ':' || v_code, 'UTF8')), 'hex');

  INSERT INTO public.phone_otp_codes (phone, code_hash, expires_at)
  VALUES (v_phone, v_hash, now() + interval '2 minutes');

  RETURN jsonb_build_object('success', true, 'expires_in_seconds', 120, 'test_otp', v_code);
END;
$$;

REVOKE ALL ON FUNCTION public.request_phone_otp(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_phone_otp(text) TO anon, authenticated;
