-- ============================================================================
-- LivSync Phase 5 Migration: Living-Together Ecosystem (Private Households)
-- ============================================================================

-- ── 1. PRIVATE HOUSEHOLDS & MEMBERSHIPS ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL DEFAULT 'Ahmedabad',
  address_label text NOT NULL DEFAULT '',
  move_in_date date,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS household_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Member',
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited', 'active')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (household_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_household_members_user ON household_members(user_id, status);
CREATE INDEX IF NOT EXISTS idx_household_members_hh ON household_members(household_id, status);

-- Membership guard function (SECURITY DEFINER avoids infinite RLS recursion)
CREATE OR REPLACE FUNCTION is_household_member(p_household_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM household_members hm
    WHERE hm.household_id = p_household_id
      AND hm.user_id = auth.uid()
      AND hm.status = 'active'
  );
$$;

-- Automatically register household creator as active owner
CREATE OR REPLACE FUNCTION register_household_creator()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO household_members (household_id, user_id, role, status)
  VALUES (NEW.id, NEW.created_by, 'owner', 'active')
  ON CONFLICT (household_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_register_household_creator ON households;
CREATE TRIGGER trg_register_household_creator
  AFTER INSERT ON households
  FOR EACH ROW EXECUTE FUNCTION register_household_creator();

ALTER TABLE households ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON households TO authenticated;

DROP POLICY IF EXISTS "read_own_households" ON households;
CREATE POLICY "read_own_households"
  ON households FOR SELECT TO authenticated
  USING (created_by = auth.uid() OR is_household_member(id));

DROP POLICY IF EXISTS "insert_own_household" ON households;
CREATE POLICY "insert_own_household"
  ON households FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "update_member_household" ON households;
CREATE POLICY "update_member_household"
  ON households FOR UPDATE TO authenticated
  USING (is_household_member(id))
  WITH CHECK (is_household_member(id));

DROP POLICY IF EXISTS "delete_owner_household" ON households;
CREATE POLICY "delete_owner_household"
  ON households FOR DELETE TO authenticated
  USING (created_by = auth.uid());

ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON household_members TO authenticated;

DROP POLICY IF EXISTS "read_household_members" ON household_members;
CREATE POLICY "read_household_members"
  ON household_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_household_member(household_id));

DROP POLICY IF EXISTS "insert_household_members" ON household_members;
CREATE POLICY "insert_household_members"
  ON household_members FOR INSERT TO authenticated
  WITH CHECK (is_household_member(household_id));

DROP POLICY IF EXISTS "update_household_members" ON household_members;
CREATE POLICY "update_household_members"
  ON household_members FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR is_household_member(household_id));

DROP POLICY IF EXISTS "delete_household_members" ON household_members;
CREATE POLICY "delete_household_members"
  ON household_members FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR is_household_member(household_id));

-- ── 2. HOUSEHOLD ANNOUNCEMENTS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS household_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  event_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE household_announcements ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON household_announcements TO authenticated;

DROP POLICY IF EXISTS "manage_household_announcements" ON household_announcements;
CREATE POLICY "manage_household_announcements"
  ON household_announcements FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id) AND author_id = auth.uid());

-- ── 3. SHARED EXPENSES & SPLITS (Tracking only; no payment movement) ────────
CREATE TABLE IF NOT EXISTS household_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  paid_by_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Rent' CHECK (category IN ('Rent', 'Utilities', 'Groceries', 'Internet', 'Other')),
  total_amount integer NOT NULL CHECK (total_amount > 0),
  split_method text NOT NULL DEFAULT 'equal' CHECK (split_method IN ('equal', 'custom', 'percentage')),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text NOT NULL DEFAULT '',
  proof_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS household_expense_splits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id uuid NOT NULL REFERENCES household_expenses(id) ON DELETE CASCADE,
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  member_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  share_amount integer NOT NULL CHECK (share_amount >= 0),
  percentage numeric(5, 2),
  is_settled boolean NOT NULL DEFAULT false,
  settled_at timestamptz,
  UNIQUE (expense_id, member_user_id)
);

ALTER TABLE household_expenses ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON household_expenses TO authenticated;
DROP POLICY IF EXISTS "manage_household_expenses" ON household_expenses;
CREATE POLICY "manage_household_expenses"
  ON household_expenses FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id));

ALTER TABLE household_expense_splits ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON household_expense_splits TO authenticated;
DROP POLICY IF EXISTS "manage_household_expense_splits" ON household_expense_splits;
CREATE POLICY "manage_household_expense_splits"
  ON household_expense_splits FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id));

-- ── 4. CHORE MANAGEMENT ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS household_chores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  title text NOT NULL,
  assigned_to_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_to_name text NOT NULL DEFAULT 'Unassigned',
  due_date date NOT NULL,
  rotation text NOT NULL DEFAULT 'weekly' CHECK (rotation IN ('once', 'daily', 'weekly', 'biweekly')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE household_chores ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON household_chores TO authenticated;
DROP POLICY IF EXISTS "manage_household_chores" ON household_chores;
CREATE POLICY "manage_household_chores"
  ON household_chores FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id));

-- ── 5. SHARED GROCERY LIST ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS household_groceries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity text NOT NULL DEFAULT '1',
  category text NOT NULL DEFAULT 'Essentials',
  assigned_to_name text,
  purchased boolean NOT NULL DEFAULT false,
  added_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE household_groceries ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON household_groceries TO authenticated;
DROP POLICY IF EXISTS "manage_household_groceries" ON household_groceries;
CREATE POLICY "manage_household_groceries"
  ON household_groceries FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id));

-- ── 6. MOVE-IN / MOVE-OUT CHECKLIST ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS household_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  checklist_type text NOT NULL CHECK (checklist_type IN ('move_in', 'move_out')),
  title text NOT NULL,
  assigned_to_name text NOT NULL DEFAULT 'All Members',
  notes text NOT NULL DEFAULT '',
  photo_url text,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE household_checklists ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON household_checklists TO authenticated;
DROP POLICY IF EXISTS "manage_household_checklists" ON household_checklists;
CREATE POLICY "manage_household_checklists"
  ON household_checklists FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id));

-- ── 7. ROOMMATE AGREEMENT BUILDER (Planning Aid, Not Legal Advice) ───────────
CREATE TABLE IF NOT EXISTS household_agreements (
  household_id uuid PRIMARY KEY REFERENCES households(id) ON DELETE CASCADE,
  rent_schedule text NOT NULL DEFAULT '',
  bills_split_rule text NOT NULL DEFAULT '',
  chore_expectations text NOT NULL DEFAULT '',
  guest_policy text NOT NULL DEFAULT '',
  quiet_hours text NOT NULL DEFAULT '',
  shared_spaces_rule text NOT NULL DEFAULT '',
  acknowledged_user_ids uuid[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE household_agreements ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON household_agreements TO authenticated;
DROP POLICY IF EXISTS "manage_household_agreements" ON household_agreements;
CREATE POLICY "manage_household_agreements"
  ON household_agreements FOR ALL TO authenticated
  USING (is_household_member(household_id))
  WITH CHECK (is_household_member(household_id));
