-- ============================================================================
-- LivSync Phase 6 Migration: AI Governance, Admin/Moderation, Analytics,
-- Feedback, Data Rights, Notification Channels & Subscriptions
-- ============================================================================

-- ── 1. SERVER-ENFORCED ADMIN & MODERATOR ROLES ──────────────────────────────
CREATE TABLE IF NOT EXISTS user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'moderator', 'admin')),
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION has_platform_role(required_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_roles ur
    WHERE ur.user_id = auth.uid()
      AND ur.role = ANY(required_roles)
  );
$$;

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON user_roles TO authenticated;

DROP POLICY IF EXISTS "read_own_or_admin_roles" ON user_roles;
CREATE POLICY "read_own_or_admin_roles"
  ON user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_platform_role(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "only_admin_assign_roles" ON user_roles;
CREATE POLICY "only_admin_assign_roles"
  ON user_roles FOR ALL TO authenticated
  USING (has_platform_role(ARRAY['admin']))
  WITH CHECK (has_platform_role(ARRAY['admin']));

-- ── 2. ADMIN AUDIT LOGS ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_role text NOT NULL DEFAULT 'admin',
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON admin_audit_logs TO authenticated;

DROP POLICY IF EXISTS "read_audit_logs_privileged" ON admin_audit_logs;
CREATE POLICY "read_audit_logs_privileged"
  ON admin_audit_logs FOR SELECT TO authenticated
  USING (has_platform_role(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "insert_audit_logs_privileged" ON admin_audit_logs;
CREATE POLICY "insert_audit_logs_privileged"
  ON admin_audit_logs FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND has_platform_role(ARRAY['admin', 'moderator'])
  );

-- Expand reports policies so verified moderators/admins can review & update queue
ALTER TABLE reports ADD COLUMN IF NOT EXISTS resolution_note text NOT NULL DEFAULT '';
ALTER TABLE reports ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
GRANT UPDATE ON reports TO authenticated;

DROP POLICY IF EXISTS "read_reports_moderator_or_reporter" ON reports;
CREATE POLICY "read_reports_moderator_or_reporter"
  ON reports FOR SELECT TO authenticated
  USING (auth.uid() = reporter_id OR has_platform_role(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "update_reports_moderator" ON reports;
CREATE POLICY "update_reports_moderator"
  ON reports FOR UPDATE TO authenticated
  USING (has_platform_role(ARRAY['admin', 'moderator']))
  WITH CHECK (has_platform_role(ARRAY['admin', 'moderator']));

-- Allow admins to update verification request status on review
GRANT UPDATE ON verification_requests TO authenticated;
DROP POLICY IF EXISTS "read_verifications_admin_or_owner" ON verification_requests;
CREATE POLICY "read_verifications_admin_or_owner"
  ON verification_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR has_platform_role(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "update_verifications_admin" ON verification_requests;
CREATE POLICY "update_verifications_admin"
  ON verification_requests FOR UPDATE TO authenticated
  USING (has_platform_role(ARRAY['admin', 'moderator']))
  WITH CHECK (has_platform_role(ARRAY['admin', 'moderator']));

-- ── 3. LISTING PERFORMANCE ANALYTICS ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS listing_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id text NOT NULL,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_id uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('view', 'save', 'inquiry')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_listing_analytics_owner ON listing_analytics_events(owner_id, listing_id);
ALTER TABLE listing_analytics_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON listing_analytics_events TO authenticated;

DROP POLICY IF EXISTS "read_own_listing_analytics" ON listing_analytics_events;
CREATE POLICY "read_own_listing_analytics"
  ON listing_analytics_events FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR has_platform_role(ARRAY['admin']));

DROP POLICY IF EXISTS "insert_listing_analytics_event" ON listing_analytics_events;
CREATE POLICY "insert_listing_analytics_event"
  ON listing_analytics_events FOR INSERT TO authenticated
  WITH CHECK (true);

-- ── 4. FEEDBACK & SUGGESTIONS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS feedback_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('Bug Report', 'Feature Idea', 'Safety Suggestion', 'UX Feedback')),
  description text NOT NULL,
  attachment_url text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'planned', 'resolved')),
  team_response text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE feedback_submissions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON feedback_submissions TO authenticated;

DROP POLICY IF EXISTS "read_own_or_admin_feedback" ON feedback_submissions;
CREATE POLICY "read_own_or_admin_feedback"
  ON feedback_submissions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_platform_role(ARRAY['admin', 'moderator']));

DROP POLICY IF EXISTS "insert_own_feedback" ON feedback_submissions;
CREATE POLICY "insert_own_feedback"
  ON feedback_submissions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_feedback_admin" ON feedback_submissions;
CREATE POLICY "update_feedback_admin"
  ON feedback_submissions FOR UPDATE TO authenticated
  USING (has_platform_role(ARRAY['admin', 'moderator']));

-- ── 5. ACCOUNT DATA RIGHTS & NOTIFICATION CHANNELS ──────────────────────────
CREATE TABLE IF NOT EXISTS data_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (request_type IN ('export', 'deletion', 'consent_update')),
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE data_requests ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON data_requests TO authenticated;
DROP POLICY IF EXISTS "manage_own_data_requests" ON data_requests;
CREATE POLICY "manage_own_data_requests"
  ON data_requests FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS in_app_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS email_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS push_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS unsubscribed_all boolean NOT NULL DEFAULT false;

-- ── 6. SUBSCRIPTION INFRASTRUCTURE ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL DEFAULT 'free' CHECK (plan_id IN ('free', 'plus', 'household_pro')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'cancelled')),
  billing_cycle text NOT NULL DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'annual')),
  provider text NOT NULL DEFAULT 'none',
  renews_at timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON subscriptions TO authenticated;

DROP POLICY IF EXISTS "read_own_or_admin_subscription" ON subscriptions;
CREATE POLICY "read_own_or_admin_subscription"
  ON subscriptions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR has_platform_role(ARRAY['admin']));

-- Allow users to read their subscription or initiate free/sandbox updates;
-- verified billing webhooks update plan/status via service_role.
DROP POLICY IF EXISTS "manage_own_subscription_meta" ON subscriptions;
CREATE POLICY "manage_own_subscription_meta"
  ON subscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_subscription_cancel" ON subscriptions;
CREATE POLICY "update_own_subscription_cancel"
  ON subscriptions FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR has_platform_role(ARRAY['admin']));
