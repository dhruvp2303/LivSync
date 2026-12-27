import {
  BookOpen,
  Camera,
  Disc3,
  Gamepad2,
  Palette,
  PawPrint,
  Sprout,
  Sparkles,
} from 'lucide-react';
import type { UserProfile } from '@/types';

export interface PersonalityTheme {
  id: 'music' | 'plants' | 'pets' | 'reader' | 'gamer' | 'photographer' | 'artist' | 'default';
  label: string;
  accentBg: string;
  accentText: string;
  borderTint: string;
  Icon: typeof Sparkles;
}

/**
 * Derives a consistent personality theme strictly from the profile owner's
 * declared interests and pet preference (never the viewer's).
 */
export function getPersonalityTheme(
  owner: Pick<UserProfile, 'interests' | 'pets'>
): PersonalityTheme {
  const interests = owner.interests || [];

  if (interests.includes('Music')) {
    return {
      id: 'music',
      label: 'Music Lover',
      accentBg: 'bg-[#EEF2FF]',
      accentText: 'text-[#4338CA]',
      borderTint: 'border-[#6366F1]/25',
      Icon: Disc3,
    };
  }
  if (interests.includes('Gardening')) {
    return {
      id: 'plants',
      label: 'Plant Lover',
      accentBg: 'bg-[#FFF1F3]',
      accentText: 'text-[#E00B41]',
      borderTint: 'border-[#FF385C]/25',
      Icon: Sprout,
    };
  }
  if (owner.pets) {
    return {
      id: 'pets',
      label: 'Pet Lover',
      accentBg: 'bg-[#F8FAFC]',
      accentText: 'text-[#E00B41]',
      borderTint: 'border-[#FF385C]/35',
      Icon: PawPrint,
    };
  }
  if (interests.includes('Reading')) {
    return {
      id: 'reader',
      label: 'Avid Reader',
      accentBg: 'bg-[#F8FAFC]',
      accentText: 'text-[#FF385C]',
      borderTint: 'border-[#FF385C]/20',
      Icon: BookOpen,
    };
  }
  if (interests.includes('Photography')) {
    return {
      id: 'photographer',
      label: 'Photographer',
      accentBg: 'bg-[#E0F2FE]',
      accentText: 'text-[#0369A1]',
      borderTint: 'border-[#38BDF8]/35',
      Icon: Camera,
    };
  }
  if (interests.includes('Art')) {
    return {
      id: 'artist',
      label: 'Creative & Art',
      accentBg: 'bg-[#FFF1F2]',
      accentText: 'text-[#BE123C]',
      borderTint: 'border-[#FB7185]/30',
      Icon: Palette,
    };
  }
  if (interests.includes('Gaming')) {
    return {
      id: 'gamer',
      label: 'Gamer',
      accentBg: 'bg-[#EEF2FF]',
      accentText: 'text-[#4338CA]',
      borderTint: 'border-[#6366F1]/25',
      Icon: Gamepad2,
    };
  }

  return {
    id: 'default',
    label: 'Balanced Vibe',
    accentBg: 'bg-[#FFF1F3]',
    accentText: 'text-[#E00B41]',
    borderTint: 'border-[#FF385C]/20',
    Icon: Sparkles,
  };
}
