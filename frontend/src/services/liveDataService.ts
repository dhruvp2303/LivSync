import { supabase } from '@/lib/supabase';
import {
  deriveConversationAesKey,
  decryptE2eePayload,
  encryptE2eePayload,
  getOrCreateDeviceIdentity,
  rotateDeviceIdentity,
  type E2eeEncryptionMeta,
} from '@/utils/e2eeCrypto';
import { createClientMessageId } from '@/utils/offlineMessageQueue';
import type {
  AdminAuditLogEntry,
  ChatMessage,
  ChatThread,
  CleanlinessLevel,
  CommunityEvent,
  CommunityPostCategory,
  CommunityPostItem,
  CommunityPostType,
  DailySuggestionStatus,
  DataRequestItem,
  ExpenseCategory,
  ExpenseSplitMethod,
  FeedbackSubmissionItem,
  HouseholdChecklistItem,
  HouseholdChore,
  HouseholdExpense,
  HouseholdGroceryItem,
  HouseholdSpace,
  ListingPerformanceMetric,
  LivingGroupItem,
  NotificationPreferences,
  PlatformRole,
  Profile,
  Preferences,
  RoommateAgreementData,
  SafetyReport,
  SubscriptionRecord,
  SwipeDecision,
  UserConnectionRequest,
  UserListingPost,
  UserProfile,
  VerificationRequestItem,
  VisitRequest,
} from '@/types';

export interface AppNotification {
  id: string;
  type?: string;
  title: string;
  body: string;
  linkPage: 'discover' | 'connections' | 'groups' | 'saved' | 'profile';
  isRead: boolean;
  createdAt: string;
  expiresAt?: string | null;
  deepLinkParams?: Record<string, unknown>;
}

export function mapDbToUserProfile(
  prof: Profile,
  pref?: Partial<Preferences> | null,
  opts?: { email?: string; isDemo?: boolean }
): UserProfile {
  const cleanlinessNum = Math.min(5, Math.max(1, Number(pref?.cleanliness ?? 4))) as CleanlinessLevel;
  const workStyle =
    pref?.work_style ||
    (pref?.routine === 'student'
      ? 'student'
      : pref?.routine === 'freelancer'
      ? 'freelancer'
      : pref?.routine === 'shift-worker'
      ? 'shift-worker'
      : 'working-professional');

  const noisePref =
    pref?.noise_preference ||
    (pref?.noise_level === 'quiet'
      ? 'silent'
      : pref?.noise_level === 'lively'
      ? 'lively'
      : 'moderate');

  const guestPol =
    pref?.guest_policy ||
    (pref?.guests === 'never'
      ? 'rarely'
      : pref?.guests === 'often'
      ? 'often'
      : 'sometimes');

  return {
    id: prof.id,
    displayName: prof.display_name || 'LivSync Member',
    email: opts?.email,
    isDemo: opts?.isDemo ?? false,
    age: prof.age ?? 23,
    gender: prof.gender ?? 'male',
    avatarUrl: prof.avatar_url || '',
    city: prof.city || pref?.city || 'Ahmedabad',
    occupation: prof.occupation || 'Professional',
    bio: prof.bio || '',
    intent: prof.intent ?? 'seeking-room',
    createdAt: prof.created_at || new Date().toISOString(),
    personality: pref?.personality ?? 'ambivert',
    energyLevel: pref?.energy_level ?? 'moderate',
    socialStyle: pref?.social_style ?? 'balanced',
    cleanliness: cleanlinessNum,
    sleepSchedule: pref?.sleep_schedule ?? 'flexible',
    foodPreference: pref?.food_preference ?? 'vegetarian',
    workStyle,
    guestPolicy: guestPol,
    noisePreference: noisePref,
    smoking: Boolean(pref?.smoking ?? false),
    drinking: Boolean(pref?.drinking ?? false),
    pets: Boolean(pref?.pets ?? false),
    interests: Array.isArray(prof.interests) ? prof.interests : [],
    skills: Array.isArray(prof.skills) ? prof.skills : [],
    budget: Number(pref?.budget ?? 8000),
    preferredGender: pref?.preferred_gender ?? 'any',
    preferredAgeMin: Number(pref?.preferred_age_min ?? 19),
    preferredAgeMax: Number(pref?.preferred_age_max ?? 32),
    moveInDate: prof.move_in_date ?? pref?.move_in_date ?? undefined,
    stayDurationMonths: prof.stay_duration_months ?? pref?.stay_duration_months ?? undefined,
    verificationStatus: prof.verification_status ?? (prof.verified ? 'approved' : 'unverified'),
    verificationLevel: prof.verification_level ?? (prof.verified ? 'Contact Verified' : undefined),
    privacySettings: prof.privacy_settings ?? undefined,
    dealbreakers: prof.dealbreakers ?? pref?.dealbreakers ?? undefined,
    roomInfo: prof.room_info ?? undefined,
  };
}

export async function saveUserProfileAndPreferences(
  userId: string,
  user: UserProfile,
  isVisible = true
): Promise<{ error: string | null }> {
  try {
    const { error: profErr } = await supabase.from('profiles').upsert({
      id: userId,
      display_name: user.displayName,
      avatar_url: user.avatarUrl || null,
      city: user.city,
      occupation: user.occupation,
      bio: user.bio,
      age: user.age,
      gender: user.gender,
      intent: user.intent,
      interests: user.interests,
      skills: user.skills,
      room_info: user.roomInfo ?? null,
      move_in_date: user.moveInDate ?? null,
      stay_duration_months: user.stayDurationMonths ?? null,
      privacy_settings: user.privacySettings ?? {
        showExactAge: true,
        showOccupation: true,
        showBudget: true,
        hideExactAddress: true,
      },
      profile_complete: true,
      is_visible: isVisible,
      updated_at: new Date().toISOString(),
    });
    if (profErr) return { error: profErr.message };

    const routineMapped =
      user.workStyle === 'student'
        ? 'student'
        : user.workStyle === 'freelancer'
        ? 'freelancer'
        : user.workStyle === 'shift-worker'
        ? 'shift-worker'
        : 'professional';

    const noiseMapped =
      user.noisePreference === 'silent'
        ? 'quiet'
        : user.noisePreference === 'lively'
        ? 'lively'
        : 'moderate';

    const guestsMapped =
      user.guestPolicy === 'rarely'
        ? 'never'
        : user.guestPolicy === 'often'
        ? 'often'
        : 'occasionally';

    const { error: prefErr } = await supabase.from('preferences').upsert(
      {
        user_id: userId,
        budget: user.budget,
        city: user.city,
        food_preference: user.foodPreference,
        sleep_time: user.sleepSchedule === 'early-bird' ? '10:30 PM' : '12:00 AM',
        wake_time: user.sleepSchedule === 'early-bird' ? '06:30 AM' : '08:30 AM',
        cleanliness: user.cleanliness,
        routine: routineMapped,
        guests: guestsMapped,
        smoking: user.smoking,
        drinking: user.drinking,
        pets: user.pets,
        noise_level: noiseMapped,
        personality: user.personality,
        energy_level: user.energyLevel,
        social_style: user.socialStyle,
        sleep_schedule: user.sleepSchedule,
        work_style: user.workStyle,
        guest_policy: user.guestPolicy,
        noise_preference: user.noisePreference,
        preferred_gender: user.preferredGender,
        preferred_age_min: user.preferredAgeMin,
        preferred_age_max: user.preferredAgeMax,
        dealbreakers: user.dealbreakers ?? {
          strictNonSmoking: false,
          strictNoPets: false,
          strictBudgetCeiling: false,
          strictGenderMatch: false,
          strictMoveInWindow: false,
        },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    if (prefErr) return { error: prefErr.message };

    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to save profile data.' };
  }
}

export async function fetchLiveCandidatesFromDb(
  currentUserId: string
): Promise<{ profiles: UserProfile[]; error: string | null }> {
  try {
    const { data: dbProfiles, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', currentUserId)
      .eq('is_visible', true)
      .order('updated_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(100);

    if (profErr) return { profiles: [], error: profErr.message };
    if (!dbProfiles || dbProfiles.length === 0) return { profiles: [], error: null };

    const ids = dbProfiles.map((p: Profile) => p.id);
    const { data: dbPrefs } = await supabase
      .from('preferences')
      .select('*')
      .in('user_id', ids);

    const prefMap = new Map<string, Preferences>();
    (dbPrefs || []).forEach((p: Preferences) => prefMap.set(p.user_id, p));

    const mapped = dbProfiles.map((prof: Profile) =>
      mapDbToUserProfile(prof, prefMap.get(prof.id) ?? null, { isDemo: false })
    );
    return { profiles: mapped, error: null };
  } catch (err) {
    return {
      profiles: [],
      error: err instanceof Error ? err.message : 'Unable to fetch verified profiles.',
    };
  }
}

export async function fetchLiveListingsFromDb(
  currentUserId: string
): Promise<{ listings: UserListingPost[]; allActiveListings: (UserListingPost & { userId: string })[]; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .or(`status.eq.active,user_id.eq.${currentUserId}`)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(100);

    if (error) return { listings: [], allActiveListings: [], error: error.message };

    const mapped = (data || []).map((row) => ({
      userId: row.user_id as string,
      id: row.id as string,
      type: row.type as 'room' | 'roommate' | 'event',
      status: row.status as 'active' | 'draft',
      title: row.title as string,
      description: (row.description as string) || '',
      city: (row.city as string) || '',
      locality: (row.locality as string) || '',
      price: Number(row.price || 0),
      deposit: row.deposit != null ? Number(row.deposit) : undefined,
      maintenanceFee: row.maintenance_fee != null ? Number(row.maintenance_fee) : null,
      utilitiesFee: row.utilities_fee != null ? Number(row.utilities_fee) : null,
      internetFee: row.internet_fee != null ? Number(row.internet_fee) : null,
      otherCharges: row.other_charges != null ? Number(row.other_charges) : null,
      roomType: (row.room_type as UserListingPost['roomType']) || undefined,
      bathroomType: (row.bathroom_type as UserListingPost['bathroomType']) || undefined,
      bedrooms: row.bedrooms != null ? Number(row.bedrooms) : undefined,
      furnishing: row.furnishing as UserListingPost['furnishing'],
      amenities: Array.isArray(row.amenities) ? row.amenities : [],
      photoUrl: (row.photo_url as string) || '',
      availableFrom: (row.available_from as string) || 'Immediate',
      availableFromDate: (row.available_from_date as string) || undefined,
      occupiedUntilDate: (row.occupied_until as string) || undefined,
      minimumStay: (row.minimum_stay as string) || '06 months',
      minStayMonths: row.min_stay_months != null ? Number(row.min_stay_months) : undefined,
      approxLat: row.approx_lat != null ? Number(row.approx_lat) : undefined,
      approxLng: row.approx_lng != null ? Number(row.approx_lng) : undefined,
      visitSlots: Array.isArray(row.visit_slots) ? row.visit_slots : undefined,
      verificationStatus: (row.verification_status as UserListingPost['verificationStatus']) || 'unverified',
      verificationLevel: (row.verification_level as string) || undefined,
      createdAt: (row.created_at as string) || new Date().toISOString(),
    }));

    return {
      listings: mapped.filter((l) => l.userId === currentUserId),
      allActiveListings: mapped.filter((l) => l.status === 'active'),
      error: null,
    };
  } catch (err) {
    return {
      listings: [],
      allActiveListings: [],
      error: err instanceof Error ? err.message : 'Unable to fetch listings.',
    };
  }
}

export async function upsertListingInDb(
  userId: string,
  post: UserListingPost
): Promise<{ post: UserListingPost | null; error: string | null }> {
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      post.id
    );
    const payload = {
      ...(isUuid ? { id: post.id } : {}),
      user_id: userId,
      type: post.type,
      status: post.status,
      title: post.title,
      description: post.description,
      city: post.city,
      locality: post.locality,
      price: post.price,
      deposit: post.deposit ?? 0,
      maintenance_fee: post.maintenanceFee ?? null,
      utilities_fee: post.utilitiesFee ?? null,
      internet_fee: post.internetFee ?? null,
      other_charges: post.otherCharges ?? null,
      room_type: post.roomType ?? 'private',
      bathroom_type: post.bathroomType ?? 'attached',
      bedrooms: post.bedrooms ?? 1,
      furnishing: post.furnishing ?? 'fully-furnished',
      amenities: post.amenities ?? [],
      photo_url: post.photoUrl,
      available_from: post.availableFrom ?? 'Immediate',
      available_from_date: post.availableFromDate ?? null,
      occupied_until: post.occupiedUntilDate ?? null,
      minimum_stay: post.minimumStay ?? '06 months',
      min_stay_months: post.minStayMonths ?? 6,
      approx_lat: post.approxLat ?? null,
      approx_lng: post.approxLng ?? null,
      visit_slots: post.visitSlots ?? null,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('listings')
      .upsert(payload)
      .select()
      .single();

    if (error) return { post: null, error: error.message };
    return {
      post: {
        ...post,
        id: data.id,
        createdAt: data.created_at,
      },
      error: null,
    };
  } catch (err) {
    return {
      post: null,
      error: err instanceof Error ? err.message : 'Unable to save listing.',
    };
  }
}

export async function deleteListingInDb(id: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('listings').delete().eq('id', id);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete listing.' };
  }
}

export async function fetchSavedIdsFromDb(userId: string): Promise<string[]> {
  try {
    const { data } = await supabase
      .from('saved_profiles')
      .select('candidate_id')
      .eq('user_id', userId);
    return (data || []).map((r: { candidate_id: string }) => r.candidate_id);
  } catch {
    return [];
  }
}

export async function toggleSavedInDb(
  userId: string,
  candidateId: string,
  shouldSave: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldSave) {
      const { error } = await supabase
        .from('saved_profiles')
        .upsert({ user_id: userId, candidate_id: candidateId });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('saved_profiles')
      .delete()
      .eq('user_id', userId)
      .eq('candidate_id', candidateId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update saved item.' };
  }
}

export async function fetchRequestsFromDb(
  userId: string,
  knownProfiles: UserProfile[]
): Promise<UserConnectionRequest[]> {
  try {
    const { data, error } = await supabase
      .from('roommate_requests')
      .select('*')
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error || !data) return [];

    const profileMap = new Map(knownProfiles.map((p) => [p.id, p]));
    const missingIds = new Set<string>();
    data.forEach((r) => {
      const otherId = r.sender_id === userId ? r.recipient_id : r.sender_id;
      if (!profileMap.has(otherId)) missingIds.add(otherId);
    });

    if (missingIds.size > 0) {
      const { data: extraProfs } = await supabase
        .from('profiles')
        .select('*')
        .in('id', [...missingIds]);
      (extraProfs || []).forEach((p: Profile) => {
        profileMap.set(p.id, mapDbToUserProfile(p, null, { isDemo: false }));
      });
    }

    return data
      .map((r) => {
        const direction = r.sender_id === userId ? ('sent' as const) : ('received' as const);
        const otherId = direction === 'sent' ? r.recipient_id : r.sender_id;
        const prof = profileMap.get(otherId);
        if (!prof) return null;
        return {
          id: r.id as string,
          profile: prof,
          direction,
          status: r.status === 'rejected' ? ('declined' as const) : (r.status as 'pending' | 'accepted'),
          message: (r.message as string) || '',
          createdAt: r.created_at as string,
        };
      })
      .filter(Boolean) as UserConnectionRequest[];
  } catch {
    return [];
  }
}

export async function enforceRateLimit(
  action: string,
  maxRequests = 30,
  windowSeconds = 60
): Promise<{ allowed: boolean; error: string | null }> {
  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_action: action,
      p_max_requests: maxRequests,
      p_window_seconds: windowSeconds,
    });
    if (error) {
      // Gracefully allow if the rate-limit RPC is not yet deployed on the Supabase instance.
      return { allowed: true, error: null };
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (row && row.allowed === false) {
      const retry = Number(row.retry_after_seconds) || windowSeconds;
      return {
        allowed: false,
        error: `Too many requests. Please wait ${retry} seconds before trying again.`,
      };
    }
    return { allowed: true, error: null };
  } catch {
    return { allowed: true, error: null };
  }
}

export async function sendRequestInDb(
  senderId: string,
  recipientId: string,
  message: string
): Promise<{ id: string | null; error: string | null }> {
  try {
    const rl = await enforceRateLimit('connection_request', 20, 60);
    if (!rl.allowed) return { id: null, error: rl.error };
    const { data, error } = await supabase
      .from('roommate_requests')
      .upsert(
        {
          sender_id: senderId,
          recipient_id: recipientId,
          status: 'pending',
          message,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'sender_id,recipient_id' }
      )
      .select()
      .single();

    if (error) return { id: null, error: error.message };
    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to send request.' };
  }
}

export async function updateRequestStatusInDb(
  requestId: string,
  status: 'accepted' | 'rejected'
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('roommate_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', requestId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update request.' };
  }
}

export async function deleteRequestInDb(requestId: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('roommate_requests').delete().eq('id', requestId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete request.' };
  }
}

export interface PeerDeviceKeyInfo {
  deviceId: string;
  keyVersion: number;
  publicKeyJwk: JsonWebKey;
  fingerprint: string;
}

export async function ensurePublishedDeviceKey(userId: string): Promise<{
  deviceId: string;
  keyVersion: number;
  fingerprint: string;
} | null> {
  try {
    const { identity } = await getOrCreateDeviceIdentity(userId);
    const { error } = await supabase.from('user_device_keys').upsert(
      {
        user_id: userId,
        device_id: identity.deviceId,
        key_version: identity.keyVersion,
        public_key_jwk: identity.publicKeyJwk,
        fingerprint: identity.fingerprint,
        is_active: true,
      },
      { onConflict: 'user_id,device_id,key_version' }
    );
    if (error) return null;
    return {
      deviceId: identity.deviceId,
      keyVersion: identity.keyVersion,
      fingerprint: identity.fingerprint,
    };
  } catch {
    return null;
  }
}

export async function rotateAndPublishDeviceKey(userId: string): Promise<{
  deviceId: string;
  keyVersion: number;
  fingerprint: string;
} | null> {
  try {
    await supabase
      .from('user_device_keys')
      .update({ is_active: false, rotated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_active', true);

    const identity = await rotateDeviceIdentity(userId);
    const { error } = await supabase.from('user_device_keys').insert({
      user_id: userId,
      device_id: identity.deviceId,
      key_version: identity.keyVersion,
      public_key_jwk: identity.publicKeyJwk,
      fingerprint: identity.fingerprint,
      is_active: true,
    });
    if (error) return null;
    return {
      deviceId: identity.deviceId,
      keyVersion: identity.keyVersion,
      fingerprint: identity.fingerprint,
    };
  } catch {
    return null;
  }
}

export async function fetchPeerActiveDeviceKey(peerId: string): Promise<PeerDeviceKeyInfo | null> {
  try {
    const { data, error } = await supabase
      .from('user_device_keys')
      .select('device_id, key_version, public_key_jwk, fingerprint')
      .eq('user_id', peerId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return {
      deviceId: data.device_id as string,
      keyVersion: Number(data.key_version || 1),
      publicKeyJwk: data.public_key_jwk as JsonWebKey,
      fingerprint: data.fingerprint as string,
    };
  } catch {
    return null;
  }
}

async function decodeDbMessageRow(
  m: Record<string, unknown>,
  userId: string,
  otherId: string,
  myIdentity: Awaited<ReturnType<typeof getOrCreateDeviceIdentity>>['identity'] | null,
  peerPublicJwk: JsonWebKey | null
): Promise<ChatMessage> {
  const isMe = m.sender_id === userId;
  const createdAt = (m.created_at as string) || new Date().toISOString();
  const deliveredAt = (m.delivered_at as string) || null;
  const readAt = (m.read_at as string) || null;
  const clientMessageId = (m.client_message_id as string) || undefined;
  const meta = (m.encryption_meta as E2eeEncryptionMeta | null) || null;
  const ciphertext = (m.ciphertext as string | null) || null;

  let text = (m.body as string) || '';
  let isEncrypted = false;
  let decryptionError: string | undefined;
  let encryptedAttachmentMeta: ChatMessage['encryptedAttachmentMeta'];

  if (ciphertext && meta?.iv) {
    isEncrypted = true;
    const keyJwkForPeer = isMe ? peerPublicJwk : meta.senderPublicJwk || peerPublicJwk;
    if (myIdentity && keyJwkForPeer) {
      try {
        const [p1, p2] = userId < otherId ? [userId, otherId] : [otherId, userId];
        const scope = `${p1}:${p2}`;
        const aesKey = await deriveConversationAesKey(myIdentity.privateKey, keyJwkForPeer, scope);
        const aad = `${scope}:${m.sender_id as string}:${clientMessageId || ''}`;
        const plainJson = await decryptE2eePayload(aesKey, ciphertext, meta.iv, aad);
        try {
          const parsed = JSON.parse(plainJson) as {
            text?: string;
            encryptedAttachment?: ChatMessage['encryptedAttachmentMeta'];
          };
          text = parsed.text ?? plainJson;
          if (parsed.encryptedAttachment) {
            encryptedAttachmentMeta = parsed.encryptedAttachment;
          }
        } catch {
          text = plainJson;
        }
      } catch {
        text = 'Encrypted message (unable to decrypt on this device — key rotated or missing)';
        decryptionError = 'key_mismatch';
      }
    } else {
      text = 'Encrypted message (device key required to decrypt)';
      decryptionError = 'missing_key';
    }
  }

  return {
    id: m.id as string,
    clientMessageId,
    sender: isMe ? 'me' : 'them',
    text,
    imageUrl: (m.image_url as string) || undefined,
    attachmentType: (m.attachment_type as ChatMessage['attachmentType']) || undefined,
    attachmentMime: (m.attachment_mime as string) || undefined,
    attachmentSize: typeof m.attachment_size === 'number' ? m.attachment_size : undefined,
    createdAt,
    deliveredAt,
    readAt,
    status: isMe ? (readAt ? 'read' : deliveredAt ? 'delivered' : 'sent') : undefined,
    isEncrypted,
    decryptionError,
    encryptedAttachmentMeta,
    time: new Date(createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export async function fetchChatThreadsFromDb(
  userId: string,
  knownProfiles: UserProfile[],
  pageSize = 40
): Promise<ChatThread[]> {
  try {
    const { data: convs, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`participant_one.eq.${userId},participant_two.eq.${userId}`)
      .order('last_message_at', { ascending: false });

    if (error || !convs || convs.length === 0) return [];

    const visibleConvs = convs.filter((c) => {
      if (c.participant_one === userId && c.deleted_by_p1_at) {
        return new Date(c.last_message_at as string) > new Date(c.deleted_by_p1_at as string);
      }
      if (c.participant_two === userId && c.deleted_by_p2_at) {
        return new Date(c.last_message_at as string) > new Date(c.deleted_by_p2_at as string);
      }
      return true;
    });

    if (visibleConvs.length === 0) return [];

    const profileMap = new Map(knownProfiles.map((p) => [p.id, p]));
    const convIds = visibleConvs.map((c) => c.id as string);
    const otherIds = visibleConvs.map(
      (c) => (c.participant_one === userId ? c.participant_two : c.participant_one) as string
    );

    const [{ data: msgs }, { data: peerKeys }] = await Promise.all([
      supabase
        .from('messages')
        .select('*')
        .in('conversation_id', convIds)
        .is('deleted_at', null)
        .order('created_at', { ascending: true }),
      supabase
        .from('user_device_keys')
        .select('user_id, device_id, key_version, public_key_jwk, fingerprint')
        .in('user_id', otherIds)
        .eq('is_active', true)
        .order('created_at', { ascending: false }),
    ]);

    const missingIds = otherIds.filter((id) => !profileMap.has(id));
    if (missingIds.length > 0) {
      const { data: extraProfs } = await supabase.from('profiles').select('*').in('id', missingIds);
      (extraProfs || []).forEach((p: Profile) =>
        profileMap.set(p.id, mapDbToUserProfile(p, null, { isDemo: false }))
      );
    }

    const peerKeyMap = new Map<string, PeerDeviceKeyInfo>();
    (peerKeys || []).forEach((k) => {
      const uid = k.user_id as string;
      if (!peerKeyMap.has(uid)) {
        peerKeyMap.set(uid, {
          deviceId: k.device_id as string,
          keyVersion: Number(k.key_version || 1),
          publicKeyJwk: k.public_key_jwk as JsonWebKey,
          fingerprint: k.fingerprint as string,
        });
      }
    });

    let myIdentity: Awaited<ReturnType<typeof getOrCreateDeviceIdentity>>['identity'] | null = null;
    try {
      const res = await getOrCreateDeviceIdentity(userId);
      myIdentity = res.identity;
    } catch {
      myIdentity = null;
    }

    const threads = await Promise.all(
      visibleConvs.map(async (c) => {
        const otherId = (c.participant_one === userId ? c.participant_two : c.participant_one) as string;
        const prof = profileMap.get(otherId);
        if (!prof) return null;

        const convMsgsRaw = (msgs || []).filter((m) => m.conversation_id === c.id);
        const hasOlderMessages = convMsgsRaw.length > pageSize;
        const recentRaw = hasOlderMessages ? convMsgsRaw.slice(-pageSize) : convMsgsRaw;
        const peerKey = peerKeyMap.get(otherId) || null;

        const threadMsgs = await Promise.all(
          recentRaw.map((m) =>
            decodeDbMessageRow(
              m as Record<string, unknown>,
              userId,
              otherId,
              myIdentity,
              peerKey?.publicKeyJwk ?? null
            )
          )
        );

        const unreadCount = convMsgsRaw.filter(
          (m) => m.sender_id !== userId && !m.read_at
        ).length;

        return {
          conversationId: c.id as string,
          profile: prof,
          online: false,
          unreadCount,
          hasOlderMessages,
          e2eeEnabled: Boolean(myIdentity && peerKey),
          peerKeyFingerprint: peerKey?.fingerprint ?? null,
          messages: threadMsgs,
        } as ChatThread;
      })
    );

    return threads.filter((t): t is ChatThread => t !== null);
  } catch {
    return [];
  }
}

export async function fetchOlderMessagesFromDb(
  conversationId: string,
  userId: string,
  peerId: string,
  beforeCreatedAt: string,
  limit = 30
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
  try {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .is('deleted_at', null)
      .lt('created_at', beforeCreatedAt)
      .order('created_at', { ascending: false })
      .limit(limit + 1);

    if (error || !data) return { messages: [], hasMore: false };

    const hasMore = data.length > limit;
    const pageRows = (hasMore ? data.slice(0, limit) : data).reverse();
    const [peerKey, identityRes] = await Promise.all([
      fetchPeerActiveDeviceKey(peerId),
      getOrCreateDeviceIdentity(userId).catch(() => null),
    ]);

    const messages = await Promise.all(
      pageRows.map((row) =>
        decodeDbMessageRow(
          row as Record<string, unknown>,
          userId,
          peerId,
          identityRes?.identity ?? null,
          peerKey?.publicKeyJwk ?? null
        )
      )
    );
    return { messages, hasMore };
  } catch {
    return { messages: [], hasMore: false };
  }
}

export async function sendMessageInDb(
  senderId: string,
  recipientId: string,
  body: string,
  options?: {
    clientMessageId?: string;
    imageUrl?: string;
    attachmentType?: 'image' | 'audio' | 'video';
    attachmentMime?: string;
    attachmentSize?: number;
    encryptedAttachmentMeta?: ChatMessage['encryptedAttachmentMeta'];
  }
): Promise<{
  messageId?: string;
  conversationId?: string;
  createdAt?: string;
  wasDuplicate?: boolean;
  isEncrypted?: boolean;
  error: string | null;
}> {
  try {
    const rl = await enforceRateLimit('send_message', 60, 60);
    if (!rl.allowed) return { error: rl.error };

    const clientMessageId = options?.clientMessageId || createClientMessageId();
    const [p1, p2] = senderId < recipientId ? [senderId, recipientId] : [recipientId, senderId];
    const scope = `${p1}:${p2}`;

    let bodyToStore = body;
    let ciphertext: string | null = null;
    let encryptionMeta: E2eeEncryptionMeta | null = null;

    try {
      const [{ identity }, peerKey] = await Promise.all([
        getOrCreateDeviceIdentity(senderId),
        fetchPeerActiveDeviceKey(recipientId),
      ]);

      if (peerKey) {
        const aesKey = await deriveConversationAesKey(
          identity.privateKey,
          peerKey.publicKeyJwk,
          scope
        );
        const aad = `${scope}:${senderId}:${clientMessageId}`;
        const envelope = JSON.stringify({
          text: body,
          ...(options?.encryptedAttachmentMeta
            ? { encryptedAttachment: options.encryptedAttachmentMeta }
            : {}),
        });
        const encrypted = await encryptE2eePayload(aesKey, envelope, aad);
        ciphertext = encrypted.ciphertextB64;
        bodyToStore = '[Encrypted message]';
        encryptionMeta = {
          alg: 'ECDH-P256-HKDF-AES256GCM',
          iv: encrypted.ivB64,
          senderKeyVersion: identity.keyVersion,
          recipientKeyVersion: peerKey.keyVersion,
          senderDeviceId: identity.deviceId,
          senderPublicJwk: identity.publicKeyJwk,
        };
      }
    } catch {
      // Fallback to TLS-only storage when E2EE keys are unavailable on peer
    }

    const { data: rpcData, error: rpcErr } = await supabase.rpc('send_message_idempotent', {
      p_recipient_id: recipientId,
      p_client_message_id: clientMessageId,
      p_body: bodyToStore,
      p_image_url: options?.imageUrl ?? null,
      p_attachment_type: options?.attachmentType ?? null,
      p_attachment_mime: options?.attachmentMime ?? null,
      p_attachment_size: options?.attachmentSize ?? null,
      p_ciphertext: ciphertext,
      p_encryption_meta: encryptionMeta,
    });

    if (!rpcErr && rpcData) {
      const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      return {
        messageId: row?.message_id as string | undefined,
        conversationId: row?.conversation_id as string | undefined,
        createdAt: row?.created_at as string | undefined,
        wasDuplicate: Boolean(row?.was_duplicate),
        isEncrypted: Boolean(ciphertext),
        error: null,
      };
    }

    if (rpcErr && rpcErr.message.toLowerCase().includes('blocked')) {
      return { error: rpcErr.message };
    }

    // Fallback if Phase 5 migration RPC is not yet pushed on Supabase
    const { data: conv, error: convErr } = await supabase
      .from('conversations')
      .upsert(
        { participant_one: p1, participant_two: p2, last_message_at: new Date().toISOString() },
        { onConflict: 'participant_one,participant_two' }
      )
      .select()
      .single();

    if (convErr || !conv) return { error: convErr?.message || 'Unable to open conversation.' };

    const { data: inserted, error: msgErr } = await supabase
      .from('messages')
      .insert({
        conversation_id: conv.id,
        sender_id: senderId,
        body: bodyToStore,
        image_url: options?.imageUrl ?? null,
      })
      .select('id, created_at')
      .single();

    return {
      messageId: inserted?.id as string | undefined,
      conversationId: conv.id as string,
      createdAt: inserted?.created_at as string | undefined,
      isEncrypted: false,
      error: msgErr ? msgErr.message : null,
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to send message.' };
  }
}

export async function markConversationDeliveredInDb(conversationId: string): Promise<void> {
  try {
    await supabase.rpc('mark_messages_delivered', { p_conversation_id: conversationId });
  } catch {
    // Graceful no-op if migration pending
  }
}

export async function markConversationReadInDb(conversationId: string): Promise<void> {
  try {
    await supabase.rpc('mark_messages_read', { p_conversation_id: conversationId });
  } catch {
    // Graceful no-op if migration pending
  }
}

export async function deleteConversationForUserInDb(
  conversationId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.rpc('delete_conversation_for_user', {
      p_conversation_id: conversationId,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete conversation.' };
  }
}

export async function updateLastSeenInDb(userId: string): Promise<void> {
  try {
    await supabase
      .from('profiles')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', userId);
  } catch {
    // Graceful no-op
  }
}

export async function fetchLivingGroupsFromDb(
  userId: string
): Promise<{ groups: LivingGroupItem[]; joinedIds: string[] }> {
  try {
    const { data: groups } = await supabase
      .from('living_groups')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    const groupIds = (groups || []).map((g) => g.id as string);
    const { data: members } = groupIds.length
      ? await supabase.from('living_group_members').select('*').in('group_id', groupIds)
      : { data: [] };

    const joinedIds = (members || [])
      .filter((m) => m.user_id === userId)
      .map((m) => m.group_id as string);

    const mapped: LivingGroupItem[] = (groups || []).map((g) => {
      const groupMembers = (members || []).filter((m) => m.group_id === g.id);
      return {
        id: g.id as string,
        name: g.name as string,
        city: (g.city as string) || '',
        locality: (g.locality as string) || '',
        maxSize: Number(g.max_size || 3),
        budgetMin: Number(g.budget_min || 5000),
        budgetMax: Number(g.budget_max || 25000),
        compatibilityScore: 90,
        description: (g.description as string) || '',
        tags: Array.isArray(g.tags) ? g.tags : [],
        members: groupMembers.map((_, idx) => ({
          name: `Member ${idx + 1}`,
          occupation: 'Verified Member',
          vibeScore: 90,
        })),
      };
    });

    return { groups: mapped, joinedIds };
  } catch {
    return { groups: [], joinedIds: [] };
  }
}

export async function createLivingGroupInDb(
  creatorId: string,
  group: LivingGroupItem
): Promise<{ id: string | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('living_groups')
      .insert({
        creator_id: creatorId,
        name: group.name,
        city: group.city,
        locality: group.locality,
        max_size: group.maxSize,
        budget_min: group.budgetMin,
        budget_max: group.budgetMax,
        description: group.description,
        tags: group.tags,
      })
      .select()
      .single();

    if (error || !data) return { id: null, error: error?.message || 'Unable to create group.' };

    await supabase.from('living_group_members').insert({
      group_id: data.id,
      user_id: creatorId,
      status: 'joined',
    });

    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to create group.' };
  }
}

export async function toggleJoinGroupInDb(
  groupId: string,
  userId: string,
  shouldJoin: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldJoin) {
      const { error } = await supabase
        .from('living_group_members')
        .upsert({ group_id: groupId, user_id: userId, status: 'joined' });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('living_group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', userId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update group membership.' };
  }
}

export async function fetchEventsFromDb(
  userId: string
): Promise<{ events: CommunityEvent[]; rsvpIds: string[] }> {
  try {
    const { data: events } = await supabase
      .from('community_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    const eventIds = (events || []).map((e) => e.id as string);
    const { data: rsvps } = eventIds.length
      ? await supabase.from('event_rsvps').select('*').in('event_id', eventIds)
      : { data: [] };

    const rsvpIds = (rsvps || [])
      .filter((r) => r.user_id === userId)
      .map((r) => r.event_id as string);

    const mapped: CommunityEvent[] = (events || []).map((e) => ({
      id: e.id as string,
      title: e.title as string,
      city: (e.city as string) || '',
      locality: (e.locality as string) || '',
      dateLabel: (e.date_label as string) || 'Upcoming',
      timeLabel: (e.time_label as string) || '6:00 PM',
      price: Number(e.price || 0),
      category: (e.category as CommunityEvent['category']) || 'Mixer',
      attendeesCount: (rsvps || []).filter((r) => r.event_id === e.id).length,
      photoUrl:
        (e.photo_url as string) ||
        'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=900&auto=format&fit=crop&q=80',
      organizerName: 'LivSync Member',
      organizerAvatar: '',
      description: (e.description as string) || '',
      tags: Array.isArray(e.tags) ? e.tags : [],
    }));

    return { events: mapped, rsvpIds };
  } catch {
    return { events: [], rsvpIds: [] };
  }
}

export async function toggleEventRsvpInDb(
  eventId: string,
  userId: string,
  shouldRsvp: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldRsvp) {
      const { error } = await supabase
        .from('event_rsvps')
        .upsert({ event_id: eventId, user_id: userId });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('event_rsvps')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', userId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update RSVP.' };
  }
}

export async function fetchNotificationsFromDb(userId: string): Promise<AppNotification[]> {
  try {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);
    const nowMs = Date.now();
    return (data || [])
      .filter((n) => !n.expires_at || new Date(n.expires_at as string).getTime() > nowMs)
      .map((n) => ({
        id: n.id as string,
        type: (n.type as string) || undefined,
        title: n.title as string,
        body: (n.body as string) || '',
        linkPage: (n.link_page as AppNotification['linkPage']) || 'discover',
        isRead: Boolean(n.is_read),
        createdAt: n.created_at as string,
        expiresAt: (n.expires_at as string) || null,
        deepLinkParams: (n.deep_link_params as Record<string, unknown>) || undefined,
      }));
  } catch {
    return [];
  }
}

export async function markNotificationsReadInDb(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    await supabase.from('notifications').update({ is_read: true }).in('id', ids);
  } catch {
    // ignore
  }
}

// ── Phase 2: Blocks, Reports, Verifications & Room Visits ────────────────────

export async function fetchBlockedIdsFromDb(userId: string): Promise<string[]> {
  try {
    const { data } = await supabase
      .from('user_blocks')
      .select('blocker_id, blocked_id')
      .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
    return (data || []).map((r) =>
      r.blocker_id === userId ? (r.blocked_id as string) : (r.blocker_id as string)
    );
  } catch {
    return [];
  }
}

export async function toggleBlockUserInDb(
  blockerId: string,
  blockedId: string,
  shouldBlock: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldBlock) {
      const { error } = await supabase
        .from('user_blocks')
        .upsert({ blocker_id: blockerId, blocked_id: blockedId });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('user_blocks')
      .delete()
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update block.' };
  }
}

export async function submitReportInDb(
  reporterId: string,
  report: Omit<SafetyReport, 'id' | 'status' | 'createdAt'>
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('reports').insert({
      reporter_id: reporterId,
      target_type: report.targetType,
      target_id: report.targetId,
      reason: report.reason,
      details: report.details,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to submit report.' };
  }
}

export async function submitVerificationInDb(
  userId: string,
  req: Omit<VerificationRequestItem, 'id' | 'status' | 'createdAt'>
): Promise<{ error: string | null }> {
  try {
    const rl = await enforceRateLimit('submit_verification', 5, 300);
    if (!rl.allowed) return { error: rl.error };
    const { error } = await supabase.from('verification_requests').insert({
      user_id: userId,
      entity_type: req.entityType,
      listing_id: req.entityType === 'listing' ? req.targetId : null,
      verification_type: req.verificationType,
      evidence_url: req.evidenceUrl,
      notes: req.notes,
      status: 'pending',
    });
    if (error) return { error: error.message };
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to submit verification.' };
  }
}

export async function fetchVisitsFromDb(userId: string): Promise<VisitRequest[]> {
  try {
    const { data } = await supabase
      .from('visit_requests')
      .select('*')
      .or(`requester_id.eq.${userId},owner_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    return (data || []).map((v) => ({
      id: v.id as string,
      listingId: v.listing_id as string,
      listingTitle: 'Room Listing',
      requesterId: v.requester_id as string,
      requesterName: 'Seeker',
      ownerId: v.owner_id as string,
      ownerName: 'Host',
      visitMode: v.visit_mode as 'in-person' | 'virtual',
      proposedSlot: v.proposed_slot as string,
      note: (v.note as string) || '',
      status: v.status as VisitRequest['status'],
      createdAt: v.created_at as string,
    }));
  } catch {
    return [];
  }
}

export async function createVisitInDb(
  requesterId: string,
  visit: Omit<VisitRequest, 'id' | 'status' | 'createdAt'>
): Promise<{ id: string | null; error: string | null }> {
  try {
    const rl = await enforceRateLimit('create_visit', 15, 60);
    if (!rl.allowed) return { id: null, error: rl.error };
    const { data, error } = await supabase
      .from('visit_requests')
      .insert({
        listing_id: visit.listingId,
        requester_id: requesterId,
        owner_id: visit.ownerId,
        visit_mode: visit.visitMode,
        proposed_slot: visit.proposedSlot,
        note: visit.note,
        status: 'pending',
      })
      .select()
      .single();
    if (error || !data) return { id: null, error: error?.message || 'Unable to schedule visit.' };
    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to schedule visit.' };
  }
}

export async function updateVisitStatusInDb(
  visitId: string,
  status: VisitRequest['status']
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('visit_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', visitId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update visit.' };
  }
}

// ── Phase 3: Swipe-to-Match & Daily Match Suggestions ───────────────────────

export async function fetchMatchSwipesFromDb(userId: string): Promise<{
  interestedIds: string[];
  skippedIds: string[];
  incomingInterestedIds: string[];
}> {
  try {
    const { data } = await supabase
      .from('match_swipes')
      .select('swiper_id, target_id, decision')
      .or(`swiper_id.eq.${userId},and(target_id.eq.${userId},decision.eq.interested)`);

    const interestedIds: string[] = [];
    const skippedIds: string[] = [];
    const incomingInterestedIds: string[] = [];

    (data || []).forEach((row) => {
      if (row.swiper_id === userId) {
        if (row.decision === 'interested') interestedIds.push(row.target_id as string);
        else if (row.decision === 'skip') skippedIds.push(row.target_id as string);
      } else if (row.target_id === userId && row.decision === 'interested') {
        incomingInterestedIds.push(row.swiper_id as string);
      }
    });

    return { interestedIds, skippedIds, incomingInterestedIds };
  } catch {
    return { interestedIds: [], skippedIds: [], incomingInterestedIds: [] };
  }
}

export async function recordMatchSwipeInDb(
  swiperId: string,
  targetId: string,
  decision: SwipeDecision
): Promise<{ isMutual: boolean; error: string | null }> {
  try {
    const { error } = await supabase.from('match_swipes').upsert(
      {
        swiper_id: swiperId,
        target_id: targetId,
        decision,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'swiper_id,target_id' }
    );
    if (error) return { isMutual: false, error: error.message };

    if (decision !== 'interested') {
      return { isMutual: false, error: null };
    }

    const [{ data: reciprocalSwipe }, { data: reciprocalRequest }] = await Promise.all([
      supabase
        .from('match_swipes')
        .select('id')
        .eq('swiper_id', targetId)
        .eq('target_id', swiperId)
        .eq('decision', 'interested')
        .maybeSingle(),
      supabase
        .from('roommate_requests')
        .select('id, status')
        .eq('sender_id', targetId)
        .eq('recipient_id', swiperId)
        .maybeSingle(),
    ]);

    const isMutual = Boolean(reciprocalSwipe || reciprocalRequest);

    if (isMutual) {
      if (reciprocalRequest) {
        await supabase
          .from('roommate_requests')
          .update({ status: 'accepted', updated_at: new Date().toISOString() })
          .eq('id', reciprocalRequest.id);
      } else {
        await supabase.from('roommate_requests').upsert(
          {
            sender_id: swiperId,
            recipient_id: targetId,
            status: 'accepted',
            message: 'Mutual match via Swipe-to-Match!',
          },
          { onConflict: 'sender_id,recipient_id' }
        );
      }
    }

    return { isMutual, error: null };
  } catch (err) {
    return {
      isMutual: false,
      error: err instanceof Error ? err.message : 'Unable to save swipe decision.',
    };
  }
}

export async function clearSkippedSwipesInDb(userId: string): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('match_swipes')
      .delete()
      .eq('swiper_id', userId)
      .eq('decision', 'skip');
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to reset skipped profiles.' };
  }
}

export async function deleteMatchSwipeInDb(
  swiperId: string,
  targetId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('match_swipes')
      .delete()
      .eq('swiper_id', swiperId)
      .eq('target_id', targetId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to undo swipe.' };
  }
}

export async function fetchDailySuggestionStatesFromDb(
  userId: string,
  dateKey: string
): Promise<{ dismissedIds: string[] }> {
  try {
    const { data } = await supabase
      .from('daily_suggestion_state')
      .select('target_id, status')
      .eq('user_id', userId)
      .eq('suggestion_date', dateKey);

    const dismissedIds = (data || [])
      .filter((r) => r.status === 'dismissed')
      .map((r) => r.target_id as string);

    return { dismissedIds };
  } catch {
    return { dismissedIds: [] };
  }
}

export async function upsertDailySuggestionStateInDb(
  userId: string,
  dateKey: string,
  targetId: string,
  status: DailySuggestionStatus
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('daily_suggestion_state').upsert(
      {
        user_id: userId,
        suggestion_date: dateKey,
        target_id: targetId,
        status,
      },
      { onConflict: 'user_id,suggestion_date,target_id' }
    );
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update suggestion state.' };
  }
}

// ── Phase 4: Community Feed, Polls, Events, Reminders & Notification Prefs ──

export async function fetchCommunityPostsFromDb(
  currentUserId: string,
  candidatesLookup: UserProfile[]
): Promise<CommunityPostItem[]> {
  try {
    const [{ data: posts }, { data: likes }, { data: saves }, { data: comments }, { data: polls }] =
      await Promise.all([
        supabase.from('community_posts').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('community_post_likes').select('post_id, user_id').limit(500),
        supabase.from('community_post_saves').select('post_id, user_id').eq('user_id', currentUserId),
        supabase.from('community_comments').select('*').order('created_at', { ascending: true }).limit(500),
        supabase.from('community_polls').select('*'),
      ]);

    const { data: votes } = await supabase.from('community_poll_votes').select('*');
    const profMap = new Map(candidatesLookup.map((p) => [p.id, p]));
    const savedSet = new Set((saves || []).map((s) => s.post_id as string));

    return (posts || []).map((p) => {
      const author = profMap.get(p.author_id as string);
      const postLikes = (likes || []).filter((l) => l.post_id === p.id);
      const postComments = (comments || [])
        .filter((c) => c.post_id === p.id)
        .map((c) => {
          const cAuthor = profMap.get(c.author_id as string);
          return {
            id: c.id as string,
            authorId: c.author_id as string,
            authorName:
              c.author_id === currentUserId
                ? 'You'
                : cAuthor?.displayName || 'LivSync Member',
            authorAvatar: cAuthor?.avatarUrl,
            body: c.body as string,
            createdAt: c.created_at as string,
          };
        });

      const pollRow = (polls || []).find((pl) => pl.post_id === p.id);
      let pollData: CommunityPostItem['poll'];
      if (pollRow && Array.isArray(pollRow.options)) {
        const pollVotes = (votes || []).filter((v) => v.poll_id === pollRow.id);
        const myVote = pollVotes.find((v) => v.user_id === currentUserId);
        pollData = {
          id: pollRow.id as string,
          votedOptionIndex: myVote != null ? Number(myVote.option_index) : null,
          options: (pollRow.options as string[]).map((label, idx) => ({
            label: String(label),
            votes: pollVotes.filter((v) => Number(v.option_index) === idx).length,
          })),
        };
      }

      return {
        id: p.id as string,
        authorId: p.author_id as string,
        authorName:
          p.author_id === currentUserId ? 'You' : author?.displayName || 'LivSync Member',
        authorCity: (p.city as string) || author?.city || 'Ahmedabad',
        authorAvatar: author?.avatarUrl,
        postType: p.post_type as CommunityPostType,
        category: p.category as CommunityPostCategory,
        city: (p.city as string) || 'Ahmedabad',
        title: p.title as string,
        body: (p.body as string) || '',
        photoUrl: (p.photo_url as string) || undefined,
        likesCount: postLikes.length,
        isLiked: postLikes.some((l) => l.user_id === currentUserId),
        isSaved: savedSet.has(p.id as string),
        comments: postComments,
        poll: pollData,
        createdAt: p.created_at as string,
      };
    });
  } catch {
    return [];
  }
}

export async function createCommunityPostInDb(
  authorId: string,
  payload: {
    postType: CommunityPostType;
    category: CommunityPostCategory;
    city: string;
    title: string;
    body: string;
    photoUrl?: string;
    pollOptions?: string[];
  }
): Promise<{ id: string | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('community_posts')
      .insert({
        author_id: authorId,
        post_type: payload.postType,
        category: payload.category,
        city: payload.city,
        title: payload.title,
        body: payload.body,
        photo_url: payload.photoUrl ?? null,
      })
      .select()
      .single();

    if (error || !data) return { id: null, error: error?.message || 'Unable to publish post.' };

    if (payload.postType === 'poll' && payload.pollOptions && payload.pollOptions.length >= 2) {
      await supabase.from('community_polls').insert({
        post_id: data.id,
        options: payload.pollOptions,
      });
    }

    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to publish post.' };
  }
}

export async function togglePostLikeInDb(
  postId: string,
  userId: string,
  shouldLike: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldLike) {
      const { error } = await supabase
        .from('community_post_likes')
        .upsert({ post_id: postId, user_id: userId });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('community_post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update like.' };
  }
}

export async function togglePostSaveInDb(
  postId: string,
  userId: string,
  shouldSave: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldSave) {
      const { error } = await supabase
        .from('community_post_saves')
        .upsert({ post_id: postId, user_id: userId });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('community_post_saves')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update saved post.' };
  }
}

export async function addCommunityCommentInDb(
  postId: string,
  authorId: string,
  body: string
): Promise<{ id: string | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('community_comments')
      .insert({ post_id: postId, author_id: authorId, body })
      .select()
      .single();
    if (error || !data) return { id: null, error: error?.message || 'Unable to add comment.' };
    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to add comment.' };
  }
}

export async function voteCommunityPollInDb(
  pollId: string,
  userId: string,
  optionIndex: number
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('community_poll_votes').insert({
      poll_id: pollId,
      user_id: userId,
      option_index: optionIndex,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to submit vote.' };
  }
}

export async function createCommunityEventInDb(
  organizerId: string,
  event: Omit<CommunityEvent, 'id' | 'attendeesCount' | 'organizerName' | 'organizerAvatar'>
): Promise<{ id: string | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('community_events')
      .insert({
        organizer_id: organizerId,
        title: event.title,
        city: event.city,
        locality: event.locality,
        date_label: event.dateLabel,
        time_label: event.timeLabel,
        price: event.price,
        category: event.category,
        photo_url: event.photoUrl,
        description: event.description,
        tags: event.tags,
      })
      .select()
      .single();
    if (error || !data) return { id: null, error: error?.message || 'Unable to create event.' };
    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to create event.' };
  }
}

export async function fetchEventRemindersFromDb(userId: string): Promise<string[]> {
  try {
    const { data } = await supabase
      .from('event_reminders')
      .select('event_id')
      .eq('user_id', userId);
    return (data || []).map((r) => r.event_id as string);
  } catch {
    return [];
  }
}

export async function toggleEventReminderInDb(
  eventId: string,
  userId: string,
  shouldRemind: boolean
): Promise<{ error: string | null }> {
  try {
    if (shouldRemind) {
      const { error } = await supabase
        .from('event_reminders')
        .upsert({ event_id: eventId, user_id: userId });
      return { error: error ? error.message : null };
    }
    const { error } = await supabase
      .from('event_reminders')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', userId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update reminder.' };
  }
}

export async function fetchNotificationPrefsFromDb(
  userId: string
): Promise<NotificationPreferences | null> {
  try {
    const { data } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!data) return null;
    return {
      matchesAndRequests: Boolean(data.matches_and_requests),
      messages: Boolean(data.messages),
      savedListingUpdates: Boolean(data.saved_listing_updates),
      eventReminders: Boolean(data.event_reminders),
      communityActivity: Boolean(data.community_activity),
      inAppEnabled: data.in_app_enabled !== false,
      emailEnabled: Boolean(data.email_enabled),
      pushEnabled: Boolean(data.push_enabled),
      unsubscribedAll: Boolean(data.unsubscribed_all),
    };
  } catch {
    return null;
  }
}

export async function saveNotificationPrefsInDb(
  userId: string,
  prefs: NotificationPreferences
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('notification_preferences').upsert({
      user_id: userId,
      matches_and_requests: prefs.matchesAndRequests,
      messages: prefs.messages,
      saved_listing_updates: prefs.savedListingUpdates,
      event_reminders: prefs.eventReminders,
      community_activity: prefs.communityActivity,
      in_app_enabled: prefs.inAppEnabled !== false,
      email_enabled: Boolean(prefs.emailEnabled),
      push_enabled: Boolean(prefs.pushEnabled),
      unsubscribed_all: Boolean(prefs.unsubscribedAll),
      updated_at: new Date().toISOString(),
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save preferences.' };
  }
}

// ── Phase 5: Private Households (Living-Together Ecosystem) ──────────────────

export async function fetchHouseholdsFromDb(userId: string): Promise<HouseholdSpace[]> {
  try {
    const { data: hhRows } = await supabase
      .from('households')
      .select('*')
      .order('created_at', { ascending: false });
    if (!hhRows || hhRows.length === 0) return [];

    const hhIds = hhRows.map((h) => h.id as string);
    const [
      { data: memberRows },
      { data: annRows },
      { data: expRows },
      { data: splitRows },
      { data: choreRows },
      { data: groceryRows },
      { data: chkRows },
      { data: agreeRows },
    ] = await Promise.all([
      supabase.from('household_members').select('*').in('household_id', hhIds),
      supabase.from('household_announcements').select('*').in('household_id', hhIds).order('created_at', { ascending: false }),
      supabase.from('household_expenses').select('*').in('household_id', hhIds).order('created_at', { ascending: false }),
      supabase.from('household_expense_splits').select('*').in('household_id', hhIds),
      supabase.from('household_chores').select('*').in('household_id', hhIds).order('due_date', { ascending: true }),
      supabase.from('household_groceries').select('*').in('household_id', hhIds).order('created_at', { ascending: false }),
      supabase.from('household_checklists').select('*').in('household_id', hhIds).order('created_at', { ascending: true }),
      supabase.from('household_agreements').select('*').in('household_id', hhIds),
    ]);

    return hhRows.map((hh) => {
      const hid = hh.id as string;
      const members = (memberRows || [])
        .filter((m) => m.household_id === hid)
        .map((m) => ({
          userId: m.user_id as string,
          displayName:
            m.user_id === userId ? `${(m.display_name as string) || 'You'}` : (m.display_name as string) || 'Member',
          role: m.role as 'owner' | 'member',
          status: m.status as 'active' | 'invited',
        }));

      const nameLookup = new Map(members.map((m) => [m.userId, m.displayName]));

      const expenses = (expRows || [])
        .filter((e) => e.household_id === hid)
        .map((e) => ({
          id: e.id as string,
          paidByUserId: e.paid_by_user_id as string,
          paidByName: nameLookup.get(e.paid_by_user_id as string) || 'Member',
          title: e.title as string,
          category: e.category as ExpenseCategory,
          totalAmount: Number(e.total_amount),
          splitMethod: e.split_method as ExpenseSplitMethod,
          expenseDate: e.expense_date as string,
          notes: (e.notes as string) || '',
          proofUrl: (e.proof_url as string) || undefined,
          createdAt: e.created_at as string,
          splits: (splitRows || [])
            .filter((s) => s.expense_id === e.id)
            .map((s) => ({
              memberUserId: s.member_user_id as string,
              memberName: nameLookup.get(s.member_user_id as string) || 'Member',
              shareAmount: Number(s.share_amount),
              percentage: s.percentage != null ? Number(s.percentage) : undefined,
              isSettled: Boolean(s.is_settled),
            })),
        }));

      const ag = (agreeRows || []).find((a) => a.household_id === hid);

      return {
        id: hid,
        name: hh.name as string,
        city: (hh.city as string) || 'Ahmedabad',
        addressLabel: (hh.address_label as string) || '',
        moveInDate: (hh.move_in_date as string) || undefined,
        createdBy: hh.created_by as string,
        members,
        announcements: (annRows || [])
          .filter((a) => a.household_id === hid)
          .map((a) => ({
            id: a.id as string,
            authorId: a.author_id as string,
            authorName: nameLookup.get(a.author_id as string) || 'Member',
            title: a.title as string,
            body: (a.body as string) || '',
            eventDate: (a.event_date as string) || undefined,
            createdAt: a.created_at as string,
          })),
        expenses,
        chores: (choreRows || [])
          .filter((c) => c.household_id === hid)
          .map((c) => ({
            id: c.id as string,
            title: c.title as string,
            assignedToId: (c.assigned_to_id as string) || '',
            assignedToName: (c.assigned_to_name as string) || 'Unassigned',
            dueDate: c.due_date as string,
            rotation: c.rotation as HouseholdChore['rotation'],
            status: c.status as 'pending' | 'completed',
          })),
        groceries: (groceryRows || [])
          .filter((g) => g.household_id === hid)
          .map((g) => ({
            id: g.id as string,
            name: g.name as string,
            quantity: (g.quantity as string) || '1',
            category: (g.category as string) || 'Essentials',
            assignedToName: (g.assigned_to_name as string) || undefined,
            purchased: Boolean(g.purchased),
          })),
        checklists: (chkRows || [])
          .filter((k) => k.household_id === hid)
          .map((k) => ({
            id: k.id as string,
            checklistType: k.checklist_type as 'move_in' | 'move_out',
            title: k.title as string,
            assignedToName: (k.assigned_to_name as string) || 'All Members',
            notes: (k.notes as string) || '',
            photoUrl: (k.photo_url as string) || undefined,
            completed: Boolean(k.completed),
          })),
        agreement: ag
          ? {
              rentSchedule: (ag.rent_schedule as string) || '',
              billsSplitRule: (ag.bills_split_rule as string) || '',
              choreExpectations: (ag.chore_expectations as string) || '',
              guestPolicy: (ag.guest_policy as string) || '',
              quietHours: (ag.quiet_hours as string) || '',
              sharedSpacesRule: (ag.shared_spaces_rule as string) || '',
              acknowledgedUserIds: Array.isArray(ag.acknowledged_user_ids)
                ? ag.acknowledged_user_ids
                : [],
              updatedAt: (ag.updated_at as string) || new Date().toISOString(),
            }
          : {
              rentSchedule: '',
              billsSplitRule: '',
              choreExpectations: '',
              guestPolicy: '',
              quietHours: '',
              sharedSpacesRule: '',
              acknowledgedUserIds: [],
              updatedAt: new Date().toISOString(),
            },
      };
    });
  } catch {
    return [];
  }
}

export async function createHouseholdInDb(
  userId: string,
  displayName: string,
  payload: { name: string; city: string; addressLabel: string; moveInDate?: string }
): Promise<{ id: string | null; error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('households')
      .insert({
        name: payload.name,
        city: payload.city,
        address_label: payload.addressLabel,
        move_in_date: payload.moveInDate || null,
        created_by: userId,
      })
      .select()
      .single();
    if (error || !data) return { id: null, error: error?.message || 'Unable to create household.' };

    await supabase
      .from('household_members')
      .update({ display_name: displayName })
      .eq('household_id', data.id)
      .eq('user_id', userId);

    return { id: data.id as string, error: null };
  } catch (err) {
    return { id: null, error: err instanceof Error ? err.message : 'Unable to create household.' };
  }
}

export async function addHouseholdMemberInDb(
  householdId: string,
  memberUserId: string,
  displayName: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_members').upsert(
      {
        household_id: householdId,
        user_id: memberUserId,
        display_name: displayName,
        role: 'member',
        status: 'active',
      },
      { onConflict: 'household_id,user_id' }
    );
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to add member.' };
  }
}

export async function createHouseholdAnnouncementInDb(
  householdId: string,
  authorId: string,
  payload: { id?: string; title: string; body: string; eventDate?: string }
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_announcements').insert({
      ...(payload.id ? { id: payload.id } : {}),
      household_id: householdId,
      author_id: authorId,
      title: payload.title,
      body: payload.body,
      event_date: payload.eventDate || null,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to post announcement.' };
  }
}

export async function createHouseholdExpenseInDb(
  householdId: string,
  createdBy: string,
  expense: Omit<HouseholdExpense, 'id' | 'createdAt'>
): Promise<{ error: string | null }> {
  try {
    const { data, error } = await supabase
      .from('household_expenses')
      .insert({
        household_id: householdId,
        created_by: createdBy,
        paid_by_user_id: expense.paidByUserId,
        title: expense.title,
        category: expense.category,
        total_amount: expense.totalAmount,
        split_method: expense.splitMethod,
        expense_date: expense.expenseDate,
        notes: expense.notes,
        proof_url: expense.proofUrl ?? null,
      })
      .select()
      .single();
    if (error || !data) return { error: error?.message || 'Unable to save expense.' };

    const splitPayload = expense.splits.map((s) => ({
      expense_id: data.id,
      household_id: householdId,
      member_user_id: s.memberUserId,
      share_amount: s.shareAmount,
      percentage: s.percentage ?? null,
      is_settled: s.isSettled,
      settled_at: s.isSettled ? new Date().toISOString() : null,
    }));

    const { error: spErr } = await supabase.from('household_expense_splits').insert(splitPayload);
    return { error: spErr ? spErr.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save expense.' };
  }
}

export async function toggleExpenseSplitSettledInDb(
  expenseId: string,
  memberUserId: string,
  isSettled: boolean
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('household_expense_splits')
      .update({
        is_settled: isSettled,
        settled_at: isSettled ? new Date().toISOString() : null,
      })
      .eq('expense_id', expenseId)
      .eq('member_user_id', memberUserId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update settlement.' };
  }
}

export async function upsertHouseholdChoreInDb(
  householdId: string,
  createdBy: string,
  chore: Omit<HouseholdChore, 'id'> & { id?: string }
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_chores').insert({
      ...(chore.id ? { id: chore.id } : {}),
      household_id: householdId,
      created_by: createdBy,
      title: chore.title,
      assigned_to_id: chore.assignedToId || null,
      assigned_to_name: chore.assignedToName,
      due_date: chore.dueDate,
      rotation: chore.rotation,
      status: chore.status,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to add chore.' };
  }
}

export async function toggleHouseholdChoreStatusInDb(
  choreId: string,
  status: 'pending' | 'completed'
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_chores').update({ status }).eq('id', choreId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update chore.' };
  }
}

export async function addHouseholdGroceryInDb(
  householdId: string,
  addedBy: string,
  item: Omit<HouseholdGroceryItem, 'id'> & { id?: string }
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_groceries').insert({
      ...(item.id ? { id: item.id } : {}),
      household_id: householdId,
      added_by: addedBy,
      name: item.name,
      quantity: item.quantity,
      category: item.category,
      assigned_to_name: item.assignedToName ?? null,
      purchased: item.purchased,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to add grocery item.' };
  }
}

export async function toggleHouseholdGroceryInDb(
  groceryId: string,
  purchased: boolean
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('household_groceries')
      .update({ purchased })
      .eq('id', groceryId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update grocery item.' };
  }
}

export async function addHouseholdChecklistItemInDb(
  householdId: string,
  item: Omit<HouseholdChecklistItem, 'id'> & { id?: string }
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_checklists').insert({
      ...(item.id ? { id: item.id } : {}),
      household_id: householdId,
      checklist_type: item.checklistType,
      title: item.title,
      assigned_to_name: item.assignedToName,
      notes: item.notes,
      photo_url: item.photoUrl ?? null,
      completed: item.completed,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to add checklist item.' };
  }
}

export async function toggleHouseholdChecklistItemInDb(
  itemId: string,
  completed: boolean
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('household_checklists')
      .update({ completed })
      .eq('id', itemId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update checklist item.' };
  }
}

export async function deleteHouseholdExpenseInDb(
  expenseId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_expenses').delete().eq('id', expenseId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete expense.' };
  }
}

export async function deleteHouseholdChoreInDb(
  choreId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_chores').delete().eq('id', choreId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete chore.' };
  }
}

export async function deleteHouseholdGroceryInDb(
  groceryId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_groceries').delete().eq('id', groceryId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete grocery item.' };
  }
}

export async function deleteHouseholdChecklistItemInDb(
  itemId: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_checklists').delete().eq('id', itemId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to delete checklist task.' };
  }
}

export async function saveHouseholdAgreementInDb(
  householdId: string,
  agreement: RoommateAgreementData
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('household_agreements').upsert({
      household_id: householdId,
      rent_schedule: agreement.rentSchedule,
      bills_split_rule: agreement.billsSplitRule,
      chore_expectations: agreement.choreExpectations,
      guest_policy: agreement.guestPolicy,
      quiet_hours: agreement.quietHours,
      shared_spaces_rule: agreement.sharedSpacesRule,
      acknowledged_user_ids: agreement.acknowledgedUserIds,
      updated_at: new Date().toISOString(),
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save agreement.' };
  }
}

// ── Phase 6: Roles, Moderation, Audit Logs, Analytics, Feedback, Data & Billing ─

export async function fetchUserRoleFromDb(userId: string): Promise<PlatformRole> {
  try {
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();
    if (data?.role === 'admin' || data?.role === 'moderator') return data.role;
    return 'user';
  } catch {
    return 'user';
  }
}

export async function fetchModerationReportsFromDb(): Promise<SafetyReport[]> {
  try {
    const { data } = await supabase
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    return (data || []).map((r) => ({
      id: r.id as string,
      targetType: r.target_type as SafetyReport['targetType'],
      targetId: r.target_id as string,
      targetName: `${r.target_type} (${String(r.target_id).slice(0, 8)})`,
      reason: r.reason as string,
      details: (r.details as string) || '',
      status: r.status as SafetyReport['status'],
      createdAt: r.created_at as string,
    }));
  } catch {
    return [];
  }
}

export async function resolveReportWithAuditInDb(
  actorId: string,
  actorRole: PlatformRole,
  reportId: string,
  nextStatus: 'reviewing' | 'resolved' | 'open',
  reason: string
): Promise<{ error: string | null }> {
  if (actorRole !== 'admin' && actorRole !== 'moderator') {
    return { error: 'Server role check failed: admin or moderator permission required.' };
  }
  try {
    const { error } = await supabase
      .from('reports')
      .update({
        status: nextStatus,
        resolution_note: reason,
        reviewed_by: actorId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', reportId);
    if (error) return { error: error.message };

    await supabase.from('admin_audit_logs').insert({
      actor_id: actorId,
      actor_role: actorRole,
      action: `report_${nextStatus}`,
      target_type: 'report',
      target_id: reportId,
      reason,
    });
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update report.' };
  }
}

export async function fetchAuditLogsFromDb(): Promise<AdminAuditLogEntry[]> {
  try {
    const { data } = await supabase
      .from('admin_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    return (data || []).map((a) => ({
      id: a.id as string,
      actorId: a.actor_id as string,
      actorRole: a.actor_role as PlatformRole,
      action: a.action as string,
      targetType: a.target_type as string,
      targetId: a.target_id as string,
      reason: (a.reason as string) || '',
      createdAt: a.created_at as string,
    }));
  } catch {
    return [];
  }
}

export async function fetchListingPerformanceFromDb(
  ownerId: string
): Promise<ListingPerformanceMetric[]> {
  try {
    const { data: rpcData, error: rpcErr } = await supabase.rpc('get_my_listing_performance');
    if (!rpcErr && Array.isArray(rpcData)) {
      return rpcData.map((row: Record<string, unknown>) => ({
        listingId: String(row.listing_id),
        views: Number(row.views ?? 0),
        saves: Number(row.saves ?? 0),
        inquiries: Number(row.inquiries ?? 0),
      }));
    }

    const { data } = await supabase
      .from('listing_analytics_events')
      .select('listing_id, event_type')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(1000);
    const map = new Map<string, ListingPerformanceMetric>();
    (data || []).forEach((row) => {
      const lid = row.listing_id as string;
      const entry = map.get(lid) || { listingId: lid, views: 0, saves: 0, inquiries: 0 };
      if (row.event_type === 'view') entry.views += 1;
      else if (row.event_type === 'save') entry.saves += 1;
      else if (row.event_type === 'inquiry') entry.inquiries += 1;
      map.set(lid, entry);
    });
    return Array.from(map.values());
  } catch {
    return [];
  }
}

export async function recordListingAnalyticsEventInDb(
  listingId: string,
  ownerId: string,
  eventType: 'view' | 'save' | 'inquiry'
): Promise<void> {
  try {
    await supabase.from('listing_analytics_events').insert({
      listing_id: listingId,
      owner_id: ownerId,
      event_type: eventType,
    });
  } catch {
    // non-blocking analytics
  }
}

export async function fetchFeedbackFromDb(userId: string): Promise<FeedbackSubmissionItem[]> {
  try {
    const { data } = await supabase
      .from('feedback_submissions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data || []).map((f) => ({
      id: f.id as string,
      category: f.category as FeedbackSubmissionItem['category'],
      description: f.description as string,
      attachmentUrl: (f.attachment_url as string) || undefined,
      status: f.status as FeedbackSubmissionItem['status'],
      teamResponse: (f.team_response as string) || '',
      createdAt: f.created_at as string,
    }));
  } catch {
    return [];
  }
}

export async function submitFeedbackInDb(
  userId: string,
  item: Pick<FeedbackSubmissionItem, 'category' | 'description' | 'attachmentUrl'> & {
    id?: string;
  }
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('feedback_submissions').insert({
      ...(item.id ? { id: item.id } : {}),
      user_id: userId,
      category: item.category,
      description: item.description,
      attachment_url: item.attachmentUrl ?? null,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to submit feedback.' };
  }
}

export async function updateFeedbackStatusInDb(
  feedbackId: string,
  status: FeedbackSubmissionItem['status'],
  teamResponse: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('feedback_submissions')
      .update({
        status,
        team_response: teamResponse,
      })
      .eq('id', feedbackId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update feedback status.' };
  }
}

export async function fetchDataRequestsFromDb(userId: string): Promise<DataRequestItem[]> {
  try {
    const { data } = await supabase
      .from('data_requests')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data || []).map((d) => ({
      id: d.id as string,
      requestType: d.request_type as DataRequestItem['requestType'],
      notes: (d.notes as string) || '',
      status: d.status as DataRequestItem['status'],
      createdAt: d.created_at as string,
    }));
  } catch {
    return [];
  }
}

export async function submitDataRequestInDb(
  userId: string,
  requestType: DataRequestItem['requestType'],
  notes: string
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('data_requests').insert({
      user_id: userId,
      request_type: requestType,
      notes,
      status: 'completed',
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to record data request.' };
  }
}

export async function fetchSubscriptionFromDb(userId: string): Promise<SubscriptionRecord | null> {
  try {
    const { data } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!data) return null;
    return {
      planId: data.plan_id as SubscriptionRecord['planId'],
      status: data.status as SubscriptionRecord['status'],
      billingCycle: data.billing_cycle as SubscriptionRecord['billingCycle'],
      provider: (data.provider as string) || 'none',
      renewsAt: (data.renews_at as string) || undefined,
      cancelAtPeriodEnd: Boolean(data.cancel_at_period_end),
    };
  } catch {
    return null;
  }
}

export async function updateSubscriptionInDb(
  _userId: string,
  sub: SubscriptionRecord
): Promise<{ error: string | null }> {
  try {
    if (sub.status === 'cancelled' || sub.cancelAtPeriodEnd) {
      const { error } = await supabase.rpc('cancel_my_subscription');
      return { error: error ? error.message : null };
    }
    return {
      error:
        'Paid subscription upgrades require verified server-side billing checkout.',
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to update subscription.' };
  }
}

// ── Phase 6: WebRTC Call Signaling & Session Persistence ────────────────────

export async function initiateCallSessionInDb(
  calleeId: string,
  callType: 'audio' | 'video'
): Promise<{
  callId: string | null;
  conversationId: string | null;
  status: 'ringing' | 'busy' | null;
  startedAt: string | null;
  error: string | null;
}> {
  try {
    const rl = await enforceRateLimit('initiate_call', 20, 60);
    if (!rl.allowed) {
      return {
        callId: null,
        conversationId: null,
        status: null,
        startedAt: null,
        error: rl.error,
      };
    }

    const { data, error } = await supabase.rpc('initiate_call_session', {
      p_callee_id: calleeId,
      p_call_type: callType,
    });

    if (error || !data) {
      return {
        callId: null,
        conversationId: null,
        status: null,
        startedAt: null,
        error:
          error?.message ||
          'Calling service is not yet configured on the database. Run supabase db push first.',
      };
    }

    const row = Array.isArray(data) ? data[0] : data;
    return {
      callId: (row?.call_id as string) || null,
      conversationId: (row?.conversation_id as string) || null,
      status: (row?.status as 'ringing' | 'busy') || 'ringing',
      startedAt: (row?.started_at as string) || new Date().toISOString(),
      error: null,
    };
  } catch (err) {
    return {
      callId: null,
      conversationId: null,
      status: null,
      startedAt: null,
      error: err instanceof Error ? err.message : 'Unable to initiate call.',
    };
  }
}

export async function transitionCallSessionInDb(
  callId: string,
  nextStatus:
    | 'accepted'
    | 'connecting'
    | 'connected'
    | 'ended'
    | 'declined'
    | 'busy'
    | 'unanswered'
    | 'failed'
    | 'cancelled',
  endReason?: string
): Promise<{ status: string | null; durationSeconds: number; error: string | null }> {
  try {
    const { data, error } = await supabase.rpc('transition_call_session', {
      p_call_id: callId,
      p_next_status: nextStatus,
      p_end_reason: endReason ?? null,
    });
    if (error) {
      return { status: null, durationSeconds: 0, error: error.message };
    }
    const row = Array.isArray(data) ? data[0] : data;
    return {
      status: (row?.status as string) || nextStatus,
      durationSeconds: Number(row?.duration_seconds || 0),
      error: null,
    };
  } catch (err) {
    return {
      status: null,
      durationSeconds: 0,
      error: err instanceof Error ? err.message : 'Unable to update call state.',
    };
  }
}

export async function sendCallSignalInDb(
  callId: string,
  senderId: string,
  signalType: 'offer' | 'answer' | 'ice-candidate' | 'renegotiate',
  payload: Record<string, unknown>
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('call_signals').insert({
      call_id: callId,
      sender_id: senderId,
      signal_type: signalType,
      payload,
    });
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to send WebRTC signal.' };
  }
}

export async function fetchCallSignalsFromDb(callId: string): Promise<
  Array<{
    id: string;
    senderId: string;
    signalType: 'offer' | 'answer' | 'ice-candidate' | 'renegotiate';
    payload: Record<string, unknown>;
  }>
> {
  try {
    const { data, error } = await supabase
      .from('call_signals')
      .select('id, sender_id, signal_type, payload')
      .eq('call_id', callId)
      .order('created_at', { ascending: true });

    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id as string,
      senderId: row.sender_id as string,
      signalType: row.signal_type as 'offer' | 'answer' | 'ice-candidate' | 'renegotiate',
      payload: row.payload as Record<string, unknown>,
    }));
  } catch {
    return [];
  }
}

export async function sendPresenceHeartbeatInDb(
  deviceId: string,
  status: 'online' | 'away' | 'offline' = 'online'
): Promise<void> {
  try {
    await supabase.rpc('upsert_presence_heartbeat', {
      p_device_id: deviceId,
      p_status: status,
    });
  } catch {
    // Graceful no-op if migration pending
  }
}

export async function fetchVisiblePresenceFromDb(
  userIds: string[]
): Promise<Record<string, { isOnline: boolean; lastSeenAt: string | null }>> {
  if (userIds.length === 0) return {};
  try {
    const { data, error } = await supabase.rpc('fetch_visible_presence', {
      p_user_ids: userIds,
    });
    if (error || !data) return {};
    const map: Record<string, { isOnline: boolean; lastSeenAt: string | null }> = {};
    (data as Array<{ user_id: string; is_online: boolean; last_seen_at: string | null }>).forEach(
      (row) => {
        map[row.user_id] = {
          isOnline: Boolean(row.is_online),
          lastSeenAt: row.last_seen_at ?? null,
        };
      }
    );
    return map;
  } catch {
    return {};
  }
}

export async function savePresencePrivacyInDb(
  userId: string,
  showOnlineStatus: boolean,
  showLastSeen: boolean
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        show_online_status: showOnlineStatus,
        show_last_seen: showLastSeen,
      })
      .eq('id', userId);
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save privacy settings.' };
  }
}

export async function registerPushSubscriptionInDb(
  userId: string,
  deviceId: string,
  platform: 'web' | 'android' | 'ios',
  tokenOrEndpoint: string,
  subscriptionJson?: Record<string, unknown>
): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        device_id: deviceId,
        platform,
        token_or_endpoint: tokenOrEndpoint,
        subscription_json: subscriptionJson ?? null,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,device_id' }
    );
    return { error: error ? error.message : null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save push subscription.' };
  }
}

export async function fetchActiveIncomingCallsFromDb(userId: string): Promise<
  Array<{
    id: string;
    conversationId: string;
    callerId: string;
    calleeId: string;
    callType: 'audio' | 'video';
    status: string;
    startedAt: string;
  }>
> {
  try {
    const cutoff = new Date(Date.now() - 45_000).toISOString();
    const { data, error } = await supabase
      .from('call_sessions')
      .select('id, conversation_id, caller_id, callee_id, call_type, status, started_at')
      .eq('callee_id', userId)
      .eq('status', 'ringing')
      .gte('started_at', cutoff)
      .order('started_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id as string,
      conversationId: row.conversation_id as string,
      callerId: row.caller_id as string,
      calleeId: row.callee_id as string,
      callType: row.call_type as 'audio' | 'video',
      status: row.status as string,
      startedAt: row.started_at as string,
    }));
  } catch {
    return [];
  }
}



