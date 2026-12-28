-- ============================================================================
-- LivSync Phase 2: Composite Indexes, Server-Side Analytics RPC & Household RLS
-- ============================================================================
-- Non-destructive, additive migration. Preserves all existing records.
--
-- ROLLBACK INSTRUCTIONS:
--   DROP FUNCTION IF EXISTS public.get_my_listing_performance();
--   DROP INDEX IF EXISTS public.idx_listings_status_city_created;
--   DROP INDEX IF EXISTS public.idx_profiles_visible_city_updated;
--   DROP INDEX IF EXISTS public.idx_messages_conv_created;
--   DROP INDEX IF EXISTS public.idx_notifications_user_unread_created;
--   DROP INDEX IF EXISTS public.idx_listing_analytics_owner_listing_type;
-- ============================================================================

-- ── 1. Composite Indexes for High-Frequency Queries & Stable Pagination ─────
CREATE INDEX IF NOT EXISTS idx_listings_status_city_created
  ON public.listings(status, city, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_profiles_visible_city_updated
  ON public.profiles(is_visible, city, updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created
  ON public.messages(conversation_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread_created
  ON public.notifications(user_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_listing_analytics_owner_listing_type
  ON public.listing_analytics_events(owner_id, listing_id, event_type);

-- ── 2. Server-Side Aggregation RPC for Owner Listing Analytics ──────────────
-- Eliminates fetching raw event rows to count views/saves/inquiries in JS.
CREATE OR REPLACE FUNCTION public.get_my_listing_performance()
RETURNS TABLE (
  listing_id text,
  views bigint,
  saves bigint,
  inquiries bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    e.listing_id,
    COUNT(*) FILTER (WHERE e.event_type = 'view') AS views,
    COUNT(*) FILTER (WHERE e.event_type = 'save') AS saves,
    COUNT(*) FILTER (WHERE e.event_type = 'inquiry') AS inquiries
  FROM public.listing_analytics_events e
  WHERE e.owner_id = auth.uid()
  GROUP BY e.listing_id;
$$;

REVOKE ALL ON FUNCTION public.get_my_listing_performance() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_listing_performance() TO authenticated;

-- ── 3. Granular Household Sub-Table RLS (Creator / Owner Accountability) ─────
DROP POLICY IF EXISTS "household_expenses_member_all" ON public.household_expenses;
CREATE POLICY "household_expenses_select" ON public.household_expenses
  FOR SELECT TO authenticated
  USING (public.is_household_member(household_id));
CREATE POLICY "household_expenses_insert" ON public.household_expenses
  FOR INSERT TO authenticated
  WITH CHECK (public.is_household_member(household_id) AND created_by = auth.uid());
CREATE POLICY "household_expenses_update" ON public.household_expenses
  FOR UPDATE TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));
CREATE POLICY "household_expenses_delete" ON public.household_expenses
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_expenses.household_id
        AND hm.user_id = auth.uid()
        AND hm.role = 'owner'
        AND hm.status = 'active'
    )
  );

DROP POLICY IF EXISTS "household_chores_member_all" ON public.household_chores;
CREATE POLICY "household_chores_select" ON public.household_chores
  FOR SELECT TO authenticated
  USING (public.is_household_member(household_id));
CREATE POLICY "household_chores_insert" ON public.household_chores
  FOR INSERT TO authenticated
  WITH CHECK (public.is_household_member(household_id) AND created_by = auth.uid());
CREATE POLICY "household_chores_update" ON public.household_chores
  FOR UPDATE TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));
CREATE POLICY "household_chores_delete" ON public.household_chores
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_chores.household_id
        AND hm.user_id = auth.uid()
        AND hm.role = 'owner'
        AND hm.status = 'active'
    )
  );

DROP POLICY IF EXISTS "household_groceries_member_all" ON public.household_groceries;
CREATE POLICY "household_groceries_select" ON public.household_groceries
  FOR SELECT TO authenticated
  USING (public.is_household_member(household_id));
CREATE POLICY "household_groceries_insert" ON public.household_groceries
  FOR INSERT TO authenticated
  WITH CHECK (public.is_household_member(household_id) AND added_by = auth.uid());
CREATE POLICY "household_groceries_update" ON public.household_groceries
  FOR UPDATE TO authenticated
  USING (public.is_household_member(household_id))
  WITH CHECK (public.is_household_member(household_id));
CREATE POLICY "household_groceries_delete" ON public.household_groceries
  FOR DELETE TO authenticated
  USING (
    added_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_groceries.household_id
        AND hm.user_id = auth.uid()
        AND hm.role = 'owner'
        AND hm.status = 'active'
    )
  );
