import React, { useEffect } from 'react';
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
          StatusBar.setBackgroundColor({ color: '#FAFAFB' });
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

  const desktopNavItems: { id: Page; label: string; Icon: typeof Home; badge?: number }[] = [
    { id: 'discover', label: 'Discover', Icon: Home },
    { id: 'saved', label: 'Saved', Icon: Heart, badge: savedCount },
    { id: 'connections', label: 'Messages', Icon: MessageCircle, badge: pendingRequestsCount },
    { id: 'groups', label: 'Groups', Icon: Users },
    { id: 'profile', label: 'Profile', Icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#181614] flex flex-col antialiased selection:bg-[#FAA75B] selection:text-white">
      {/* ── DESKTOP & LAPTOP TOP NAVBAR ── */}
      {isAuthenticated && (
        <header className="hidden md:block sticky top-0 z-50 bg-white/95 backdrop-blur-md shadow-[0_6px_28px_rgba(24,22,20,0.04)] border-b border-[#EFECE8]/80">
          <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <Logo
                size="sm"
                onClick={() => onPageChange('discover')}
                textClassName="text-xl"
              />
              <span className="hidden lg:inline-block text-[10px] font-bold tracking-wide px-2.5 py-0.5 rounded-full bg-[#FDF1E4] text-[#DD6F2E]">
                Rooms &amp; Roommates
              </span>
            </div>

            {/* Desktop Navigation Tabs */}
            <nav className="flex items-center gap-1 bg-[#F7F6F4] p-1 rounded-2xl">
              {desktopNavItems.map(({ id, label, Icon, badge }) => {
                const isActive = activePage === id;
                return (
                  <button
                    key={id}
                    onClick={() => onPageChange(id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all relative ${
                      isActive
                        ? 'bg-white text-[#181614] shadow-[0_4px_12px_rgba(24,22,20,0.06)]'
                        : 'text-[#646561] hover:text-[#181614] hover:bg-white/60'
                    }`}
                  >
                    <Icon
                      size={15}
                      strokeWidth={isActive ? 2.2 : 1.7}
                      className={isActive ? 'text-[#FAA75B]' : ''}
                    />
                    <span>{label}</span>
                    {badge !== undefined && badge > 0 && (
                      <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FAA75B] text-[#181614] text-[9px] font-extrabold flex items-center justify-center">
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right Actions: Dark Slate Post + Soft APK */}
            <div className="flex items-center gap-2.5">
              {onOpenCreatePost && (
                <button
                  onClick={onOpenCreatePost}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#363E47] hover:bg-[#282E35] text-white text-xs font-semibold shadow-[0_6px_18px_rgba(54,62,71,0.24)] transition-all active:scale-95"
                >
                  <Plus size={15} strokeWidth={2.4} />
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F6F4] hover:bg-[#FDF1E4] text-[#646561] hover:text-[#DD6F2E] text-xs font-semibold transition-all active:scale-95"
                title="Download Android App"
              >
                <Download size={14} className="text-[#FAA75B]" />
                <span className="hidden lg:inline">APK</span>
              </a>
            </div>
          </div>
        </header>
      )}

      {/* ── MOBILE TOP BRAND HEADER ── */}
      {isAuthenticated && (
        <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-[0_4px_20px_rgba(24,22,20,0.04)] px-4 h-14 flex items-center justify-between">
          <Logo size="xs" onClick={() => onPageChange('discover')} />
          <div className="flex items-center gap-2">
            {onOpenCreatePost && (
              <button
                type="button"
                onClick={onOpenCreatePost}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#363E47] text-white text-[11px] font-bold shadow-[0_4px_12px_rgba(54,62,71,0.22)]"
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#FDF1E4] text-[#DD6F2E] text-[11px] font-semibold"
              title="Download Android App"
            >
              <Download className="w-3.5 h-3.5 text-[#FAA75B]" />
              <span>APK</span>
            </a>
          </div>
        </header>
      )}

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="flex-1 w-full max-w-2xl mx-auto flex flex-col relative pb-24 md:pb-10 px-0 sm:px-4">
        {children}
      </main>

      {/* ── MOBILE BOTTOM NAVBAR (Dribbble Booking App Concept: Protruding Dark + Bar) ── */}
      {isAuthenticated && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white shadow-[0_-8px_32px_rgba(24,22,20,0.07)] rounded-t-3xl">
          <div className="max-w-md mx-auto flex items-center justify-around px-3 h-16 pb-[env(safe-area-inset-bottom,0px)] relative">
            {/* 1. Home / Discover */}
            <button
              onClick={() => onPageChange('discover')}
              aria-label="Discover"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'discover' ? 'text-[#FAA75B]' : 'text-[#646561] hover:text-[#181614]'
              }`}
            >
              <Home
                size={21}
                strokeWidth={activePage === 'discover' ? 2.2 : 1.7}
                fill={activePage === 'discover' ? 'currentColor' : 'none'}
              />
            </button>

            {/* 2. Saved */}
            <button
              onClick={() => onPageChange('saved')}
              aria-label="Saved"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'saved' ? 'text-[#FAA75B]' : 'text-[#646561] hover:text-[#181614]'
              }`}
            >
              <div className="relative">
                <Heart
                  size={21}
                  strokeWidth={activePage === 'saved' ? 2.2 : 1.7}
                  fill={activePage === 'saved' ? 'currentColor' : 'none'}
                />
                {savedCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#FAA75B] text-[#181614] text-[9px] font-extrabold flex items-center justify-center">
                    {savedCount > 9 ? '9+' : savedCount}
                  </span>
                )}
              </div>
            </button>

            {/* 3. Signature Protruding Dark Slate Center '+' Button */}
            <div className="flex-1 flex items-center justify-center">
              <button
                onClick={onOpenCreatePost}
                aria-label="Create post"
                className="-mt-7 w-12 h-12 rounded-[14px] bg-[#363E47] hover:bg-[#282E35] text-white shadow-[0_10px_24px_rgba(54,62,71,0.34)] flex items-center justify-center active:scale-95 transition-all"
              >
                <Plus size={22} strokeWidth={2.2} />
              </button>
            </div>

            {/* 4. Messages / Connections */}
            <button
              onClick={() => onPageChange('connections')}
              aria-label="Messages"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'connections' ? 'text-[#FAA75B]' : 'text-[#646561] hover:text-[#181614]'
              }`}
            >
              <div className="relative">
                <MessageCircle
                  size={21}
                  strokeWidth={activePage === 'connections' ? 2.2 : 1.7}
                  fill={activePage === 'connections' ? 'currentColor' : 'none'}
                />
                {pendingRequestsCount > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#FAA75B] text-[#181614] text-[9px] font-extrabold flex items-center justify-center">
                    {pendingRequestsCount > 9 ? '9+' : pendingRequestsCount}
                  </span>
                )}
              </div>
            </button>

            {/* 5. Profile / Community Hub */}
            <button
              onClick={() => onPageChange('profile')}
              aria-label="Profile"
              className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 transition-all relative ${
                activePage === 'profile' || activePage === 'groups'
                  ? 'text-[#FAA75B]'
                  : 'text-[#646561] hover:text-[#181614]'
              }`}
            >
              <User
                size={21}
                strokeWidth={activePage === 'profile' || activePage === 'groups' ? 2.2 : 1.7}
                fill={activePage === 'profile' || activePage === 'groups' ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};
