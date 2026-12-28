-- ============================================================================
-- LivSync Phase 1: Security, RLS, Storage & Privilege Hardening
-- ============================================================================

-- ── C13: Revoke leftover anon SELECT grants & lock down helper functions ────
REVOKE SELECT ON public.profiles FROM anon;
REVOKE SELECT ON public.preferences FROM anon;

REVOKE ALL ON FUNCTION public.is_household_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_household_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.has_platform_role(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_platform_role(text[]) TO authenticated;

-- ── C1: Lock down subscriptions against client-side self-upgrades ───────────
DROP POLICY IF EXISTS "manage_own_subscription_meta" ON public.subscriptions;
DROP POLICY IF EXISTS "update_own_subscription_cancel" ON public.subscriptions;

CREATE POLICY "admin_manage_subscriptions" ON public.subscriptions
  FOR ALL TO authenticated
  USING (public.has_platform_role(ARRAY['admin']))
  WITH CHECK (public.has_platform_role(ARRAY['admin']));

CREATE OR REPLACE FUNCTION public.cancel_my_subscription()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.subscriptions
  SET status = 'cancelled',
      updated_at = now()
  WHERE user_id = v_uid
    AND status = 'active';
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_my_subscription() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_my_subscription() TO authenticated;

-- ── C2: Fix visit_requests self-confirmation address leak ───────────────────
DROP POLICY IF EXISTS "update_visit_participant" ON public.visit_requests;

CREATE POLICY "requester_cancel_visit" ON public.visit_requests
  FOR UPDATE TO authenticated
  USING (auth.uid() = requester_id)
  WITH CHECK (auth.uid() = requester_id AND status = 'cancelled');

CREATE POLICY "owner_decide_visit" ON public.visit_requests
  FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id AND status IN ('confirmed', 'declined', 'pending'));

CREATE OR REPLACE FUNCTION public.guard_visit_request_immutable_cols()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.requester_id IS DISTINCT FROM OLD.requester_id
     OR NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'Cannot modify immutable visit_request participants or listing_id';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_visit_request_immutable ON public.visit_requests;
CREATE TRIGGER trg_guard_visit_request_immutable
  BEFORE UPDATE ON public.visit_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_visit_request_immutable_cols();

-- ── C3: Fix household_members privilege escalation ──────────────────────────
DROP POLICY IF EXISTS "update_household_members" ON public.household_members;
DROP POLICY IF EXISTS "delete_household_members" ON public.household_members;

CREATE POLICY "accept_own_household_invite" ON public.household_members
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND status = 'invited')
  WITH CHECK (user_id = auth.uid() AND status = 'active' AND role = 'member');

CREATE POLICY "owner_manage_household_members" ON public.household_members
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_members.household_id
        AND hm.user_id = auth.uid()
        AND hm.role = 'owner'
        AND hm.status = 'active'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_members.household_id
        AND hm.user_id = auth.uid()
        AND hm.role = 'owner'
        AND hm.status = 'active'
    )
  );

CREATE POLICY "owner_or_self_delete_household_member" ON public.household_members
  FOR DELETE TO authenticated
  USING (
    (user_id = auth.uid() AND role <> 'owner')
    OR EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_members.household_id
        AND hm.user_id = auth.uid()
        AND hm.role = 'owner'
        AND hm.status = 'active'
    )
  );

CREATE OR REPLACE FUNCTION public.guard_household_member_immutable_cols()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.household_id IS DISTINCT FROM OLD.household_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot modify immutable household_id or user_id';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_household_member_immutable ON public.household_members;
CREATE TRIGGER trg_guard_household_member_immutable
  BEFORE UPDATE ON public.household_members
  FOR EACH ROW EXECUTE FUNCTION public.guard_household_member_immutable_cols();

-- ── C4: Block self-verification on profiles & listings + add admin RPC ──────
CREATE OR REPLACE FUNCTION public.guard_verification_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_platform_role(ARRAY['admin', 'moderator']) THEN
    IF TG_TABLE_NAME = 'profiles' THEN
      IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
         OR NEW.verification_level IS DISTINCT FROM OLD.verification_level
         OR NEW.verified IS DISTINCT FROM OLD.verified THEN
        RAISE EXCEPTION 'Only platform moderators/admins can modify verification status';
      END IF;
    ELSIF TG_TABLE_NAME = 'listings' THEN
      IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
         OR NEW.verification_level IS DISTINCT FROM OLD.verification_level THEN
        RAISE EXCEPTION 'Only platform moderators/admins can modify listing verification status';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_verification ON public.profiles;
CREATE TRIGGER trg_guard_profile_verification
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_columns();

DROP TRIGGER IF EXISTS trg_guard_listing_verification ON public.listings;
CREATE TRIGGER trg_guard_listing_verification
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_columns();

CREATE OR REPLACE FUNCTION public.approve_verification_request(
  p_request_id uuid,
  p_decision text,
  p_level text DEFAULT 'Identity Verified'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req record;
BEGIN
  IF NOT public.has_platform_role(ARRAY['admin', 'moderator']) THEN
    RAISE EXCEPTION 'Moderator or admin role required';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid verification decision';
  END IF;

  SELECT * INTO v_req FROM public.verification_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Verification request not found';
  END IF;

  UPDATE public.verification_requests
  SET status = p_decision,
      updated_at = now()
  WHERE id = p_request_id;

  IF v_req.entity_type = 'listing' AND v_req.listing_id IS NOT NULL THEN
    UPDATE public.listings
    SET verification_status = p_decision,
        verification_level = CASE WHEN p_decision = 'approved' THEN p_level ELSE verification_level END
    WHERE id = v_req.listing_id;
  ELSE
    UPDATE public.profiles
    SET verification_status = p_decision,
        verification_level = CASE WHEN p_decision = 'approved' THEN p_level ELSE verification_level END,
        verified = (p_decision = 'approved')
    WHERE id = v_req.user_id;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    'verification_' || p_decision,
    v_req.entity_type,
    COALESCE(v_req.listing_id::text, v_req.user_id::text),
    jsonb_build_object('request_id', p_request_id, 'level', p_level)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_verification_request(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_verification_request(uuid, text, text) TO authenticated;

-- ── C5: Prevent arbitrary cross-user notification injection ─────────────────
DROP POLICY IF EXISTS "insert_notifications_authenticated" ON public.notifications;
CREATE POLICY "insert_own_notifications" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- ── C7: Add missing WITH CHECK clauses on UPDATE policies ───────────────────
DROP POLICY IF EXISTS "update_own_conversations" ON public.conversations;
CREATE POLICY "update_own_conversations" ON public.conversations
  FOR UPDATE TO authenticated
  USING (auth.uid() = participant_one OR auth.uid() = participant_two)
  WITH CHECK (auth.uid() = participant_one OR auth.uid() = participant_two);

DROP POLICY IF EXISTS "update_own_community_events" ON public.community_events;
CREATE POLICY "update_own_community_events" ON public.community_events
  FOR UPDATE TO authenticated
  USING (auth.uid() = organizer_id)
  WITH CHECK (auth.uid() = organizer_id);

DROP POLICY IF EXISTS "update_own_community_post" ON public.community_posts;
CREATE POLICY "update_own_community_post" ON public.community_posts
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "update_feedback_admin" ON public.feedback_submissions;
CREATE POLICY "update_feedback_admin" ON public.feedback_submissions
  FOR UPDATE TO authenticated
  USING (public.has_platform_role(ARRAY['admin', 'moderator']))
  WITH CHECK (public.has_platform_role(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "authenticated_update_own_media" ON storage.objects;
CREATE POLICY "authenticated_update_own_media" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'livsync-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'livsync-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── C10: Block-list enforcement on conversations & community_comments ───────
DROP POLICY IF EXISTS "insert_own_conversations" ON public.conversations;
CREATE POLICY "insert_own_conversations" ON public.conversations
  FOR INSERT TO authenticated
  WITH CHECK (
    (auth.uid() = participant_one OR auth.uid() = participant_two)
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.blocker_id = participant_one AND b.blocked_id = participant_two)
         OR (b.blocker_id = participant_two AND b.blocked_id = participant_one)
    )
  );

DROP POLICY IF EXISTS "read_community_comments" ON public.community_comments;
CREATE POLICY "read_community_comments" ON public.community_comments
  FOR SELECT TO authenticated
  USING (
    NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.blocker_id = auth.uid() AND b.blocked_id = author_id)
         OR (b.blocker_id = author_id AND b.blocked_id = auth.uid())
    )
  );

-- ── C11: Analytics spoofing protection ──────────────────────────────────────
DROP POLICY IF EXISTS "insert_listing_analytics_event" ON public.listing_analytics_events;
CREATE POLICY "insert_listing_analytics_event" ON public.listing_analytics_events
  FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- ── C6: Private Storage Bucket (livsync-private) for chat, verification & receipts
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'livsync-private',
  'livsync-private',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "authenticated_upload_private_media" ON storage.objects;
CREATE POLICY "authenticated_upload_private_media" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'livsync-private'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "authenticated_read_private_media" ON storage.objects;
CREATE POLICY "authenticated_read_private_media" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'livsync-private'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_platform_role(ARRAY['admin', 'moderator'])
    )
  );

DROP POLICY IF EXISTS "authenticated_delete_private_media" ON storage.objects;
CREATE POLICY "authenticated_delete_private_media" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'livsync-private'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── Update delete_my_account() to purge user's storage objects ──────────────
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, storage
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to delete account';
  END IF;

  DELETE FROM storage.objects
  WHERE bucket_id IN ('livsync-media', 'livsync-private')
    AND (storage.foldername(name))[1] = v_uid::text;

  DELETE FROM public.notification_preferences WHERE user_id = v_uid;
  DELETE FROM public.subscriptions WHERE user_id = v_uid;
  DELETE FROM public.feedback_submissions WHERE user_id = v_uid;
  DELETE FROM public.data_requests WHERE user_id = v_uid;
  DELETE FROM public.notifications WHERE user_id = v_uid;
  DELETE FROM public.user_roles WHERE user_id = v_uid;

  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;
