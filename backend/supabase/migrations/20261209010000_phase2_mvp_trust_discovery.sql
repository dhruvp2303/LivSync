-- ============================================================================
-- LivSync Phase 2 Migration: Core MVP, Trust, Safety, Privacy & Discovery
-- ============================================================================

-- ── 1. PROFILES & PREFERENCES EXTENSIONS ────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS move_in_date date;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS stay_duration_months integer DEFAULT 6;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified'
  CHECK (verification_status IN ('unverified', 'pending', 'approved', 'rejected'));
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verification_level text NOT NULL DEFAULT 'none';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS privacy_settings jsonb NOT NULL DEFAULT '{
  "showExactAge": true,
  "showOccupation": true,
  "showBudget": true,
  "hideExactAddress": true
}'::jsonb;

ALTER TABLE preferences ADD COLUMN IF NOT EXISTS dealbreakers jsonb NOT NULL DEFAULT '{
  "strictNonSmoking": false,
  "strictNoPets": false,
  "strictBudgetCeiling": false,
  "strictGenderMatch": false,
  "strictMoveInWindow": false
}'::jsonb;

-- ── 2. LISTINGS EXTENSIONS (Cost Breakdown, Availability, Approx Map, Trust) ─
ALTER TABLE listings ADD COLUMN IF NOT EXISTS room_type text NOT NULL DEFAULT 'private'
  CHECK (room_type IN ('private', 'shared'));
ALTER TABLE listings ADD COLUMN IF NOT EXISTS bathroom_type text NOT NULL DEFAULT 'attached'
  CHECK (bathroom_type IN ('attached', 'shared'));
ALTER TABLE listings ADD COLUMN IF NOT EXISTS maintenance_fee integer CHECK (maintenance_fee IS NULL OR maintenance_fee >= 0);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS utilities_fee integer CHECK (utilities_fee IS NULL OR utilities_fee >= 0);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS internet_fee integer CHECK (internet_fee IS NULL OR internet_fee >= 0);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS other_charges integer CHECK (other_charges IS NULL OR other_charges >= 0);
ALTER TABLE listings ADD COLUMN IF NOT EXISTS available_from_date date;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS occupied_until date;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS min_stay_months integer DEFAULT 6;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS approx_lat double precision;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS approx_lng double precision;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS visit_slots text[] NOT NULL DEFAULT ARRAY['Weekdays 6:00 PM - 8:00 PM', 'Weekends 11:00 AM - 4:00 PM'];
ALTER TABLE listings ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified'
  CHECK (verification_status IN ('unverified', 'pending', 'approved', 'rejected'));
ALTER TABLE listings ADD COLUMN IF NOT EXISTS verification_level text NOT NULL DEFAULT 'none';

CREATE INDEX IF NOT EXISTS idx_listings_available_date ON listings(available_from_date);
CREATE INDEX IF NOT EXISTS idx_listings_room_type ON listings(room_type);

-- ── 3. SEPARATE TABLE FOR PRIVATE PROPERTY ADDRESSES ────────────────────────
-- Prevents exact street/flat addresses from leaking on public listing queries.
CREATE TABLE IF NOT EXISTS listing_private_details (
  listing_id uuid PRIMARY KEY REFERENCES listings(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  exact_address text NOT NULL DEFAULT '',
  landmark_notes text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE listing_private_details ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON listing_private_details TO authenticated;

-- ── 4. USER BLOCKS & REPORTS (Trust & Safety) ───────────────────────────────
CREATE TABLE IF NOT EXISTS user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (blocker_id <> blocked_id),
  UNIQUE (blocker_id, blocked_id)
);

ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON user_blocks TO authenticated;

DROP POLICY IF EXISTS "read_own_blocks" ON user_blocks;
CREATE POLICY "read_own_blocks"
  ON user_blocks FOR SELECT
  TO authenticated
  USING (auth.uid() = blocker_id OR auth.uid() = blocked_id);

DROP POLICY IF EXISTS "insert_own_block" ON user_blocks;
CREATE POLICY "insert_own_block"
  ON user_blocks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "delete_own_block" ON user_blocks;
CREATE POLICY "delete_own_block"
  ON user_blocks FOR DELETE
  TO authenticated
  USING (auth.uid() = blocker_id);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('profile', 'listing', 'message')),
  target_id text NOT NULL,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON reports TO authenticated;

DROP POLICY IF EXISTS "read_own_reports" ON reports;
CREATE POLICY "read_own_reports"
  ON reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "insert_own_reports" ON reports;
CREATE POLICY "insert_own_reports"
  ON reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- ── 5. VERIFICATION REQUESTS (Profiles & Listings) ──────────────────────────
CREATE TABLE IF NOT EXISTS verification_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_type text NOT NULL CHECK (entity_type IN ('profile', 'listing')),
  listing_id uuid REFERENCES listings(id) ON DELETE CASCADE,
  verification_type text NOT NULL,
  evidence_url text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON verification_requests TO authenticated;

DROP POLICY IF EXISTS "read_own_verifications" ON verification_requests;
CREATE POLICY "read_own_verifications"
  ON verification_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_verifications" ON verification_requests;
CREATE POLICY "insert_own_verifications"
  ON verification_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ── 6. ROOM VISIT SCHEDULING ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  visit_mode text NOT NULL CHECK (visit_mode IN ('in-person', 'virtual')),
  proposed_slot text NOT NULL,
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled', 'rescheduled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (requester_id <> owner_id)
);

ALTER TABLE visit_requests ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON visit_requests TO authenticated;

DROP POLICY IF EXISTS "read_own_visits" ON visit_requests;
CREATE POLICY "read_own_visits"
  ON visit_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = owner_id);

DROP POLICY IF EXISTS "insert_own_visit" ON visit_requests;
CREATE POLICY "insert_own_visit"
  ON visit_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = requester_id
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks b
      WHERE (b.blocker_id = owner_id AND b.blocked_id = auth.uid())
         OR (b.blocker_id = auth.uid() AND b.blocked_id = owner_id)
    )
  );

DROP POLICY IF EXISTS "update_visit_participant" ON visit_requests;
CREATE POLICY "update_visit_participant"
  ON visit_requests FOR UPDATE
  TO authenticated
  USING (auth.uid() = requester_id OR auth.uid() = owner_id);

-- Private address RLS: only owner OR user with confirmed visit
DROP POLICY IF EXISTS "read_private_address_authorized" ON listing_private_details;
CREATE POLICY "read_private_address_authorized"
  ON listing_private_details FOR SELECT
  TO authenticated
  USING (
    auth.uid() = owner_id
    OR EXISTS (
      SELECT 1 FROM visit_requests v
      WHERE v.listing_id = listing_private_details.listing_id
        AND v.requester_id = auth.uid()
        AND v.status = 'confirmed'
    )
  );

DROP POLICY IF EXISTS "write_own_private_address" ON listing_private_details;
CREATE POLICY "write_own_private_address"
  ON listing_private_details FOR ALL
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Enforce block check on roommate_requests & messages
DROP POLICY IF EXISTS "insert_own_requests" ON roommate_requests;
CREATE POLICY "insert_own_requests"
  ON roommate_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND NOT EXISTS (
      SELECT 1 FROM user_blocks b
      WHERE (b.blocker_id = recipient_id AND b.blocked_id = auth.uid())
         OR (b.blocker_id = auth.uid() AND b.blocked_id = recipient_id)
    )
  );

DROP POLICY IF EXISTS "insert_conversation_messages" ON messages;
CREATE POLICY "insert_conversation_messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (auth.uid() = c.participant_one OR auth.uid() = c.participant_two)
        AND NOT EXISTS (
          SELECT 1 FROM user_blocks b
          WHERE (b.blocker_id = c.participant_one AND b.blocked_id = c.participant_two)
             OR (b.blocker_id = c.participant_two AND b.blocked_id = c.participant_one)
        )
    )
  );
