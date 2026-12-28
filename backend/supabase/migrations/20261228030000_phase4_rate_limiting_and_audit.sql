-- ============================================================================
-- LivSync Phase 4: Distributed Rate Limiting (PostgreSQL) & Audit Hardening
-- ============================================================================
-- Non-destructive migration. Provides shared per-user rate limiting across
-- multiple client/Edge instances for sensitive actions.
--
-- ROLLBACK INSTRUCTIONS:
--   DROP FUNCTION IF EXISTS public.check_rate_limit(text, integer, integer);
--   DROP TABLE IF EXISTS public.api_rate_limits;
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  window_start timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, action)
);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- No direct client SELECT/INSERT/UPDATE/DELETE; accessed strictly via RPC.
REVOKE ALL ON TABLE public.api_rate_limits FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_action text,
  p_max_requests integer DEFAULT 30,
  p_window_seconds integer DEFAULT 60
)
RETURNS TABLE (
  allowed boolean,
  retry_after_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_row public.api_rate_limits%ROWTYPE;
  v_elapsed integer;
BEGIN
  IF v_uid IS NULL THEN
    RETURN QUERY SELECT false, p_window_seconds;
    RETURN;
  END IF;

  INSERT INTO public.api_rate_limits (user_id, action, window_start, request_count)
  VALUES (v_uid, p_action, v_now, 1)
  ON CONFLICT (user_id, action) DO UPDATE
  SET
    request_count = CASE
      WHEN EXTRACT(EPOCH FROM (v_now - public.api_rate_limits.window_start)) >= p_window_seconds
      THEN 1
      ELSE public.api_rate_limits.request_count + 1
    END,
    window_start = CASE
      WHEN EXTRACT(EPOCH FROM (v_now - public.api_rate_limits.window_start)) >= p_window_seconds
      THEN v_now
      ELSE public.api_rate_limits.window_start
    END
  RETURNING * INTO v_row;

  v_elapsed := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (v_now - v_row.window_start)))::integer);

  IF v_row.request_count > p_max_requests THEN
    RETURN QUERY SELECT false, GREATEST(1, p_window_seconds - v_elapsed);
    RETURN;
  END IF;

  RETURN QUERY SELECT true, 0;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO authenticated;
