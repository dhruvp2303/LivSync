import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import {
  Home,
  Heart,
  MessageCircle,
  User,
  Users,
  Plus,
  MapPin,
  ChevronDown,
  Bell,
  Sparkles,
  Calendar,
  Flame,
  Map as MapIcon,
  Search,
  RotateCcw,
  X,
  Compass,
  HelpCircle,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Avatar } from '@/components/ui/Avatar';
import type { Page } from '@/types/navigation';

export type DiscoverCategoryTab = 'all' | 'room' | 'roommate' | 'events';
export type DiscoverMode = 'list' | 'swipe' | 'map';

interface AppLayoutProps {
  children: React.ReactNode;
  activePage: Page;
  onPageChange: (page: Page) => void;
  onOpenMyHome?: () => void;
  isMyHomeActive?: boolean;
  onOpenCreatePost?: () => void;
  onBackPress?: () => boolean;
  pendingRequestsCount?: number;
  savedCount?: number;
  unreadNotificationCount?: number;
  onOpenNotifications?: () => void;
  isAuthenticated: boolean;
  selectedCity?: string;
  onOpenCityPicker?: () => void;
  discoverTab?: DiscoverCategoryTab;
  discoverViewMode?: DiscoverMode;
  onSelectDiscoverMode?: (tab: DiscoverCategoryTab, viewMode?: DiscoverMode) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  userAvatarUrl?: string;
  userName?: string;
  isDemo?: boolean;
  onResetDemoData?: () => void;
}

function getShortCityCode(city?: string): string {
  if (!city || city === 'all') return 'ALL';
  const map: Record<string, string> = {
    ahmedabad: 'AMD',
    mumbai: 'BOM',
    delhi: 'DEL',
    'delhi-ncr': 'DEL',
    bengaluru: 'BLR',
    bangalore: 'BLR',
    hyderabad: 'HYD',
    chandigarh: 'IXC',
    pune: 'PNQ',
    chennai: 'MAA',
    kolkata: 'CCU',
    kochi: 'COK',
  };
  return map[city.toLowerCase()] || city.slice(0, 3).toUpperCase();
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  activePage,
  onPageChange,
  onOpenMyHome,
  isMyHomeActive = false,
  onOpenCreatePost,
  onBackPress,
  pendingRequestsCount = 0,
  savedCount = 0,
  unreadNotificationCount = 0,
  onOpenNotifications,
  isAuthenticated,
  selectedCity,
  onOpenCityPicker,
  discoverTab = 'all',
  discoverViewMode = 'list',
  onSelectDiscoverMode,
  searchQuery = '',
  onSearchChange,
  userAvatarUrl,
  userName = 'Member',
  isDemo = false,
  onResetDemoData,
}) => {
  const isNative = Capacitor.isNativePlatform();
  const [demoResetDone, setDemoResetDone] = useState(false);

  // Capacitor native platform listeners
  useEffect(() => {
    if (isNative) {
      try {
        SplashScreen.hide();
        StatusBar.setStyle({ style: Style.Light });
        if (Capacitor.getPlatform() === 'android') {
          StatusBar.setBackgroundColor({ color: '#FFFFFF' });
        }
      } catch (e) {
        console.warn('Capacitor error:', e);
      }

      const backHandler = CapApp.addListener('backButton', ({ canGoBack }) => {
        if (onBackPress) {
          const handled = onBackPress();
          if (handled) return;
        }
        if (canGoBack) {
          window.history.back();
        } else {
          CapApp.exitApp();
        }
      });

      return () => {
        backHandler.then((listener) => listener.remove());
      };
    }
  }, [isNative, onBackPress]);

  // Ensure tab switches always start cleanly from the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activePage]);

  const handleHowItWorksClick = () => {
    onSelectDiscoverMode?.('all', 'list');
    onPageChange('discover');
    setTimeout(() => {
      const el = document.getElementById('how-it-works-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  };

  const desktopNavItems = [
    {
      key: 'discover',
      label: 'Discover',
      Icon: Compass,
      active: activePage === 'discover' && discoverTab === 'all',
      onClick: () => {
        onSelectDiscoverMode?.('all', 'list');
        onPageChange('discover');
      },
    },
    {
      key: 'room',
      label: 'Find a Home',
      Icon: Home,
      active: activePage === 'discover' && discoverTab === 'room',
      onClick: () => {
        onSelectDiscoverMode?.('room', 'list');
        onPageChange('discover');
      },
    },
    {
      key: 'roommate',
      label: 'Find Roommates',
      Icon: Users,
      active: activePage === 'discover' && discoverTab === 'roommate',
      onClick: () => {
        onSelectDiscoverMode?.('roommate', 'list');
        onPageChange('discover');
      },
    },
    {
      key: 'community',
      label: 'Community',
      Icon: Sparkles,
      active: activePage === 'groups' && !isMyHomeActive,
      onClick: () => onPageChange('groups'),
    },
    {
      key: 'how-it-works',
      label: 'How It Works',
      Icon: HelpCircle,
      active: false,
      onClick: handleHowItWorksClick,
    },
  ];

  const mobileModeStripItems = [
    {
      key: 'all',
      label: 'All',
      Icon: Sparkles,
      active: activePage === 'discover' && discoverTab === 'all' && discoverViewMode === 'list',
      onClick: () => {
        onSelectDiscoverMode?.('all', 'list');
        onPageChange('discover');
      },
    },
    {
      key: 'room',
      label: 'Homes',
      Icon: Home,
      active: activePage === 'discover' && discoverTab === 'room' && discoverViewMode === 'list',
      onClick: () => {
        onSelectDiscoverMode?.('room', 'list');
        onPageChange('discover');
      },
    },
    {
      key: 'roommate',
      label: 'Roommates',
      Icon: Users,
      active: activePage === 'discover' && discoverTab === 'roommate' && discoverViewMode === 'list',
      onClick: () => {
        onSelectDiscoverMode?.('roommate', 'list');
        onPageChange('discover');
      },
    },
    {
      key: 'events',
      label: 'Events',
      Icon: Calendar,
      active: activePage === 'discover' && discoverTab === 'events',
      onClick: () => {
        onSelectDiscoverMode?.('events');
        onPageChange('discover');
      },
    },
    {
      key: 'swipe',
      label: 'Matches',
      Icon: Flame,
      active: activePage === 'discover' && discoverTab !== 'events' && discoverViewMode === 'swipe',
      onClick: () => {
        onSelectDiscoverMode?.(discoverTab === 'events' ? 'all' : discoverTab, 'swipe');
        onPageChange('discover');
      },
    },
    {
      key: 'map',
      label: 'Map',
      Icon: MapIcon,
      active: activePage === 'discover' && discoverTab !== 'events' && discoverViewMode === 'map',
      onClick: () => {
        onSelectDiscoverMode?.(discoverTab === 'events' ? 'all' : discoverTab, 'map');
        onPageChange('discover');
      },
    },
    {
      key: 'community',
      label: 'Community',
      Icon: Compass,
      active: activePage === 'groups',
      onClick: () => {
        if (onOpenMyHome && isMyHomeActive) onOpenMyHome();
        else onPageChange('groups');
      },
    },
  ];

  const hasCitySelected = Boolean(selectedCity && selectedCity !== 'all');

  return (
    <div className="min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-[#F8FAFC] text-[#222222] flex flex-col antialiased selection:bg-[#FF385C] selection:text-white">
      {/* ── DESKTOP STICKY HEADER ── */}
      {isAuthenticated && (
        <header className="hidden md:block sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] pt-safe">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 h-[72px] flex items-center justify-between gap-4">
            {/* Left: Brand Logo */}
            <div className="flex items-center shrink-0">
              <Logo
                size="sm"
                onClick={() => {
                  onSelectDiscoverMode?.('all', 'list');
                  onPageChange('discover');
                }}
                textClassName="text-lg lg:text-xl"
              />
            </div>

            {/* Center: Clean Primary Navigation */}
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-1 lg:gap-2 overflow-x-auto scrollbar-none"
            >
              {desktopNavItems.map(({ key, label, Icon, active, onClick }) => (
                <button
                  key={key}
                  type="button"
                  onClick={onClick}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#EBF5FF] text-[#008CFF] font-bold'
                      : 'text-[#3F3F3F] hover:bg-[#F8FAFC] hover:text-[#008CFF] font-medium'
                  }`}
                >
                  <Icon size={15} strokeWidth={active ? 2.2 : 1.8} />
                  <span>{label}</span>
                </button>
              ))}
            </nav>

            {/* Right: Location, Saved, Messages, Notifications, List Your Space, Profile */}
            <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
              {onOpenCityPicker && (
                <button
                  type="button"
                  onClick={onOpenCityPicker}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-semibold transition ${
                    hasCitySelected
                      ? 'bg-[#E0F2FE] border-[#38BDF8]/60 text-[#0369A1]'
                      : 'bg-white border-[#E2E8F0] hover:border-[#FF385C] text-[#222222]'
                  }`}
                  title="Select city"
                >
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 ${
                      hasCitySelected ? 'text-[#0284C7]' : 'text-[#FF385C]'
                    }`}
                  />
                  <span className="max-w-[96px] truncate">
                    {!hasCitySelected ? 'All Cities' : selectedCity}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onPageChange('saved')}
                aria-label="Saved"
                title="Saved"
                className={`relative p-2.5 rounded-full transition ${
                  activePage === 'saved'
                    ? 'bg-[#FFF1F2] text-[#FB7185]'
                    : 'text-[#3F3F3F] hover:bg-[#F8FAFC] hover:text-[#222222]'
                }`}
              >
                <Heart
                  size={18}
                  fill={activePage === 'saved' ? 'currentColor' : 'none'}
                />
                {savedCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FB7185] text-white text-[9px] font-bold flex items-center justify-center">
                    {savedCount > 9 ? '9+' : savedCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onPageChange('connections')}
                aria-label="Messages and connections"
                title="Messages"
                className={`relative p-2.5 rounded-full transition ${
                  activePage === 'connections'
                    ? 'bg-[#FFF1F3] text-[#FF385C]'
                    : 'text-[#3F3F3F] hover:bg-[#F8FAFC] hover:text-[#222222]'
                }`}
              >
                <MessageCircle size={18} />
                {pendingRequestsCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF385C] text-white text-[9px] font-bold flex items-center justify-center">
                    {pendingRequestsCount > 9 ? '9+' : pendingRequestsCount}
                  </span>
                )}
              </button>

              {onOpenNotifications && (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  aria-label="Notifications"
                  title="Notifications"
                  className="relative p-2.5 rounded-full text-[#3F3F3F] hover:bg-[#F8FAFC] hover:text-[#222222] transition"
                >
                  <Bell size={18} />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FB7185] ring-2 ring-white" />
                  )}
                </button>
              )}

              {onOpenCreatePost && (
                <button
                  type="button"
                  onClick={onOpenCreatePost}
                  className="hidden lg:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_4px_12px_rgba(255,56,92,0.22)] transition active:scale-95"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>List Your Space</span>
                </button>
              )}

              {isDemo && onResetDemoData && (
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setDemoResetDone(true);
                    setTimeout(() => setDemoResetDone(false), 2000);
                  }}
                  title="Reset Demo Data"
                  className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#E2E8F0] hover:border-[#FF385C] bg-white text-[11px] font-semibold text-[#3F3F3F] transition"
                >
                  <RotateCcw className="w-3 h-3 text-[#FF385C]" />
                  <span>{demoResetDone ? 'Reset ✓' : 'Demo'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onPageChange('profile')}
                aria-label="Open Profile"
                className={`flex items-center gap-1.5 p-1 pr-2 rounded-full border transition ${
                  activePage === 'profile'
                    ? 'border-[#FF385C] bg-[#FFF1F3]/60'
                    : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-white'
                }`}
              >
                <Avatar src={userAvatarUrl || undefined} name={userName} size="sm" className="rounded-full" />
                <ChevronDown className="w-3.5 h-3.5 text-[#6A6A6A]" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* ── MOBILE & CAPACITOR APP HEADER (< 768px) ── */}
      {isAuthenticated && (
        <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] pt-safe">
          <div className="px-3.5 py-2.5 flex items-center gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] focus-within:border-[#FF385C] focus-within:bg-white transition-colors">
              <Search className="w-4 h-4 text-[#FF385C] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => {
                  if (activePage !== 'discover') onPageChange('discover');
                }}
                onChange={(e) => {
                  onSearchChange?.(e.target.value);
                  if (activePage !== 'discover') onPageChange('discover');
                }}
                placeholder="Search city, locality or vibe..."
                aria-label="Search city, locality or vibe"
                className="w-full min-w-0 bg-transparent text-xs font-medium text-[#222222] placeholder:text-[#6A6A6A] outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange?.('')}
                  aria-label="Clear search"
                  className="text-[#6A6A6A] hover:text-[#222222] shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {onOpenCityPicker && (
              <button
                type="button"
                onClick={onOpenCityPicker}
                aria-label="Select city"
                className={`inline-flex items-center gap-1 px-3 py-2.5 rounded-full border text-[11px] font-bold shrink-0 transition ${
                  hasCitySelected
                    ? 'bg-[#E0F2FE] border-[#38BDF8]/60 text-[#0369A1]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#222222]'
                }`}
              >
                <span>{getShortCityCode(selectedCity)}</span>
                <ChevronDown className="w-3 h-3 opacity-75" />
              </button>
            )}

            {onOpenNotifications && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Notifications"
                className="relative w-10 h-10 rounded-full border border-[#E2E8F0] bg-white flex items-center justify-center text-[#3F3F3F] shrink-0"
              >
                <Bell className="w-4 h-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FB7185] ring-2 ring-white" />
                )}
              </button>
            )}
          </div>

          {/* Horizontal Swipeable Mode Strip */}
          <div className="px-3 flex items-center gap-4 overflow-x-auto scrollbar-none border-t border-[#F1F5F9]">
            {mobileModeStripItems.map(({ key, label, Icon, active, onClick }) => (
              <button
                key={key}
                type="button"
                onClick={onClick}
                className={`flex flex-col items-center gap-1 py-2 border-b-2 shrink-0 transition ${
                  active
                    ? 'border-[#FF385C] text-[#FF385C]'
                    : 'border-transparent text-[#6A6A6A]'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={active ? 2.2 : 1.7} />
                <span className={`text-[10px] whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            ))}
          </div>
        </header>
      )}

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col relative pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-10 pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]">
        {children}
      </main>

      {/* ── MOBILE FIXED BOTTOM NAVIGATION BAR (< 768px) ── */}
      {isAuthenticated && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] pb-safe pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)]"
        >
          <div className="max-w-md mx-auto flex items-center justify-around px-1 h-16">
            {[
              {
                id: 'explore',
                label: 'Explore',
                Icon: Search,
                active: activePage === 'discover' && discoverViewMode !== 'swipe',
                badge: 0,
                onClick: () => {
                  onSelectDiscoverMode?.('all', 'list');
                  onPageChange('discover');
                },
              },
              {
                id: 'saved',
                label: 'Saved',
                Icon: Heart,
                active: activePage === 'saved',
                badge: savedCount,
                onClick: () => onPageChange('saved'),
              },
              {
                id: 'matches',
                label: 'Matches',
                Icon: Flame,
                active: activePage === 'discover' && discoverViewMode === 'swipe',
                badge: 0,
                onClick: () => {
                  onSelectDiscoverMode?.('all', 'swipe');
                  onPageChange('discover');
                },
              },
              {
                id: 'messages',
                label: 'Messages',
                Icon: MessageCircle,
                active: activePage === 'connections',
                badge: pendingRequestsCount,
                onClick: () => onPageChange('connections'),
              },
              {
                id: 'profile',
                label: 'Profile',
                Icon: User,
                active: activePage === 'profile',
                badge: 0,
                onClick: () => onPageChange('profile'),
              },
            ].map(({ id, label, Icon, active, badge, onClick }) => (
              <button
                key={id}
                type="button"
                onClick={onClick}
                aria-label={label}
                className={`flex-1 flex flex-col items-center justify-center min-h-[44px] py-1.5 gap-1 transition-colors relative ${
                  active ? 'text-[#FF385C]' : 'text-[#6A6A6A] hover:text-[#222222]'
                }`}
              >
                <div className="relative">
                  <Icon size={20} strokeWidth={active ? 2.3 : 1.7} />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#FB7185] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
};
