import React, { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import {
  Search,
  Heart,
  PlusCircle,
  MessageCircle,
  User,
  Users,
  Download,
  Plus,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import type { Page } from '@/types/navigation';

interface AppLayoutProps {
  children: React.ReactNode;
  activePage: Page;
  onPageChange: (page: Page) => void;
  onOpenCreatePost?: () => void;
  onBackPress?: () => boolean;
  pendingRequestsCount?: number;
  savedCount?: number;
  isAuthenticated: boolean;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  activePage,
  onPageChange,
  onOpenCreatePost,
  onBackPress,
  pendingRequestsCount = 0,
  savedCount = 0,
  isAuthenticated,
}) => {
  const isNative = Capacitor.isNativePlatform();

  // Capacitor native platform listeners
  useEffect(() => {
    if (isNative) {
      try {
        SplashScreen.hide();
        StatusBar.setStyle({ style: Style.Light });
        if (Capacitor.getPlatform() === 'android') {
          StatusBar.setBackgroundColor({ color: '#F4F7FA' });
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

  const desktopNavItems: { id: Page; label: string; Icon: typeof Search; badge?: number }[] = [
    { id: 'discover', label: 'Discover', Icon: Search },
    { id: 'saved', label: 'Saved', Icon: Heart, badge: savedCount },
    { id: 'connections', label: 'Messages', Icon: MessageCircle, badge: pendingRequestsCount },
    { id: 'groups', label: 'Groups', Icon: Users },
    { id: 'profile', label: 'Profile', Icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-slate-900 flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      {/* ── DESKTOP & LAPTOP TOP NAVBAR ── */}
      {isAuthenticated && (
        <header className="hidden md:block sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <Logo
                size="sm"
                onClick={() => onPageChange('discover')}
                textClassName="text-xl"
              />
              <span className="hidden lg:inline-block text-[10px] font-semibold tracking-wide px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                Rooms &amp; Roommates
              </span>
            </div>

            {/* Desktop Navigation Tabs */}
            <nav className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/70">
              {desktopNavItems.map(({ id, label, Icon, badge }) => {
                const isActive = activePage === id;
                return (
                  <button
                    key={id}
                    onClick={() => onPageChange(id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all relative ${
                      isActive
                        ? 'bg-white text-blue-600 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                  >
                    <Icon size={15} strokeWidth={isActive ? 2.3 : 1.9} />
                    <span>{label}</span>
                    {badge !== undefined && badge > 0 && (
                      <span className="min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right Actions: Post + APK */}
            <div className="flex items-center gap-2.5">
              {onOpenCreatePost && (
                <button
                  onClick={onOpenCreatePost}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all active:scale-95"
                >
                  <Plus size={15} strokeWidth={2.4} />
                  <span>Post</span>
                </button>
              )}
              <a
                href="/livsync.apk"
                download="LivSync.apk"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all active:scale-95 border border-slate-200/80"
                title="Download compiled Android APK"
              >
                <Download size={14} />
                <span className="hidden lg:inline">APK</span>
              </a>
            </div>
          </div>
        </header>
      )}

      {/* ── MOBILE TOP BRAND HEADER ── */}
      {isAuthenticated && (
        <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)] px-4 h-14 flex items-center justify-between">
          <Logo size="xs" onClick={() => onPageChange('discover')} />
          <div className="flex items-center gap-2">
            {onOpenCreatePost && (
              <button
                type="button"
                onClick={onOpenCreatePost}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D7AFC] text-white text-[11px] font-bold shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            )}
            <a
              href="/download"
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/download');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold"
              title="Download Android App"
            >
              <Download className="w-3.5 h-3.5 text-[#1D7AFC]" />
              <span>APK</span>
            </a>
          </div>
        </header>
      )}

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="flex-1 w-full max-w-2xl mx-auto flex flex-col relative pb-24 md:pb-10 px-0 sm:px-4">
        {children}
      </main>

      {/* ── MOBILE BOTTOM NAVBAR (Reference Image 3 Style) ── */}
      {isAuthenticated && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_24px_rgba(15,23,42,0.06)]">
          <div className="max-w-md mx-auto flex items-center justify-around px-2 h-16 pb-[env(safe-area-inset-bottom,0px)]">
            {/* 1. Search / Discover */}
            <button
              onClick={() => onPageChange('discover')}
              aria-label="Discover"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'discover' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <Search size={21} strokeWidth={activePage === 'discover' ? 2.4 : 1.9} />
              {activePage === 'discover' && (
                <span className="w-1 h-1 rounded-full bg-blue-600 mt-0.5" />
              )}
            </button>

            {/* 2. Saved / Favorites */}
            <button
              onClick={() => onPageChange('saved')}
              aria-label="Saved"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'saved' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <div className="relative">
                <Heart
                  size={21}
                  strokeWidth={activePage === 'saved' ? 2.4 : 1.9}
                  fill={activePage === 'saved' ? 'currentColor' : 'none'}
                />
                {savedCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                    {savedCount > 9 ? '9+' : savedCount}
                  </span>
                )}
              </div>
              {activePage === 'saved' && (
                <span className="w-1 h-1 rounded-full bg-blue-600 mt-0.5" />
              )}
            </button>

            {/* 3. Center Create Post Trigger */}
            <button
              onClick={onOpenCreatePost}
              aria-label="Create post"
              className="flex-1 flex items-center justify-center py-2 text-slate-500 hover:text-blue-600 active:scale-90 transition-all"
            >
              <PlusCircle size={25} strokeWidth={1.9} />
            </button>

            {/* 4. Messages / Connections */}
            <button
              onClick={() => onPageChange('connections')}
              aria-label="Messages"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'connections' ? 'text-blue-600' : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <div className="relative">
                <MessageCircle
                  size={21}
                  strokeWidth={activePage === 'connections' ? 2.4 : 1.9}
                />
                {pendingRequestsCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {pendingRequestsCount > 9 ? '9+' : pendingRequestsCount}
                  </span>
                )}
              </div>
              {activePage === 'connections' && (
                <span className="w-1 h-1 rounded-full bg-blue-600 mt-0.5" />
              )}
            </button>

            {/* 5. Profile / Settings */}
            <button
              onClick={() => onPageChange('profile')}
              aria-label="Profile"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'profile' || activePage === 'groups'
                  ? 'text-blue-600'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              <User
                size={21}
                strokeWidth={activePage === 'profile' || activePage === 'groups' ? 2.4 : 1.9}
              />
              {(activePage === 'profile' || activePage === 'groups') && (
                <span className="w-1 h-1 rounded-full bg-blue-600 mt-0.5" />
              )}
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};
