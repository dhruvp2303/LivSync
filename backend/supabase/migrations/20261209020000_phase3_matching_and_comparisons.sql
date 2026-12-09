-- ============================================================================
-- LivSync Phase 3 Migration: Swipe-to-Match & Daily Match Suggestions
-- ============================================================================

-- ── 1. SWIPE-TO-MATCH DECISIONS (Two-sided Mutual Interest) ─────────────────
CREATE TABLE IF NOT EXISTS match_swipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  swiper_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  decision text NOT NULL CHECK (decision IN ('interested', 'skip')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (swiper_id <> target_id),
  UNIQUE (swiper_id, target_id)
);

ALTER TABLE match_swipes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON match_swipes TO authenticated;

CREATE INDEX IF NOT EXISTS idx_match_swipes_swiper_decision ON match_swipes(swiper_id, decision);
CREATE INDEX IF NOT EXISTS idx_match_swipes_target_decision ON match_swipes(target_id, decision);

DROP POLICY IF EXISTS "read_own_or_incoming_interest_swipes" ON match_swipes;
CREATE POLICY "read_own_or_incoming_interest_swipes"
  ON match_swipes FOR SELECT
  TO authenticated
  USING (
    auth.uid() = swiper_id
    OR (auth.uid() = target_id AND decision = 'interested')
  );

DROP POLICY IF EXISTS "insert_own_swipe" ON match_swipes;
CREATE POLICY "insert_own_swipe"
  ON match_swipes FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = swiper_id
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks b
      WHERE (b.blocker_id = auth.uid() AND b.blocked_id = target_id)
         OR (b.blocker_id = target_id AND b.blocked_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "update_own_swipe" ON match_swipes;
CREATE POLICY "update_own_swipe"
  ON match_swipes FOR UPDATE
  TO authenticated
  USING (auth.uid() = swiper_id)
  WITH CHECK (auth.uid() = swiper_id);

DROP POLICY IF EXISTS "delete_own_swipe" ON match_swipes;
CREATE POLICY "delete_own_swipe"
  ON match_swipes FOR DELETE
  TO authenticated
  USING (auth.uid() = swiper_id);

-- ── 2. DAILY MATCH SUGGESTION STATE ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_suggestion_state (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  suggestion_date date NOT NULL,
  target_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('dismissed', 'saved', 'acted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, suggestion_date, target_id)
);

ALTER TABLE daily_suggestion_state ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON daily_suggestion_state TO authenticated;

CREATE INDEX IF NOT EXISTS idx_daily_suggestions_user_date
  ON daily_suggestion_state(user_id, suggestion_date);

DROP POLICY IF EXISTS "manage_own_daily_suggestions" ON daily_suggestion_state;
CREATE POLICY "manage_own_daily_suggestions"
  ON daily_suggestion_state FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
