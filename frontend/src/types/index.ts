// ── User Intent ──────────────────────────────────────────────
export type UserIntent = 'seeking-room' | 'has-place';

// ── Vibe & Personality ───────────────────────────────────────
export type PersonalityTrait =
  | 'introvert' | 'extrovert' | 'ambivert';

export type EnergyLevel =
  | 'calm' | 'moderate' | 'high-energy';

export type SocialStyle =
  | 'homebody' | 'social-butterfly' | 'balanced';

export type CleanlinessLevel = 1 | 2 | 3 | 4 | 5;

export type SleepSchedule =
  | 'early-bird' | 'night-owl' | 'flexible';

export type FoodPreference =
  | 'vegetarian' | 'non-vegetarian' | 'eggetarian' | 'vegan' | 'no-preference';

export type WorkStyle =
  | 'student' | 'working-professional' | 'freelancer' | 'shift-worker' | 'hybrid';

export type GuestPolicy =
  | 'rarely' | 'sometimes' | 'often';

export type NoisePreference =
  | 'silent' | 'moderate' | 'lively';

export type GenderPreference =
  | 'male' | 'female' | 'any';

// ── Interests / Tags ─────────────────────────────────────────
export const INTEREST_OPTIONS = [
  'Music', 'Gaming', 'Cooking', 'Fitness', 'Reading',
  'Movies', 'Travel', 'Photography', 'Art', 'Sports',
  'Yoga', 'Dancing', 'Coding', 'Startups', 'Podcasts',
  'Anime', 'Gardening', 'Volunteering', 'Fashion', 'Food Explorer',
] as const;

export type Interest = typeof INTEREST_OPTIONS[number];

// ── Skill / Contribution Tags ────────────────────────────────
export const SKILL_OPTIONS = [
  'Great Cook', 'Cleanliness Pro', 'Handy Fixer', 'Budget Manager',
  'Night Driver', 'Social Connector', 'Calm Mediator', 'Morning Motivator',
  'Tech Savvy', 'Pet Lover',
] as const;

export type Skill = typeof SKILL_OPTIONS[number];

export type VerificationStatus = 'unverified' | 'pending' | 'approved' | 'rejected';

export interface DealbreakerSettings {
  strictNonSmoking: boolean;
  strictNoPets: boolean;
  strictBudgetCeiling: boolean;
  strictGenderMatch: boolean;
  strictMoveInWindow: boolean;
}

export interface PrivacySettings {
  showExactAge: boolean;
  showOccupation: boolean;
  showBudget: boolean;
  hideExactAddress: boolean;
}

// ── User Profile ─────────────────────────────────────────────
export interface UserProfile {
  id: string;
  displayName: string;
  email?: string;
  isDemo?: boolean;
  age: number;
  gender: 'male' | 'female' | 'non-binary';
  avatarUrl: string;
  city: string;
  occupation: string;
  bio: string;
  intent: UserIntent;
  createdAt: string;

  // Vibe profile
  personality: PersonalityTrait;
  energyLevel: EnergyLevel;
  socialStyle: SocialStyle;
  cleanliness: CleanlinessLevel;
  sleepSchedule: SleepSchedule;
  foodPreference: FoodPreference;
  workStyle: WorkStyle;
  guestPolicy: GuestPolicy;
  noisePreference: NoisePreference;
  smoking: boolean;
  drinking: boolean;
  pets: boolean;

  // Interests & skills
  interests: Interest[];
  skills: Skill[];

  // Budget & Availability
  budget: number;
  moveInDate?: string;
  stayDurationMonths?: number;

  // Preferences for a roommate
  preferredGender: GenderPreference;
  preferredAgeMin: number;
  preferredAgeMax: number;

  // Phase 2 Trust, Privacy & Dealbreakers
  dealbreakers?: DealbreakerSettings;
  privacySettings?: PrivacySettings;
  verificationStatus?: VerificationStatus;
  verificationLevel?: string;

  // For "has-place" users: room info
  roomInfo?: RoomInfo;
}

// ── Room Info (for users who have a place) ───────────────────
export interface RoomInfo {
  title?: string;
  locality: string;
  rentPerPerson: number;
  deposit?: number;
  maintenanceFee?: number | null;
  utilitiesFee?: number | null;
  internetFee?: number | null;
  otherCharges?: number | null;
  roomType?: 'private' | 'shared';
  bathroomType?: 'attached' | 'shared';
  totalCapacity: number;
  currentOccupants: number;
  furnishing: 'fully-furnished' | 'semi-furnished' | 'unfurnished';
  amenities: string[];
  photoUrls: string[];
  description: string;
  availableFrom?: string;
  availableFromDate?: string;
  occupiedUntilDate?: string;
  minimumStay?: string;
  minStayMonths?: number;
  approxLat?: number;
  approxLng?: number;
  privateAddress?: string;
  visitSlots?: string[];
  verificationStatus?: VerificationStatus;
  verificationLevel?: string;
}

// ── Community Events ─────────────────────────────────────────
export interface CommunityEvent {
  id: string;
  title: string;
  city: string;
  locality: string;
  dateLabel: string;
  timeLabel: string;
  price: number; // 0 = Free
  category: 'Mixer' | 'Open House' | 'Coliving' | 'Workshop';
  attendeesCount: number;
  photoUrl: string;
  organizerName: string;
  organizerAvatar: string;
  description: string;
  tags: string[];
}

// ── User Created Listings (Active / Draft) ───────────────────
export interface UserListingPost {
  id: string;
  type: 'room' | 'roommate' | 'event';
  status: 'active' | 'draft';
  title: string;
  description: string;
  city: string;
  locality: string;
  price: number;
  deposit?: number;
  maintenanceFee?: number | null;
  utilitiesFee?: number | null;
  internetFee?: number | null;
  otherCharges?: number | null;
  roomType?: 'private' | 'shared';
  bathroomType?: 'attached' | 'shared';
  bedrooms?: number;
  furnishing?: 'fully-furnished' | 'semi-furnished' | 'unfurnished';
  amenities?: string[];
  photoUrl: string;
  availableFrom?: string;
  availableFromDate?: string;
  occupiedUntilDate?: string;
  minimumStay?: string;
  minStayMonths?: number;
  approxLat?: number;
  approxLng?: number;
  privateAddress?: string;
  visitSlots?: string[];
  verificationStatus?: VerificationStatus;
  verificationLevel?: string;
  createdAt: string;
}

// ── Phase 2 Trust, Safety & Visit Scheduling ─────────────────
export interface VisitRequest {
  id: string;
  listingId: string;
  listingTitle: string;
  requesterId: string;
  requesterName: string;
  ownerId: string;
  ownerName: string;
  visitMode: 'in-person' | 'virtual';
  proposedSlot: string;
  note: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'rescheduled';
  createdAt: string;
}

export interface SafetyReport {
  id: string;
  targetType: 'profile' | 'listing' | 'message' | 'community_post' | 'community_comment';
  targetId: string;
  targetName: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewing' | 'resolved';
  createdAt: string;
}

export interface VerificationRequestItem {
  id: string;
  entityType: 'profile' | 'listing';
  targetId: string;
  targetName: string;
  verificationType: string;
  evidenceUrl: string;
  notes: string;
  status: VerificationStatus;
  createdAt: string;
}

// ── Chat & Connections ───────────────────────────────────────
export interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
  imageUrl?: string;
}

export interface ChatThread {
  profile: UserProfile;
  online: boolean;
  messages: ChatMessage[];
}

export interface UserConnectionRequest {
  id: string;
  profile: UserProfile;
  direction: 'received' | 'sent';
  status: 'pending' | 'accepted' | 'declined';
  message: string;
  createdAt: string;
}

// ── Living Group Item ────────────────────────────────────────
export interface LivingGroupItem {
  id: string;
  name: string;
  city: string;
  locality: string;
  maxSize: number;
  budgetMin: number;
  budgetMax: number;
  compatibilityScore: number;
  description: string;
  tags: string[];
  members: { name: string; occupation: string; vibeScore: number }[];
}

// ── Legacy / Supabase DB Compatibility Types ─────────────────
export type Routine = 'student' | 'professional' | 'shift-worker' | 'freelancer';
export type NoiseLevel = 'quiet' | 'moderate' | 'lively';

export interface Profile {
  id: string;
  display_name: string;
  avatar_url?: string | null;
  city?: string;
  occupation?: string;
  bio?: string;
  age?: number;
  gender?: 'male' | 'female' | 'non-binary';
  intent?: UserIntent;
  interests?: Interest[];
  skills?: Skill[];
  room_info?: RoomInfo | null;
  verified?: boolean;
  verification_status?: VerificationStatus;
  verification_level?: string;
  move_in_date?: string | null;
  stay_duration_months?: number | null;
  privacy_settings?: PrivacySettings | null;
  dealbreakers?: DealbreakerSettings | null;
  profile_complete?: boolean;
  is_visible?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Preferences {
  id?: string;
  user_id: string;
  budget: number;
  city: string;
  food_preference: FoodPreference | 'no-preference';
  sleep_time: string;
  wake_time: string;
  cleanliness: number;
  routine: Routine;
  guests: GuestPolicy | 'never' | 'occasionally';
  smoking: boolean;
  drinking?: boolean;
  pets: boolean;
  noise_level: NoiseLevel;
  personality?: PersonalityTrait;
  energy_level?: EnergyLevel;
  social_style?: SocialStyle;
  sleep_schedule?: SleepSchedule;
  work_style?: WorkStyle;
  guest_policy?: GuestPolicy;
  noise_preference?: NoisePreference;
  preferred_gender?: GenderPreference;
  preferred_age_min?: number;
  preferred_age_max?: number;
  move_in_date?: string | null;
  stay_duration_months?: number | null;
  dealbreakers?: DealbreakerSettings | null;
  updated_at?: string;
}

export interface CompatibilityFactor {
  name: string;
  score: number;
  weight: number;
  match: 'similar' | 'different' | 'unknown';
  description: string;
}

export interface CompatibilityResult {
  score: number;
  label: string;
  factors: CompatibilityFactor[];
  availableWeight: number;
  isPartial: boolean;
  strengths: string[];
  differences: string[];
  missingFactors: string[];
}

export interface CandidateProfile {
  profile: Profile;
  preferences: Preferences | null;
  compatibility: CompatibilityResult;
  isSaved: boolean;
  requestStatus?: 'none' | 'pending' | 'sent' | 'received' | 'accepted' | 'rejected';
  requestId?: string;
  requestMessage?: string;
}

export interface RoommateRequest {
  id: string;
  sender_id: string;
  recipient_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  message?: string;
  created_at: string;
  updated_at: string;
}

// ── Compatibility ────────────────────────────────────────────
export type VibeLabel = 'Excellent Match' | 'High Compatibility' | 'Good Match' | 'Potential Match';

export interface ComparisonRow {
  label: string;
  yours: string;
  theirs: string;
  status: 'match' | 'close' | 'conflict';
}

export interface VibeMatch {
  overallScore: number; // 0-100
  label: VibeLabel;
  factors: VibeMatchFactor[];
  strengths: string[];
  complementary: string[]; // e.g., "They love cooking, you don't!"
  differences: string[];
  dealbreakerConflicts: string[];
  recommendationReasons: string[];
  sideBySideComparison: ComparisonRow[];
  availabilityMatchScore: number;
  availabilitySummary: string;
}

export interface VibeMatchFactor {
  name: string;
  score: number; // 0-100
  icon: string;
  description: string;
  type: 'similar' | 'complementary' | 'different';
}

// ── Candidate Card ───────────────────────────────────────────
export interface CandidateCard {
  profile: UserProfile;
  vibeMatch: VibeMatch;
  isSaved: boolean;
  connectionStatus: 'none' | 'sent' | 'received' | 'connected';
  mutualInterests: Interest[];
}

// ── Living Group ─────────────────────────────────────────────
export interface LivingGroup {
  id: string;
  name: string;
  members: UserProfile[];
  maxSize: number;
  budgetRange: { min: number; max: number };
  city: string;
  vibeScore: number;
  createdAt: string;
}

// ── Connection Request ───────────────────────────────────────
export interface ConnectionRequest {
  id: string;
  senderId: string;
  recipientId: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

// ── Filter Options ───────────────────────────────────────────
export interface FilterOptions {
  city: string;
  minBudget: number;
  maxBudget: number;
  workStyle: WorkStyle | 'all';
  foodPreference: FoodPreference | 'all';
  gender: GenderPreference;
  sleepSchedule: SleepSchedule | 'all';
  smoking: 'any' | 'no' | 'yes';
  pets: 'any' | 'no' | 'yes';
  interests: Interest[];
  sortBy: 'vibe-score' | 'budget-asc' | 'budget-desc' | 'newest';
}

// ── Phase 3: Swipe-to-Match, Daily Suggestions & Comparison ──
export type SwipeDecision = 'interested' | 'skip';

export interface SwipeRecord {
  targetId: string;
  decision: SwipeDecision;
  updatedAt: string;
}

export interface SwipeActionResult {
  targetId: string;
  decision: SwipeDecision;
  isMutual: boolean;
}

export type DailySuggestionStatus = 'dismissed' | 'saved' | 'acted';

export interface DailySuggestionItem {
  candidate: CandidateCard;
  dateKey: string;
  suggestionReason: string;
  isNewToday: boolean;
}

export interface RoommateComparisonRow {
  key: string;
  label: string;
  values: string[];
  hasDifference: boolean;
  isHighlight?: boolean;
}

export interface RoommateComparisonData {
  candidates: CandidateCard[];
  rows: RoommateComparisonRow[];
  bestMatchId: string | null;
}

// ── Phase 4: Community Feed, Polls, Events, Progress & Smart Notifications ──
export type CommunityPostType = 'discussion' | 'question' | 'poll';

export type CommunityPostCategory =
  | 'Housing Question'
  | 'Moving Experience'
  | 'Local Tip'
  | 'Coliving Advice'
  | 'Community Poll';

export interface CommunityComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  body: string;
  createdAt: string;
}

export interface CommunityPollOption {
  label: string;
  votes: number;
}

export interface CommunityPollData {
  id: string;
  options: CommunityPollOption[];
  votedOptionIndex: number | null;
}

export interface CommunityPostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorCity: string;
  authorAvatar?: string;
  postType: CommunityPostType;
  category: CommunityPostCategory;
  city: string;
  title: string;
  body: string;
  photoUrl?: string;
  likesCount: number;
  isLiked: boolean;
  isSaved: boolean;
  comments: CommunityComment[];
  poll?: CommunityPollData;
  createdAt: string;
}

export type NotificationCategory =
  | 'matchesAndRequests'
  | 'messages'
  | 'savedListingUpdates'
  | 'eventReminders'
  | 'communityActivity';

export interface NotificationPreferences {
  matchesAndRequests: boolean;
  messages: boolean;
  savedListingUpdates: boolean;
  eventReminders: boolean;
  communityActivity: boolean;
  inAppEnabled?: boolean;
  emailEnabled?: boolean;
  pushEnabled?: boolean;
  unsubscribedAll?: boolean;
}

export interface SmartNotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  subtitle: string;
  linkPage: 'discover' | 'saved' | 'connections' | 'groups' | 'profile';
  eventId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ProfileCompletionStep {
  id: string;
  label: string;
  benefit: string;
  completed: boolean;
  actionTarget: 'edit-profile' | 'vibe-quiz' | 'trust-dealbreakers' | 'create-listing';
}

export interface ProfileCompletionSummary {
  percent: number;
  completedCount: number;
  totalCount: number;
  steps: ProfileCompletionStep[];
  nextRecommended: ProfileCompletionStep | null;
}

// ── Phase 5: Living-Together Ecosystem (Private Households) ──
export type ExpenseCategory = 'Rent' | 'Utilities' | 'Groceries' | 'Internet' | 'Other';
export type ExpenseSplitMethod = 'equal' | 'custom' | 'percentage';

export interface HouseholdMember {
  userId: string;
  displayName: string;
  role: 'owner' | 'member';
  status: 'active' | 'invited';
}

export interface HouseholdAnnouncement {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  eventDate?: string;
  createdAt: string;
}

export interface HouseholdExpenseSplit {
  memberUserId: string;
  memberName: string;
  shareAmount: number;
  percentage?: number;
  isSettled: boolean;
}

export interface HouseholdExpense {
  id: string;
  paidByUserId: string;
  paidByName: string;
  title: string;
  category: ExpenseCategory;
  totalAmount: number;
  splitMethod: ExpenseSplitMethod;
  expenseDate: string;
  notes: string;
  proofUrl?: string;
  splits: HouseholdExpenseSplit[];
  createdAt: string;
}

export interface HouseholdChore {
  id: string;
  title: string;
  assignedToId: string;
  assignedToName: string;
  dueDate: string;
  rotation: 'once' | 'daily' | 'weekly' | 'biweekly';
  status: 'pending' | 'completed';
}

export interface HouseholdGroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  assignedToName?: string;
  purchased: boolean;
}

export interface HouseholdChecklistItem {
  id: string;
  checklistType: 'move_in' | 'move_out';
  title: string;
  assignedToName: string;
  notes: string;
  photoUrl?: string;
  completed: boolean;
}

export interface RoommateAgreementData {
  rentSchedule: string;
  billsSplitRule: string;
  choreExpectations: string;
  guestPolicy: string;
  quietHours: string;
  sharedSpacesRule: string;
  acknowledgedUserIds: string[];
  updatedAt: string;
}

export interface HouseholdSpace {
  id: string;
  name: string;
  city: string;
  addressLabel: string;
  moveInDate?: string;
  createdBy: string;
  members: HouseholdMember[];
  announcements: HouseholdAnnouncement[];
  expenses: HouseholdExpense[];
  chores: HouseholdChore[];
  groceries: HouseholdGroceryItem[];
  checklists: HouseholdChecklistItem[];
  agreement: RoommateAgreementData;
}

// ── Phase 6: AI, Admin, Moderation, Analytics, Feedback & Subscriptions ──
export type PlatformRole = 'user' | 'moderator' | 'admin';
export type PlanTier = 'free' | 'plus' | 'household_pro';
export type SubscriptionStatus = 'active' | 'past_due' | 'cancelled';

export interface AdminAuditLogEntry {
  id: string;
  actorId: string;
  actorRole: PlatformRole;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface ListingPerformanceMetric {
  listingId: string;
  views: number;
  saves: number;
  inquiries: number;
}

export interface AggregatedPlatformAnalytics {
  totalRegisteredProfiles: number;
  profileCompletionRatePct: number;
  activeListingsCount: number;
  totalConnectionRequests: number;
  mutualMatchRatePct: number;
  communityPostsCount: number;
  upcomingEventsCount: number;
  activeHouseholdsCount: number;
}

export interface FeedbackSubmissionItem {
  id: string;
  category: 'Bug Report' | 'Feature Idea' | 'Safety Suggestion' | 'UX Feedback';
  description: string;
  attachmentUrl?: string;
  status: 'open' | 'reviewing' | 'planned' | 'resolved';
  teamResponse: string;
  createdAt: string;
}

export interface DataRequestItem {
  id: string;
  requestType: 'export' | 'deletion' | 'consent_update';
  notes: string;
  status: 'pending' | 'completed';
  createdAt: string;
}

export interface SubscriptionRecord {
  planId: PlanTier;
  status: SubscriptionStatus;
  billingCycle: 'monthly' | 'annual';
  provider: string;
  renewsAt?: string;
  cancelAtPeriodEnd: boolean;
}
