-- ============================================================================
-- LivSync Phase 7: Server-Managed Presence Leases, Privacy Controls,
-- Notification Deduplication, Expiration, Delivery Tracking & Push Tokens
-- ============================================================================

-- 1. Presence Privacy Controls on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS show_online_status boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_last_seen boolean NOT NULL DEFAULT true;

-- 2. Multi-device Server-Managed Presence Leases
CREATE TABLE IF NOT EXISTS public.user_presence (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  status text NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'away', 'offline')),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '45 seconds'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_user_presence_expires
  ON public.user_presence(user_id, expires_at DESC);

ALTER TABLE public.user_presence ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_presence TO authenticated;

-- Users can only write their own presence rows; reading is gated through
-- fetch_visible_presence() RPC so privacy preferences & blocks are enforced.
DROP POLICY IF EXISTS "manage_own_presence" ON public.user_presence;
CREATE POLICY "manage_own_presence"
  ON public.user_presence FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Heartbeat / lease renewal RPC
CREATE OR REPLACE FUNCTION public.upsert_presence_heartbeat(
  p_device_id text,
  p_status text DEFAULT 'online'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ttl interval;
BEGIN
  IF v_uid IS NULL OR p_device_id IS NULL OR length(trim(p_device_id)) = 0 THEN
    RETURN;
  END IF;

  IF p_status NOT IN ('online', 'away', 'offline') THEN
    RAISE EXCEPTION 'Invalid presence status';
  END IF;

  v_ttl := CASE
    WHEN p_status = 'offline' THEN interval '0 seconds'
    WHEN p_status = 'away' THEN interval '30 seconds'
    ELSE interval '45 seconds'
  END;

  INSERT INTO public.user_presence (user_id, device_id, status, last_seen_at, expires_at, updated_at)
  VALUES (v_uid, p_device_id, p_status, now(), now() + v_ttl, now())
  ON CONFLICT (user_id, device_id)
  DO UPDATE SET
    status = EXCLUDED.status,
    last_seen_at = now(),
    expires_at = now() + v_ttl,
    updated_at = now();

  UPDATE public.profiles
  SET last_seen_at = now()
  WHERE id = v_uid;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_presence_heartbeat(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_presence_heartbeat(text, text) TO authenticated;

-- Privacy-aware & block-aware presence lookup across multiple devices
CREATE OR REPLACE FUNCTION public.fetch_visible_presence(p_user_ids uuid[])
RETURNS TABLE (
  user_id uuid,
  is_online boolean,
  last_seen_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id AS user_id,
    CASE
      WHEN p.show_online_status = false THEN false
      WHEN EXISTS (
        SELECT 1 FROM public.blocked_users b
        WHERE (b.blocker_id = v_uid AND b.blocked_id = p.id)
           OR (b.blocker_id = p.id AND b.blocked_id = v_uid)
      ) THEN false
      ELSE COALESCE((
        SELECT bool_or(up.status = 'online' AND up.expires_at > now())
        FROM public.user_presence up
        WHERE up.user_id = p.id
      ), false)
    END AS is_online,
    CASE
      WHEN p.show_last_seen = false THEN NULL
      WHEN EXISTS (
        SELECT 1 FROM public.blocked_users b
        WHERE (b.blocker_id = v_uid AND b.blocked_id = p.id)
           OR (b.blocker_id = p.id AND b.blocked_id = v_uid)
      ) THEN NULL
      ELSE COALESCE(
        (SELECT max(up.last_seen_at) FROM public.user_presence up WHERE up.user_id = p.id),
        p.last_seen_at
      )
    END AS last_seen_at
  FROM public.profiles p
  WHERE p.id = ANY(p_user_ids);
END;
$$;

REVOKE ALL ON FUNCTION public.fetch_visible_presence(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fetch_visible_presence(uuid[]) TO authenticated;

-- 3. Notifications: Deduplication, Expiration, Delivery Tracking & Deep Links
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS dedupe_key text,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS delivery_status text NOT NULL DEFAULT 'delivered'
    CHECK (delivery_status IN ('pending', 'delivered', 'failed')),
  ADD COLUMN IF NOT EXISTS retry_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS deep_link_params jsonb DEFAULT '{}'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_dedupe
  ON public.notifications(user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_active_user
  ON public.notifications(user_id, is_read, created_at DESC);

-- Push Notification Subscriptions (Web Push VAPID or Capacitor FCM/APNs tokens)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  platform text NOT NULL CHECK (platform IN ('web', 'android', 'ios')),
  token_or_endpoint text NOT NULL,
  subscription_json jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, device_id)
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;

DROP POLICY IF EXISTS "manage_own_push_subscriptions" ON public.push_subscriptions;
CREATE POLICY "manage_own_push_subscriptions"
  ON public.push_subscriptions FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Idempotent Notification Enqueue RPC respecting preferences (except security alerts)
CREATE OR REPLACE FUNCTION public.enqueue_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text,
  p_link_page text DEFAULT 'discover',
  p_dedupe_key text DEFAULT NULL,
  p_expires_at timestamptz DEFAULT NULL,
  p_deep_link_params jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prefs public.notification_preferences%ROWTYPE;
  v_notif_id uuid;
  v_is_security boolean := (p_type = 'security_alert');
BEGIN
  IF p_user_id IS NULL THEN RETURN NULL; END IF;

  IF NOT v_is_security THEN
    SELECT * INTO v_prefs FROM public.notification_preferences WHERE user_id = p_user_id;
    IF FOUND THEN
      IF v_prefs.unsubscribed_all OR v_prefs.in_app_enabled = false THEN
        RETURN NULL;
      END IF;
      IF p_type IN ('message') AND v_prefs.messages = false THEN RETURN NULL; END IF;
      IF p_type IN ('connection_request', 'connection_accepted') AND v_prefs.matches_and_requests = false THEN RETURN NULL; END IF;
      IF p_type IN ('listing_update') AND v_prefs.saved_listing_updates = false THEN RETURN NULL; END IF;
      IF p_type IN ('visit_reminder', 'event_reminder') AND v_prefs.event_reminders = false THEN RETURN NULL; END IF;
      IF p_type IN ('community_activity', 'group_invite', 'household_activity') AND v_prefs.community_activity = false THEN RETURN NULL; END IF;
    END IF;
  END IF;

  IF p_dedupe_key IS NOT NULL THEN
    SELECT id INTO v_notif_id
    FROM public.notifications
    WHERE user_id = p_user_id AND dedupe_key = p_dedupe_key
    LIMIT 1;
    IF FOUND THEN
      RETURN v_notif_id;
    END IF;
  END IF;

  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    body,
    link_page,
    dedupe_key,
    expires_at,
    deep_link_params,
    delivery_status
  )
  VALUES (
    p_user_id,
    p_type,
    p_title,
    p_body,
    p_link_page,
    p_dedupe_key,
    p_expires_at,
    COALESCE(p_deep_link_params, '{}'::jsonb),
    'delivered'
  )
  RETURNING id INTO v_notif_id;

  RETURN v_notif_id;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_notification(uuid, text, text, text, text, text, timestamptz, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enqueue_notification(uuid, text, text, text, text, text, timestamptz, jsonb) TO authenticated;
