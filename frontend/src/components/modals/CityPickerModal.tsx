import { useState, useMemo, useEffect, type KeyboardEvent } from 'react';
import { Search, LocateFixed, X, Globe2, Clock, Check } from 'lucide-react';
import { useModalA11y } from '@/hooks/useModalA11y';
import { CityLandmarkIcon } from '@/components/modals/CityLandmarkIcon';
import { POPULAR_CITIES } from '@/utils/popularCities';

interface Props {
  isOpen: boolean;
  selectedCity: string;
  availableCities?: string[];
  onSelectCity: (city: string) => void;
  onClose: () => void;
}

const RECENT_CITIES_KEY = 'livsync_recent_cities';

const OTHER_CITIES = [
  'Agra', 'Ajmer', 'Aligarh', 'Amritsar', 'Aurangabad',
  'Bareilly', 'Belagavi', 'Bhopal', 'Bhubaneswar', 'Bikaner',
  'Coimbatore', 'Cuttack', 'Dehradun', 'Dhanbad', 'Durgapur',
  'Ernakulam', 'Faridabad', 'Gandhinagar', 'Ghaziabad', 'Goa',
  'Gorakhpur', 'Gurugram', 'Guwahati', 'Gwalior', 'Hubballi',
  'Indore', 'Jabalpur', 'Jaipur', 'Jalandhar', 'Jammu',
  'Jamshedpur', 'Jodhpur', 'Kanpur', 'Kolhapur', 'Kota',
  'Kozhikode', 'Lucknow', 'Ludhiana', 'Madurai', 'Mangaluru',
  'Meerut', 'Mysuru', 'Nagpur', 'Nashik', 'Navi Mumbai',
  'Noida', 'Patna', 'Prayagraj', 'Raipur', 'Rajkot',
  'Ranchi', 'Salem', 'Surat', 'Thane', 'Thiruvananthapuram',
  'Tiruchirappalli', 'Udaipur', 'Vadodara', 'Varanasi', 'Vijayawada',
  'Visakhapatnam', 'Warangal',
];

function loadRecentCities(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_CITIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((c) => typeof c === 'string').slice(0, 4) : [];
  } catch {
    return [];
  }
}

function saveRecentCity(city: string) {
  if (!city || city === 'all') return;
  try {
    const existing = loadRecentCities().filter(
      (c) => c.toLowerCase() !== city.toLowerCase()
    );
    localStorage.setItem(RECENT_CITIES_KEY, JSON.stringify([city, ...existing].slice(0, 4)));
  } catch {
    // Ignore storage quota errors
  }
}

export function CityPickerModal({
  isOpen,
  selectedCity,
  availableCities = [],
  onSelectCity,
  onClose,
}: Props) {
  const [query, setQuery] = useState('');
  const [showAllCities, setShowAllCities] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState('');
  const [recentCities, setRecentCities] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  useModalA11y(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setRecentCities(loadRecentCities());
      setActiveIndex(-1);
    }
  }, [isOpen]);

  const allOtherCities = useMemo(() => {
    const popularSet = new Set(POPULAR_CITIES.map((c) => c.matchValue.toLowerCase()));
    const merged = Array.from(new Set([...OTHER_CITIES, ...availableCities])).filter(
      (c) => !popularSet.has(c.toLowerCase()) && c.toLowerCase() !== 'delhi-ncr'
    );
    return merged.sort((a, b) => a.localeCompare(b));
  }, [availableCities]);

  const filteredPopular = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return POPULAR_CITIES;
    return POPULAR_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.matchValue.toLowerCase().includes(q)
    );
  }, [query]);

  const filteredOther = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOtherCities;
    return allOtherCities.filter((c) => c.toLowerCase().includes(q));
  }, [allOtherCities, query]);

  const groupedOtherCities = useMemo(() => {
    const groups: Record<string, string[]> = {};
    for (const city of filteredOther) {
      const letter = city[0]?.toUpperCase() || '#';
      if (!groups[letter]) groups[letter] = [];
      groups[letter].push(city);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredOther]);

  const keyboardSelectableCities = useMemo(() => {
    const list: string[] = [];
    for (const p of filteredPopular) list.push(p.matchValue);
    if (showAllCities || query.trim().length > 0) {
      for (const o of filteredOther) list.push(o);
    }
    return list;
  }, [filteredPopular, filteredOther, showAllCities, query]);

  if (!isOpen) return null;

  const commitCitySelection = (cityValue: string) => {
    if (cityValue !== 'all') saveRecentCity(cityValue);
    onSelectCity(cityValue);
    onClose();
  };

  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (keyboardSelectableCities.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % keyboardSelectableCities.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? keyboardSelectableCities.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target =
        activeIndex >= 0
          ? keyboardSelectableCities[activeIndex]
          : keyboardSelectableCities[0];
      if (target) commitCitySelection(target);
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationMsg('Location detection is not supported in this browser.');
      return;
    }
    setLocating(true);
    setLocationMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let nearest = POPULAR_CITIES[0];
        let bestDist = Infinity;
        for (const city of POPULAR_CITIES) {
          const dist = Math.hypot(latitude - city.lat, longitude - city.lng);
          if (dist < bestDist) {
            bestDist = dist;
            nearest = city;
          }
        }
        setLocating(false);
        commitCitySelection(nearest.matchValue);
      },
      () => {
        setLocating(false);
        setLocationMsg('Location permission denied or unavailable. Please choose your city below.');
      },
      { timeout: 6000 }
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select your city"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center bg-[#0F172A]/50 backdrop-blur-xs sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-[980px] h-[100dvh] sm:h-auto sm:max-h-[88vh] bg-white sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col pt-safe pb-safe animate-fade-in">
        {/* Top Search & Detect Location Bar */}
        <div className="p-4 sm:p-6 border-b border-[#E2E8F0] shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#FF385C] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search for your city"
                autoFocus
                aria-label="Search for your city"
                className="w-full pl-11 pr-9 py-3 rounded-full border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white focus:border-[#FF385C] focus:ring-2 focus:ring-[#FFF1F3] outline-none text-sm text-[#222222] placeholder:text-[#6A6A6A] transition"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(-1);
                  }}
                  aria-label="Clear city search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6A6A6A] hover:text-[#222222]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close city picker"
              className="p-2.5 rounded-full text-[#6A6A6A] hover:bg-[#F8FAFC] hover:text-[#222222] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF1F3] hover:bg-[#FFD6DE] text-xs sm:text-sm font-semibold text-[#E00B41] transition disabled:opacity-60"
            >
              <LocateFixed className="w-4 h-4 text-[#FF385C]" />
              <span>{locating ? 'Detecting your city...' : 'Detect my location'}</span>
            </button>

            <button
              type="button"
              onClick={() => commitCitySelection('all')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                selectedCity === 'all'
                  ? 'bg-[#E0F2FE] border-[#38BDF8] text-[#0369A1]'
                  : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#3F3F3F] hover:border-[#FF385C]'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>All Cities (Pan-India)</span>
            </button>
          </div>

          {locationMsg && (
            <p className="mt-2 text-xs text-[#E00B41] bg-[#F8FAFC] border border-[#FF385C]/30 rounded-lg px-3 py-1.5">
              {locationMsg}
            </p>
          )}
        </div>

        {/* Scrollable City Directory */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          {/* Recently Selected Cities */}
          {recentCities.length > 0 && !query.trim() && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6A6A6A] mr-1">
                <Clock className="w-3.5 h-3.5" />
                Recent:
              </span>
              {recentCities.map((city) => {
                const isSelected = selectedCity.toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => commitCitySelection(city)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border transition ${
                      isSelected
                        ? 'bg-[#E0F2FE] border-[#38BDF8] text-[#0369A1]'
                        : 'bg-white border-[#E2E8F0] text-[#3F3F3F] hover:border-[#FF385C]'
                    }`}
                  >
                    <span>{city}</span>
                    {isSelected && <Check className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Popular Cities */}
          <div>
            <h3 className="text-center text-sm font-bold text-[#222222] mb-4">
              Popular Cities
            </h3>

            {filteredPopular.length === 0 ? (
              <p className="text-center text-xs text-[#6A6A6A] py-4">
                No popular cities match &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-2.5 sm:gap-3">
                {filteredPopular.map((city, idx) => {
                  const isSelected =
                    selectedCity.toLowerCase() === city.matchValue.toLowerCase() ||
                    selectedCity.toLowerCase() === city.name.toLowerCase();
                  const isHighlighted = activeIndex === idx;
                  return (
                    <button
                      key={city.name}
                      type="button"
                      aria-label={`Select ${city.name}`}
                      onClick={() => commitCitySelection(city.matchValue)}
                      className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition group ${
                        isSelected
                          ? 'border-[#38BDF8] bg-[#E0F2FE]/70'
                          : isHighlighted
                          ? 'border-[#FF385C] bg-[#FFF1F3]/50'
                          : 'border-transparent hover:border-[#E2E8F0] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <CityLandmarkIcon city={city.name} active={isSelected || isHighlighted} />
                      <span
                        className={`text-[11px] sm:text-xs text-center leading-tight ${
                          isSelected
                            ? 'font-bold text-[#0369A1]'
                            : 'font-medium text-[#3F3F3F] group-hover:text-[#FF385C]'
                        }`}
                      >
                        {city.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Alphabetically Grouped Other Cities */}
          {(showAllCities || query.trim().length > 0) && (
            <div className="pt-5 border-t border-[#E2E8F0]">
              <h4 className="text-center text-xs font-bold uppercase tracking-wider text-[#6A6A6A] mb-4">
                Other Cities
              </h4>
              {groupedOtherCities.length === 0 ? (
                <p className="text-center text-xs text-[#6A6A6A] py-2">
                  No other cities match &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                  {groupedOtherCities.map(([letter, cities]) => (
                    <div key={letter} className="grid grid-cols-12 gap-2 items-start">
                      <span className="col-span-1 text-xs font-extrabold text-[#FF385C] pt-1">
                        {letter}
                      </span>
                      <div className="col-span-11 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-4 gap-y-1.5">
                        {cities.map((city) => {
                          const isSelected =
                            selectedCity.toLowerCase() === city.toLowerCase();
                          const flatIdx =
                            filteredPopular.length + filteredOther.indexOf(city);
                          const isHighlighted = activeIndex === flatIdx;
                          return (
                            <button
                              key={city}
                              type="button"
                              onClick={() => commitCitySelection(city)}
                              className={`text-left text-xs py-1 px-1.5 rounded-md truncate transition ${
                                isSelected
                                  ? 'font-bold text-[#0369A1] bg-[#E0F2FE]'
                                  : isHighlighted
                                  ? 'font-semibold text-[#FF385C] bg-[#FFF1F3]'
                                  : 'text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              {city}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!query.trim() && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllCities((v) => !v)}
                className="text-xs sm:text-sm font-semibold text-[#FF385C] hover:text-[#E00B41] hover:underline"
              >
                {showAllCities ? 'Hide All Cities' : 'View All Cities'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
