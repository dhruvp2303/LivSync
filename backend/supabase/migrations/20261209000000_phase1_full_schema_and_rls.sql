-- ============================================================================
-- LivSync Phase 1 Migration: Complete Core Schema, RLS Hardening & Storage
-- ============================================================================
-- Safe, idempotent migration expanding the existing Supabase schema to back
-- all 24 Phase 1 features with strict Row Level Security (RLS).
-- ============================================================================

-- ── 1. HARDEN PROFILES & PREFERENCES RLS ────────────────────────────────────
DROP POLICY IF EXISTS "select_profiles" ON profiles;
DROP POLICY IF EXISTS "public_read_profiles" ON profiles;
CREATE POLICY "authenticated_read_visible_or_own_profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (is_visible = true OR auth.uid() = id);

DROP POLICY IF EXISTS "select_all_preferences" ON preferences;
DROP POLICY IF EXISTS "public_read_preferences" ON preferences;
CREATE POLICY "authenticated_read_visible_or_own_preferences"
  ON preferences FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = preferences.user_id AND p.is_visible = true
    )
  );

-- Expand preferences to store all 6-step Vibe Quiz fields
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS personality text DEFAULT 'ambivert';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS energy_level text DEFAULT 'moderate';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS social_style text DEFAULT 'balanced';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS sleep_schedule text DEFAULT 'flexible';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS work_style text DEFAULT 'working-professional';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS guest_policy text DEFAULT 'sometimes';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS noise_preference text DEFAULT 'moderate';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS drinking boolean DEFAULT false;
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS preferred_gender text DEFAULT 'any';
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS preferred_age_min integer DEFAULT 19;
ALTER TABLE preferences ADD COLUMN IF NOT EXISTS preferred_age_max integer DEFAULT 32;

CREATE UNIQUE INDEX IF NOT EXISTS idx_preferences_user_id_unique ON preferences(user_id);

-- ── 2. LISTINGS TABLE (Rooms, Roommate Posts & Drafts) ──────────────────────
CREATE TABLE IF NOT EXISTS listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('room', 'roommate', 'event')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft')),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  locality text NOT NULL DEFAULT '',
  price integer NOT NULL DEFAULT 0 CHECK (price >= 0),
  deposit integer DEFAULT 0 CHECK (deposit >= 0),
  bedrooms integer DEFAULT 1 CHECK (bedrooms >= 1),
  furnishing text DEFAULT 'fully-furnished',
  amenities text[] NOT NULL DEFAULT '{}',
  photo_url text DEFAULT '',
  available_from text DEFAULT 'Immediate',
  minimum_stay text DEFAULT '06 months',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON listings TO authenticated;

DROP POLICY IF EXISTS "read_active_or_own_listings" ON listings;
CREATE POLICY "read_active_or_own_listings"
  ON listings FOR SELECT
  TO authenticated
  USING (status = 'active' OR auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_listings" ON listings;
CREATE POLICY "insert_own_listings"
  ON listings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_listings" ON listings;
CREATE POLICY "update_own_listings"
  ON listings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_listings" ON listings;
CREATE POLICY "delete_own_listings"
  ON listings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_listings_user_status ON listings(user_id, status);
CREATE INDEX IF NOT EXISTS idx_listings_city_status ON listings(city, status);

-- ── 3. CONVERSATIONS & MESSAGES TABLES ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_one uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_two uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (participant_one < participant_two),
  UNIQUE (participant_one, participant_two)
);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON conversations TO authenticated;

DROP POLICY IF EXISTS "read_own_conversations" ON conversations;
CREATE POLICY "read_own_conversations"
  ON conversations FOR SELECT
  TO authenticated
  USING (auth.uid() = participant_one OR auth.uid() = participant_two);

DROP POLICY IF EXISTS "insert_own_conversations" ON conversations;
CREATE POLICY "insert_own_conversations"
  ON conversations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = participant_one OR auth.uid() = participant_two);

DROP POLICY IF EXISTS "update_own_conversations" ON conversations;
CREATE POLICY "update_own_conversations"
  ON conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = participant_one OR auth.uid() = participant_two);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '',
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON messages TO authenticated;

DROP POLICY IF EXISTS "read_conversation_messages" ON messages;
CREATE POLICY "read_conversation_messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (auth.uid() = c.participant_one OR auth.uid() = c.participant_two)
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
    )
  );

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON messages(conversation_id, created_at);

-- ── 4. LIVING GROUPS & MEMBERSHIPS ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS living_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  city text NOT NULL DEFAULT '',
  locality text NOT NULL DEFAULT '',
  max_size integer NOT NULL DEFAULT 3 CHECK (max_size BETWEEN 2 AND 10),
  budget_min integer NOT NULL DEFAULT 5000,
  budget_max integer NOT NULL DEFAULT 25000,
  description text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE living_groups ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON living_groups TO authenticated;

DROP POLICY IF EXISTS "read_living_groups" ON living_groups;
CREATE POLICY "read_living_groups"
  ON living_groups FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "insert_own_living_groups" ON living_groups;
CREATE POLICY "insert_own_living_groups"
  ON living_groups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "update_own_living_groups" ON living_groups;
CREATE POLICY "update_own_living_groups"
  ON living_groups FOR UPDATE
  TO authenticated
  USING (auth.uid() = creator_id)
  WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "delete_own_living_groups" ON living_groups;
CREATE POLICY "delete_own_living_groups"
  ON living_groups FOR DELETE
  TO authenticated
  USING (auth.uid() = creator_id);

CREATE TABLE IF NOT EXISTS living_group_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES living_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'joined' CHECK (status IN ('pending', 'joined')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_id)
);

ALTER TABLE living_group_members ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON living_group_members TO authenticated;

DROP POLICY IF EXISTS "read_group_members" ON living_group_members;
CREATE POLICY "read_group_members"
  ON living_group_members FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "join_living_group" ON living_group_members;
CREATE POLICY "join_living_group"
  ON living_group_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "leave_living_group" ON living_group_members;
CREATE POLICY "leave_living_group"
  ON living_group_members FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ── 5. COMMUNITY EVENTS & RSVPS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  city text NOT NULL DEFAULT '',
  locality text NOT NULL DEFAULT '',
  date_label text NOT NULL DEFAULT '',
  time_label text NOT NULL DEFAULT '',
  price integer NOT NULL DEFAULT 0 CHECK (price >= 0),
  category text NOT NULL DEFAULT 'Mixer',
  photo_url text DEFAULT '',
  description text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE community_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON community_events TO authenticated;

DROP POLICY IF EXISTS "read_community_events" ON community_events;
CREATE POLICY "read_community_events"
  ON community_events FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "insert_own_community_events" ON community_events;
CREATE POLICY "insert_own_community_events"
  ON community_events FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = organizer_id);

DROP POLICY IF EXISTS "update_own_community_events" ON community_events;
CREATE POLICY "update_own_community_events"
  ON community_events FOR UPDATE
  TO authenticated
  USING (auth.uid() = organizer_id);

DROP POLICY IF EXISTS "delete_own_community_events" ON community_events;
CREATE POLICY "delete_own_community_events"
  ON community_events FOR DELETE
  TO authenticated
  USING (auth.uid() = organizer_id);

CREATE TABLE IF NOT EXISTS event_rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES community_events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id)
);

ALTER TABLE event_rsvps ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON event_rsvps TO authenticated;

DROP POLICY IF EXISTS "read_event_rsvps" ON event_rsvps;
CREATE POLICY "read_event_rsvps"
  ON event_rsvps FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "insert_own_event_rsvp" ON event_rsvps;
CREATE POLICY "insert_own_event_rsvp"
  ON event_rsvps FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_event_rsvp" ON event_rsvps;
CREATE POLICY "delete_own_event_rsvp"
  ON event_rsvps FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ── 6. NOTIFICATIONS TABLE ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  link_page text DEFAULT 'discover',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO authenticated;

DROP POLICY IF EXISTS "read_own_notifications" ON notifications;
CREATE POLICY "read_own_notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_notifications" ON notifications;
CREATE POLICY "delete_own_notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow authenticated users to send notifications when sending requests/messages
DROP POLICY IF EXISTS "insert_notifications_authenticated" ON notifications;
CREATE POLICY "insert_notifications_authenticated"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read);

-- ── 7. SUPABASE STORAGE BUCKET & POLICIES ───────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'livsync-media',
  'livsync-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "public_read_livsync_media" ON storage.objects;
CREATE POLICY "public_read_livsync_media"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'livsync-media');

DROP POLICY IF EXISTS "authenticated_upload_own_media" ON storage.objects;
CREATE POLICY "authenticated_upload_own_media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'livsync-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "authenticated_update_own_media" ON storage.objects;
CREATE POLICY "authenticated_update_own_media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'livsync-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "authenticated_delete_own_media" ON storage.objects;
CREATE POLICY "authenticated_delete_own_media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'livsync-media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
