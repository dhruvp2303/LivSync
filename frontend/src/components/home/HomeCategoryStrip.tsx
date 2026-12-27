import {
  Armchair,
  BedDouble,
  Briefcase,
  Flame,
  GraduationCap,
  HeartHandshake,
  PawPrint,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';

export type HomeCategoryId =
  | 'all'
  | 'popular-homes'
  | 'private-rooms'
  | 'shared-rooms'
  | 'student-living'
  | 'working-professionals'
  | 'pet-friendly'
  | 'furnished'
  | 'budget-friendly'
  | 'premium-living'
  | 'community-living';

const CATEGORIES: {
  id: HomeCategoryId;
  label: string;
  Icon: typeof Flame;
}[] = [
  { id: 'popular-homes', label: 'Popular Homes', Icon: Flame },
  { id: 'private-rooms', label: 'Private Rooms', Icon: BedDouble },
  { id: 'shared-rooms', label: 'Shared Rooms', Icon: Users },
  { id: 'student-living', label: 'Student Living', Icon: GraduationCap },
  { id: 'working-professionals', label: 'Working Pros', Icon: Briefcase },
  { id: 'pet-friendly', label: 'Pet Friendly', Icon: PawPrint },
  { id: 'furnished', label: 'Furnished Spaces', Icon: Armchair },
  { id: 'budget-friendly', label: 'Budget Friendly', Icon: Wallet },
  { id: 'premium-living', label: 'Premium Living', Icon: Sparkles },
  { id: 'community-living', label: 'Community Living', Icon: HeartHandshake },
];

interface HomeCategoryStripProps {
  activeCategory: HomeCategoryId;
  onSelectCategory: (category: HomeCategoryId) => void;
}

export function HomeCategoryStrip({
  activeCategory,
  onSelectCategory,
}: HomeCategoryStripProps) {
  return (
    <div
      aria-label="Accommodation and lifestyle categories"
      className="bg-white border-b border-[#E2E8F0] sticky top-[72px] md:top-[72px] z-30"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center gap-2 sm:gap-4 overflow-x-auto scrollbar-none py-2.5">
        {CATEGORIES.map(({ id, label, Icon }) => {
          const active = activeCategory === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectCategory(active ? 'all' : id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                active
                  ? 'bg-[#FF385C] border-[#FF385C] text-white shadow-xs'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#3F3F3F] hover:border-[#FF385C] hover:text-[#FF385C]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
