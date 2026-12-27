-- ============================================================================
-- LivSync Account Self-Deletion RPC (GDPR / Account Rights Cleanup)
-- ============================================================================
-- Safely deletes the calling authenticated user's public data and auth.users
-- record atomically when invoked via supabase.rpc('delete_my_account').
-- ============================================================================

CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to delete account';
  END IF;

  -- Clean up non-cascade / auxiliary records owned by this user
  DELETE FROM public.notification_preferences WHERE user_id = v_uid;
  DELETE FROM public.subscriptions WHERE user_id = v_uid;
  DELETE FROM public.feedback_submissions WHERE user_id = v_uid;
  DELETE FROM public.data_requests WHERE user_id = v_uid;
  DELETE FROM public.notifications WHERE user_id = v_uid;
  DELETE FROM public.user_roles WHERE user_id = v_uid;

  -- Deleting auth.users cascades cleanly to profiles, preferences, listings, etc.
  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
