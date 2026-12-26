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
  Smartphone,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { usePwaInstall } from '@/hooks/usePwaInstall';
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
  const { canInstall, promptInstall } = usePwaInstall();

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
    <div className="min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-[#FAFAFB] text-[#181614] flex flex-col antialiased selection:bg-[#FAA75B] selection:text-white">
      {/* ── DESKTOP, LAPTOP & TABLET TOP NAVBAR ── */}
      {isAuthenticated && (
        <header className="hidden md:block sticky top-0 z-50 bg-white/95 backdrop-blur-md shadow-[0_6px_28px_rgba(24,22,20,0.04)] border-b border-[#EFECE8]/80 pt-[env(safe-area-inset-top,0px)]">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-2 lg:gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2 shrink-0">
              <Logo
                size="sm"
                onClick={() => onPageChange('discover')}
                textClassName="text-lg lg:text-xl"
              />
              <span className="hidden xl:inline-block text-[10px] font-bold tracking-wide px-2.5 py-0.5 rounded-full bg-[#FDF1E4] text-[#DD6F2E] whitespace-nowrap">
                Rooms &amp; Roommates
              </span>
            </div>

            {/* Desktop & Tablet Navigation Tabs */}
            <nav className="flex items-center gap-0.5 lg:gap-1 bg-[#F7F6F4] p-1 rounded-2xl shrink-0">
              {desktopNavItems.map(({ id, label, Icon, badge }) => {
                const isActive = activePage === id;
                return (
                  <button
                    key={id}
                    onClick={() => onPageChange(id)}
                    className={`flex items-center gap-1.5 lg:gap-2 px-2.5 lg:px-3.5 py-2 rounded-xl text-xs font-semibold transition-all relative whitespace-nowrap ${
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

            {/* Right Actions: Install PWA + Dark Slate Post + Soft APK */}
            <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
              {canInstall && !isNative && (
                <button
                  type="button"
                  onClick={() => void promptInstall()}
                  className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 text-[#9A471A] text-xs font-bold transition-all active:scale-95 whitespace-nowrap"
                  title="Install LivSync as a desktop or mobile app"
                >
                  <Smartphone size={14} className="text-[#DD6F2E] shrink-0" />
                  <span className="hidden lg:inline">Install App</span>
                </button>
              )}
              {onOpenCreatePost && (
                <button
                  onClick={onOpenCreatePost}
                  className="inline-flex items-center gap-1.5 px-3 lg:px-4 py-2 rounded-xl bg-[#363E47] hover:bg-[#282E35] text-white text-xs font-semibold shadow-[0_6px_18px_rgba(54,62,71,0.24)] transition-all active:scale-95 whitespace-nowrap"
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
                className="inline-flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl bg-[#F7F6F4] hover:bg-[#FDF1E4] text-[#646561] hover:text-[#DD6F2E] text-xs font-semibold transition-all active:scale-95 whitespace-nowrap"
                title="Download Android App"
              >
                <Download size={14} className="text-[#FAA75B] shrink-0" />
                <span className="hidden lg:inline">APK</span>
              </a>
            </div>
          </div>
        </header>
      )}

      {/* ── MOBILE TOP BRAND HEADER ── */}
      {isAuthenticated && (
        <header className="md:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-[0_4px_20px_rgba(24,22,20,0.04)] pt-[env(safe-area-inset-top,0px)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] h-[calc(3.5rem+env(safe-area-inset-top,0px))] flex items-center justify-between gap-2">
          <Logo size="xs" onClick={() => onPageChange('discover')} />
          <div className="flex items-center gap-2">
            {canInstall && !isNative && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#FDF1E4] text-[#9A471A] text-[11px] font-bold"
                title="Install LivSync App"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#DD6F2E]" />
                <span>Install</span>
              </button>
            )}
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

      {/* ── MAIN CONTENT CONTAINER (Full-width web on desktop/ultrawide, app width on mobile) ── */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col relative pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-10 pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] sm:px-4 lg:px-6">
        {children}
      </main>

      {/* ── MOBILE BOTTOM NAVBAR (5 labeled tabs matching Desktop nav) ── */}
      {isAuthenticated && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/98 backdrop-blur-md shadow-[0_-8px_32px_rgba(24,22,20,0.07)] rounded-t-3xl border-t border-[#F1EFEA] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)]">
          <div className="max-w-md mx-auto flex items-center justify-around px-1.5 h-16">
            {[
              { id: 'discover' as Page, label: 'Discover', Icon: Home, badge: 0 },
              { id: 'saved' as Page, label: 'Saved', Icon: Heart, badge: savedCount },
              { id: 'connections' as Page, label: 'Chats', Icon: MessageCircle, badge: pendingRequestsCount },
              { id: 'groups' as Page, label: 'Groups', Icon: Users, badge: 0 },
              { id: 'profile' as Page, label: 'Profile', Icon: User, badge: 0 },
            ].map(({ id, label, Icon, badge }) => {
              const isActive = activePage === id;
              return (
                <button
                  key={id}
                  onClick={() => onPageChange(id)}
                  aria-label={label}
                  className={`flex-1 flex flex-col items-center justify-center py-1.5 gap-0.5 transition-all relative ${
                    isActive ? 'text-[#DD6F2E]' : 'text-[#646561] hover:text-[#181614]'
                  }`}
                >
                  <div className="relative">
                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.3 : 1.7}
                      className={isActive ? 'text-[#FAA75B]' : ''}
                      fill={isActive && id !== 'groups' ? 'currentColor' : 'none'}
                    />
                    {badge > 0 && (
                      <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#FAA75B] text-[#181614] text-[9px] font-extrabold flex items-center justify-center">
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] leading-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
