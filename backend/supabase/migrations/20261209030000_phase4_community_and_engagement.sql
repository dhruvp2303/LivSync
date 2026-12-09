-- ============================================================================
-- LivSync Phase 4 Migration: Community Feed, Polls, Events & Notifications
-- ============================================================================

-- Allow reporting community posts & comments in existing safety reports table
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_target_type_check;
ALTER TABLE reports
  ADD CONSTRAINT reports_target_type_check
  CHECK (target_type IN ('profile', 'listing', 'message', 'community_post', 'community_comment'));

-- ── 1. COMMUNITY FEED POSTS (Discussions, Questions, Polls) ───────────────────
CREATE TABLE IF NOT EXISTS community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  post_type text NOT NULL DEFAULT 'discussion' CHECK (post_type IN ('discussion', 'question', 'poll')),
  category text NOT NULL DEFAULT 'Local Tip' CHECK (category IN ('Housing Question', 'Moving Experience', 'Local Tip', 'Coliving Advice', 'Community Poll')),
  city text NOT NULL DEFAULT 'Ahmedabad',
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE community_posts ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON community_posts TO authenticated;
CREATE INDEX IF NOT EXISTS idx_community_posts_created ON community_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_city ON community_posts(city);

DROP POLICY IF EXISTS "read_community_posts" ON community_posts;
CREATE POLICY "read_community_posts"
  ON community_posts FOR SELECT
  TO authenticated
  USING (
    NOT EXISTS (
      SELECT 1 FROM user_blocks b
      WHERE (b.blocker_id = auth.uid() AND b.blocked_id = author_id)
         OR (b.blocker_id = author_id AND b.blocked_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "insert_own_community_post" ON community_posts;
CREATE POLICY "insert_own_community_post"
  ON community_posts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "update_own_community_post" ON community_posts;
CREATE POLICY "update_own_community_post"
  ON community_posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "delete_own_community_post" ON community_posts;
CREATE POLICY "delete_own_community_post"
  ON community_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

-- ── 2. COMMUNITY LIKES, SAVES & COMMENTS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_post_likes (
  post_id uuid NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

ALTER TABLE community_post_likes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON community_post_likes TO authenticated;

DROP POLICY IF EXISTS "read_post_likes" ON community_post_likes;
CREATE POLICY "read_post_likes" ON community_post_likes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_own_post_like" ON community_post_likes;
CREATE POLICY "insert_own_post_like" ON community_post_likes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_post_like" ON community_post_likes;
CREATE POLICY "delete_own_post_like" ON community_post_likes FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS community_post_saves (
  post_id uuid NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

ALTER TABLE community_post_saves ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON community_post_saves TO authenticated;

DROP POLICY IF EXISTS "manage_own_post_saves" ON community_post_saves;
CREATE POLICY "manage_own_post_saves"
  ON community_post_saves FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS community_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE community_comments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON community_comments TO authenticated;
CREATE INDEX IF NOT EXISTS idx_community_comments_post ON community_comments(post_id, created_at);

DROP POLICY IF EXISTS "read_community_comments" ON community_comments;
CREATE POLICY "read_community_comments" ON community_comments FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_own_community_comment" ON community_comments;
CREATE POLICY "insert_own_community_comment" ON community_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = author_id);
DROP POLICY IF EXISTS "delete_own_community_comment" ON community_comments;
CREATE POLICY "delete_own_community_comment" ON community_comments FOR DELETE TO authenticated USING (auth.uid() = author_id);

-- ── 3. COMMUNITY POLLS & SINGLE-VOTE ENFORCEMENT ─────────────────────────────
CREATE TABLE IF NOT EXISTS community_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL UNIQUE REFERENCES community_posts(id) ON DELETE CASCADE,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  closes_at timestamptz
);

ALTER TABLE community_polls ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON community_polls TO authenticated;

DROP POLICY IF EXISTS "read_community_polls" ON community_polls;
CREATE POLICY "read_community_polls" ON community_polls FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_own_community_poll" ON community_polls;
CREATE POLICY "insert_own_community_poll"
  ON community_polls FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM community_posts p WHERE p.id = post_id AND p.author_id = auth.uid())
  );

CREATE TABLE IF NOT EXISTS community_poll_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES community_polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  option_index integer NOT NULL CHECK (option_index >= 0 AND option_index <= 9),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (poll_id, user_id)
);

ALTER TABLE community_poll_votes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON community_poll_votes TO authenticated;

DROP POLICY IF EXISTS "read_poll_votes" ON community_poll_votes;
CREATE POLICY "read_poll_votes" ON community_poll_votes FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "insert_single_poll_vote" ON community_poll_votes;
CREATE POLICY "insert_single_poll_vote" ON community_poll_votes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ── 4. OPT-IN EVENT REMINDERS & NOTIFICATION PREFERENCES ─────────────────────
CREATE TABLE IF NOT EXISTS event_reminders (
  event_id uuid NOT NULL REFERENCES community_events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);

ALTER TABLE event_reminders ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON event_reminders TO authenticated;

DROP POLICY IF EXISTS "manage_own_event_reminders" ON event_reminders;
CREATE POLICY "manage_own_event_reminders"
  ON event_reminders FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  matches_and_requests boolean NOT NULL DEFAULT true,
  messages boolean NOT NULL DEFAULT true,
  saved_listing_updates boolean NOT NULL DEFAULT true,
  event_reminders boolean NOT NULL DEFAULT true,
  community_activity boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON notification_preferences TO authenticated;

DROP POLICY IF EXISTS "manage_own_notification_prefs" ON notification_preferences;
CREATE POLICY "manage_own_notification_prefs"
  ON notification_preferences FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
