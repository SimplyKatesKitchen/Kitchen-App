import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Calendar,
  ChefHat,
  Home,
  Instagram,
  Megaphone,
  Menu as MenuIcon,
  Shield,
  ShoppingBag,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { useCart } from '../context/CartContext';
import { AUTHENTIC_MEDIA, FUTURE_ROADMAP_MODULES } from '../lib/constants';
import { resolveServiceArea } from '../lib/delivery';
import {
  buildUserNotifications,
  loadReadUserNotifIds,
  subscribeUserNotifChanges,
} from '../lib/notificationsFeed';
import type { RoutePath } from '../types';
import {
  AppHardRefreshButton,
  AppUpdateCheckerButton,
  OfflineIndicator,
  PWAInstallButton,
  PWAInstallPromptBanner,
  ShareAppLinkControl,
} from './PWAControls';
import { SmartImage } from './SmartImage';
import { UserAvatar } from './UserAvatar';

const prefetchedRoutes = new Set<RoutePath>();
function prefetchRoute(route: RoutePath): void {
  if (prefetchedRoutes.has(route)) return;
  prefetchedRoutes.add(route);
  switch (route) {
    case 'menu':
      void import('../pages/WeeklyMenuPage');
      break;
    case 'meal-prep':
      void import('../pages/MealPrepPage');
      break;
    case 'events':
      void import('../pages/EventsPage');
      break;
    case 'affiliates':
      void import('../pages/AffiliatesPage');
      break;
    case 'catering':
      void import('../pages/CateringPage');
      break;
    case 'gallery':
      void import('../pages/GalleryPage');
      break;
    case 'gift-cards':
      void import('../pages/GiftCardsPage');
      break;
    case 'notifications':
      void import('../pages/NotificationsPage');
      break;
    case 'about':
      void import('../pages/AboutPage');
      break;
    case 'account':
      void import('../pages/AccountPage');
      break;
    case 'admin':
      void import('../pages/AdminDashboardPage');
      break;
    default:
      break;
  }
}

interface LayoutProps {
  currentRoute: RoutePath;
  navigate: (route: RoutePath) => void;
  children: React.ReactNode;
}

const PRIMARY_NAV: Array<{ label: string; route: RoutePath }> = [
  { label: 'Home', route: 'home' },
  { label: 'Menu', route: 'menu' },
  { label: 'Meal Prep', route: 'meal-prep' },
  { label: 'Events', route: 'events' },
  { label: 'Partners', route: 'affiliates' },
  { label: 'Catering', route: 'catering' },
  { label: 'Gallery', route: 'gallery' },
  { label: 'Gift Cards', route: 'gift-cards' },
  { label: 'About', route: 'about' },
];

const MOBILE_TABS: Array<{
  label: string;
  route: RoutePath;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { label: 'Home', route: 'home', icon: Home },
  { label: 'Menu', route: 'menu', icon: UtensilsCrossed },
  { label: 'Events', route: 'events', icon: Calendar },
  { label: 'Catering', route: 'catering', icon: ChefHat },
  { label: 'Account', route: 'account', icon: User },
];

export const Layout: React.FC<LayoutProps> = ({
  currentRoute,
  navigate,
  children,
}) => {
  const { user, profile, resolvedPhotoUrl, isAdmin } = useAuth();
  const {
    siteConfig,
    announcements,
    myOrders,
    myInquiries,
    myGiftCards,
    mySubscriptions,
    myEventRsvps,
    events,
  } = useAppData();
  const { itemCount, openCart } = useCart();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [igBannerDismissed, setIgBannerDismissed] = useState(false);
  const [dismissedAnnId, setDismissedAnnId] = useState<string | null>(null);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(() =>
    loadReadUserNotifIds(user?.uid)
  );

  useEffect(() => {
    setReadNotifIds(loadReadUserNotifIds(user?.uid));
    return subscribeUserNotifChanges(() => {
      setReadNotifIds(loadReadUserNotifIds(user?.uid));
    });
  }, [user?.uid]);

  const unreadNotifCount = useMemo(() => {
    const items = buildUserNotifications({
      isSignedIn: Boolean(user),
      announcements,
      myOrders,
      myInquiries,
      myGiftCards,
      mySubscriptions,
      myEventRsvps,
      events,
    });
    return items.filter((item) => !readNotifIds.has(item.id)).length;
  }, [
    user,
    announcements,
    myOrders,
    myInquiries,
    myGiftCards,
    mySubscriptions,
    myEventRsvps,
    events,
    readNotifIds,
  ]);

  const pinnedAnnouncement = announcements.find(
    (a) => a.status === 'published' && a.pinned && a.id !== dismissedAnnId
  );

  const instagramUrl =
    siteConfig.instagramUrl || 'https://www.instagram.com/simplykates_/';
  const instagramHandle = siteConfig.instagramHandle || '@simplykates_';

  const handleNav = (route: RoutePath) => {
    setDrawerOpen(false);
    navigate(route);
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-canvas text-[#1B1718]">
      {/* Working Instagram Announcement Banner (scrolls naturally to preserve mobile viewport space) */}
      {!igBannerDismissed && (
        <div className="bg-[#1B1718] text-[#FAF5F3] border-b border-white/10">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[38px] py-1.5 flex items-center justify-between gap-3">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 text-xs sm:text-[13px] font-medium text-[#FAF5F3] hover:text-[#F7C7D6] transition-colors min-w-0"
            >
              <Instagram className="w-3.5 h-3.5 text-[#F28BAA] shrink-0" />
              <span className="truncate">
                Follow <strong className="font-semibold text-[#F7C7D6]">{instagramHandle}</strong> on Instagram for weekly menu drops &amp; pop-ups
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#F7C7D6] shrink-0" />
            </a>
            <button
              type="button"
              onClick={() => setIgBannerDismissed(true)}
              className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-full text-[#C6B7BC] hover:text-white hover:bg-white/10 transition-colors shrink-0"
              aria-label="Dismiss Instagram banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Bar (52px on mobile, 70px on desktop) */}
      <header className="sticky top-0 z-40 h-[52px] md:h-[70px] bg-[#FCF7F6]/94 backdrop-blur-md border-b border-[#E8D5DA]/90 pt-safe">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand wordmark / authentic pink brush logo */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center shrink-0 min-h-[40px] focus-visible:rounded-lg"
            aria-label={`${siteConfig.businessName} Home`}
          >
            <SmartImage
              src={siteConfig.logoUrl || AUTHENTIC_MEDIA.logoPinkBrush}
              alt={siteConfig.businessName}
              className="h-8 sm:h-9 md:h-10 w-auto object-contain logo-multiply"
              fallbackLabel={siteConfig.businessName}
              eager
            />
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center justify-center gap-3.5 xl:gap-5 text-[13px] font-medium text-[#5C5255] min-w-0"
          >
            {PRIMARY_NAV.map((item) => {
              const active = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  onMouseEnter={() => prefetchRoute(item.route)}
                  onFocus={() => prefetchRoute(item.route)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#1B1718] font-semibold'
                      : 'hover:text-[#C91852]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#C91852] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Account Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleNav('admin')}
                className={`hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  currentRoute === 'admin'
                    ? 'bg-[#C91852] text-white'
                    : 'bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] hover:bg-[#F9E5EB]'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNav('account')}
              onMouseEnter={() => prefetchRoute('account')}
              onFocus={() => prefetchRoute('account')}
              className={`hidden md:inline-flex items-center gap-1.5 min-h-[38px] ${
                user ? 'pl-1.5 pr-3.5' : 'px-4'
              } rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === 'account'
                  ? 'bg-[#1B1718] text-white'
                  : 'border border-[#1B1718] text-[#1B1718] hover:bg-[#1B1718] hover:text-white'
              }`}
            >
              {user ? (
                <UserAvatar
                  photoUrl={resolvedPhotoUrl}
                  displayName={profile?.displayName || user.displayName}
                  email={user.email}
                  size="xs"
                />
              ) : (
                <User className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{user ? 'Account' : 'Sign In'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNav('notifications')}
              className={`relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full transition-colors shrink-0 ${
                currentRoute === 'notifications'
                  ? 'bg-[#FDF3F5] text-[#C91852]'
                  : 'text-[#1B1718] hover:bg-[#FDF3F5]'
              }`}
              aria-label={`Open notifications${unreadNotifCount > 0 ? ` (${unreadNotifCount} unread)` : ''}`}
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C91852] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                  {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#1B1718] hover:bg-[#FDF3F5] transition-colors shrink-0"
              aria-label={`Open order bag${itemCount > 0 ? ` (${itemCount} items)` : ''}`}
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C91852] text-white text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#1B1718] hover:bg-[#FDF3F5] transition-colors shrink-0"
              aria-label="Open Explore menu"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Pinned Published Kitchen Announcement Banner */}
      {pinnedAnnouncement && (
        <div className="bg-[#FDF3F5] border-b border-[#EBC8D3] text-[#1B1718]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Megaphone className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
              <p className="truncate sm:whitespace-normal">
                <strong className="font-semibold text-[#1B1718]">
                  {pinnedAnnouncement.title}:
                </strong>{' '}
                <span className="text-[#5C5255]">{pinnedAnnouncement.message}</span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {pinnedAnnouncement.actionRoute !== 'none' && (
                <button
                  type="button"
                  onClick={() => handleNav(pinnedAnnouncement.actionRoute as RoutePath)}
                  className="px-3 py-1 rounded-full bg-[#C91852] text-white font-semibold hover:bg-[#A51141] whitespace-nowrap"
                >
                  View
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissedAnnId(pinnedAnnouncement.id)}
                className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-full text-[#625A5C] hover:bg-[#F9E5EB]"
                aria-label="Dismiss announcement"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Hamburger Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation menu"
        >
          <button
            type="button"
            className="flex-1 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          />
          <aside className="w-full max-w-xs bg-hero-blush border-l border-[#E8D5DA] h-full flex flex-col justify-between overflow-y-auto p-6">
            <div>
              <div className="flex items-center justify-between mb-8">
                <SmartImage
                  src={siteConfig.logoUrl || AUTHENTIC_MEDIA.logoPinkBrush}
                  alt={siteConfig.businessName}
                  className="h-9 w-auto object-contain logo-multiply"
                  fallbackLabel={siteConfig.businessName}
                />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#1F1D1E] hover:bg-[#FDF3F5]"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {user && (
                <button
                  type="button"
                  onClick={() => handleNav('account')}
                  className="mb-6 w-full flex items-center gap-3 p-3 rounded-2xl bg-white/80 border border-[#E8D5DA] text-left hover:bg-white transition-colors"
                >
                  <UserAvatar
                    photoUrl={resolvedPhotoUrl}
                    displayName={profile?.displayName || user.displayName}
                    email={user.email}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1F1D1E] truncate">
                      {profile?.displayName || user.displayName || 'My Account'}
                    </p>
                    <p className="text-xs text-[#625A5C] truncate">
                      {profile?.username ? `@${profile.username}` : user.email}
                    </p>
                  </div>
                </button>
              )}

              <p className="text-xs text-[#625A5C] mb-3 font-medium">
                Explore
              </p>
              <nav className="flex flex-col divide-y divide-[#E8DFE0]">
                {[
                  ...PRIMARY_NAV,
                  {
                    label:
                      unreadNotifCount > 0
                        ? `Notifications (${unreadNotifCount})`
                        : 'Notifications',
                    route: 'notifications' as RoutePath,
                  },
                  { label: 'My Account', route: 'account' as RoutePath },
                ].map((item) => {
                  const active = currentRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNav(item.route)}
                      onMouseEnter={() => prefetchRoute(item.route)}
                      onTouchStart={() => prefetchRoute(item.route)}
                      className={`min-h-[48px] text-left flex items-center justify-between text-base transition-colors ${
                        active
                          ? 'text-[#C91852] font-semibold'
                          : 'text-[#1F1D1E] hover:text-[#C91852]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span className="text-xs text-[#C91852]">Current</span>
                      )}
                    </button>
                  );
                })}

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    onMouseEnter={() => prefetchRoute('admin')}
                    onTouchStart={() => prefetchRoute('admin')}
                    className={`min-h-[48px] text-left flex items-center gap-2 text-base font-semibold ${
                      currentRoute === 'admin'
                        ? 'text-[#C91852]'
                        : 'text-[#1F1D1E] hover:text-[#C91852]'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-[#C91852]" />
                    <span>Admin Dashboard</span>
                  </button>
                )}
              </nav>

              <div className="mt-8 space-y-3">
                <PWAInstallButton variant="full" />
                <div className="rounded-2xl bg-white/90 border border-[#EBC8D3] p-3.5 space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-[#1B1718]">
                      App Updates &amp; Refresh
                    </p>
                    <p className="text-[11px] text-[#625A5C] leading-snug">
                      Check for a new version or hard refresh to clear cached files.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <AppUpdateCheckerButton
                      fullWidth
                      onActionComplete={() => setDrawerOpen(false)}
                    />
                    <AppHardRefreshButton fullWidth />
                  </div>
                </div>
                <ShareAppLinkControl />
              </div>

              {/* Future ecosystem roadmap clearly tucked in drawer */}
              <div className="mt-8 pt-6 border-t border-[#E8DFE0]">
                <p className="text-xs font-semibold text-[#1F1D1E] mb-3">
                  Platform Modules
                </p>
                <ul className="space-y-2 text-xs text-[#625A5C]">
                  {FUTURE_ROADMAP_MODULES.slice(0, 6).map((mod) => (
                    <li key={mod.name} className="flex items-center justify-between gap-2">
                      <span className="truncate">{mod.name}</span>
                      <span
                        className={`shrink-0 ${
                          mod.phase.toLowerCase().includes('active')
                            ? 'text-[#4E632B] font-semibold'
                            : 'text-[#8F8588]'
                        }`}
                      >
                        {mod.phase}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-[#E8DFE0] flex items-center justify-between text-xs text-[#625A5C]">
              <span>{siteConfig.tagline}</span>
              {siteConfig.instagramUrl && (
                <a
                  href={siteConfig.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#C91852] hover:underline"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>{siteConfig.instagramHandle || 'Instagram'}</span>
                </a>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Signature Charcoal & Blush Boutique Footer (echoing Simply Kate's black & pink signage) */}
      <footer className="bg-charcoal-editorial text-[#FAF5F3] border-t border-white/10 mt-12 pb-20 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-5">
              <div className="inline-flex items-center rounded-2xl bg-[#FCF8F6] px-4 py-2.5 shadow-sm">
                <SmartImage
                  src={siteConfig.logoUrl || AUTHENTIC_MEDIA.logoPinkBrush}
                  alt={siteConfig.businessName}
                  className="h-10 w-auto object-contain logo-multiply"
                  fallbackLabel={siteConfig.businessName}
                />
              </div>
              <p className="font-display italic text-2xl text-[#F7C7D6]">
                {siteConfig.tagline}
              </p>
              <p className="text-sm text-[#D6C9CD] max-w-sm leading-relaxed">
                Fresh meals, thoughtful prep, community pop-ups, and custom
                catering crafted by Simply Kate&apos;s LLC.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="font-sans text-xs font-semibold text-[#F7C7D6] tracking-wide">
                Navigation
              </h3>
              <ul className="space-y-2.5 text-sm text-[#E7DDE0]">
                {PRIMARY_NAV.map((item) => (
                  <li key={item.route}>
                    <button
                      type="button"
                      onClick={() => handleNav(item.route)}
                      className="hover:text-[#F7C7D6] transition-colors"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <h3 className="font-sans text-xs font-semibold text-[#F7C7D6] tracking-wide">
                Connect
              </h3>
              <ul className="space-y-2.5 text-sm text-[#E7DDE0]">
                {siteConfig.instagramUrl && (
                  <li>
                    <a
                      href={siteConfig.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 hover:text-[#F7C7D6] transition-colors"
                    >
                      <Instagram className="w-4 h-4 text-[#F28BAA]" />
                      <span>{siteConfig.instagramHandle || '@simplykates_'}</span>
                    </a>
                  </li>
                )}
                {siteConfig.contactEmail && (
                  <li>
                    <a
                      href={`mailto:${siteConfig.contactEmail}`}
                      className="hover:text-[#F7C7D6] transition-colors"
                    >
                      {siteConfig.contactEmail}
                    </a>
                  </li>
                )}
                {siteConfig.contactPhone && <li>{siteConfig.contactPhone}</li>}
                <li className="font-medium text-[#F7C7D6]">
                  {resolveServiceArea(siteConfig.serviceArea)}
                </li>
                <li className="whitespace-pre-line">
                  {siteConfig.operatingHours || 'Order Pick-up & Delivery: Mondays'}
                </li>
                {siteConfig.websiteUrl && (
                  <li>
                    <a
                      href={siteConfig.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F7C7D6] transition-colors"
                    >
                      {siteConfig.websiteUrl.replace(/^https?:\/\//, '')}
                    </a>
                  </li>
                )}
              </ul>
              <div className="pt-2 text-[#FAF5F3] [&_button]:text-[#F7C7D6] [&_button:hover]:text-white">
                <PWAInstallButton variant="subtle" />
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#C6B7BC]">
            <p>© {new Date().getFullYear()} Simply Kate&apos;s LLC. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => handleNav('notifications')}
                className="hover:text-white transition-colors"
              >
                Notifications
              </button>
              <button
                type="button"
                onClick={() => handleNav('account')}
                className="hover:text-white transition-colors"
              >
                My Account
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className="hover:text-[#F7C7D6] transition-colors"
                >
                  Admin
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (60px — combined with 52px header stays under 15% of viewport!) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-[#E8DFE0] pb-safe"
      >
        <div className="grid grid-cols-5 h-full">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              currentRoute === tab.route ||
              (tab.route === 'account' && currentRoute === 'admin');
            return (
              <button
                key={tab.route}
                type="button"
                onClick={() => handleNav(tab.route)}
                onTouchStart={() => prefetchRoute(tab.route)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active ? 'text-[#C91852]' : 'text-[#625A5C]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
                <span className="text-[10px] font-medium mt-0.5 leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <PWAInstallPromptBanner />
      <OfflineIndicator />
    </div>
  );
};
