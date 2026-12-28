-- ============================================================================
-- LivSync Phase 3: Performance Indexes, Duplicate Cleanup & updated_at Triggers
-- ============================================================================

-- ── 1. Remove duplicate index on preferences(user_id) ───────────────────────
DROP INDEX IF EXISTS public.idx_preferences_user_id;

-- ── 2. Missing Foreign-Key, Filter & RLS Indexes ────────────────────────────
CREATE INDEX IF NOT EXISTS idx_saved_profiles_candidate_id ON public.saved_profiles(candidate_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_two ON public.conversations(participant_two);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_living_groups_creator_id ON public.living_groups(creator_id);
CREATE INDEX IF NOT EXISTS idx_living_groups_city ON public.living_groups(city);
CREATE INDEX IF NOT EXISTS idx_living_group_members_user_id ON public.living_group_members(user_id);
CREATE INDEX IF NOT EXISTS idx_community_events_organizer_id ON public.community_events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_community_events_city ON public.community_events(city);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_user_id ON public.event_rsvps(user_id);
CREATE INDEX IF NOT EXISTS idx_listing_private_details_owner_id ON public.listing_private_details(owner_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id ON public.user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS idx_reports_reporter_id ON public.reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_verification_requests_user_id ON public.verification_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_requests_listing_id ON public.verification_requests(listing_id);
CREATE INDEX IF NOT EXISTS idx_verification_requests_status ON public.verification_requests(status);
CREATE INDEX IF NOT EXISTS idx_visit_requests_listing_id ON public.visit_requests(listing_id);
CREATE INDEX IF NOT EXISTS idx_visit_requests_requester_id ON public.visit_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_visit_requests_owner_id ON public.visit_requests(owner_id);
CREATE INDEX IF NOT EXISTS idx_community_post_likes_user_id ON public.community_post_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_community_post_saves_user_id ON public.community_post_saves(user_id);
CREATE INDEX IF NOT EXISTS idx_community_comments_author_id ON public.community_comments(author_id);
CREATE INDEX IF NOT EXISTS idx_community_poll_votes_user_id ON public.community_poll_votes(user_id);
CREATE INDEX IF NOT EXISTS idx_event_reminders_user_id ON public.event_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_households_created_by ON public.households(created_by);
CREATE INDEX IF NOT EXISTS idx_household_announcements_household_id ON public.household_announcements(household_id);
CREATE INDEX IF NOT EXISTS idx_household_announcements_author_id ON public.household_announcements(author_id);
CREATE INDEX IF NOT EXISTS idx_household_expenses_household_id ON public.household_expenses(household_id);
CREATE INDEX IF NOT EXISTS idx_household_expenses_paid_by ON public.household_expenses(paid_by_user_id);
CREATE INDEX IF NOT EXISTS idx_household_expenses_created_by ON public.household_expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_household_expense_splits_household_id ON public.household_expense_splits(household_id);
CREATE INDEX IF NOT EXISTS idx_household_expense_splits_member_id ON public.household_expense_splits(member_user_id);
CREATE INDEX IF NOT EXISTS idx_household_chores_household_id ON public.household_chores(household_id);
CREATE INDEX IF NOT EXISTS idx_household_chores_assigned_to ON public.household_chores(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_household_groceries_household_id ON public.household_groceries(household_id);
CREATE INDEX IF NOT EXISTS idx_household_checklists_household_id ON public.household_checklists(household_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor_created ON public.admin_audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_submissions_user_id ON public.feedback_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_submissions_status ON public.feedback_submissions(status);
CREATE INDEX IF NOT EXISTS idx_data_requests_user_id ON public.data_requests(user_id);

-- ── 3. Automatic updated_at trigger ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles',
    'preferences',
    'listings',
    'conversations',
    'living_groups',
    'community_events',
    'verification_requests',
    'visit_requests',
    'community_posts',
    'notification_preferences',
    'households',
    'household_agreements',
    'feedback_submissions',
    'subscriptions'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      t,
      t
    );
  END LOOP;
END;
$$;
