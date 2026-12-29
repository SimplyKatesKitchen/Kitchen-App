import {arrival,syncPrivacy} from './lib/pushMetrics'
import {view} from './lib/traffic'
import {OrderUpdates,MetricsControl} from './components/OrderUpdates'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AppDataProvider } from './context/AppDataContext';
import { CartProvider } from './context/CartContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { CartDrawer } from './components/CartDrawer';
import { AskKateDrawer } from './components/AskKateDrawer';
import { HomePage } from './pages/HomePage';
const WeeklyMenuPage = lazy(() => import('./pages/WeeklyMenuPage').then(m => ({ default: m.WeeklyMenuPage })));
const MealPrepPage = lazy(() => import('./pages/MealPrepPage').then(m => ({ default: m.MealPrepPage })));
const EventsPage = lazy(() => import('./pages/EventsPage').then(m => ({ default: m.EventsPage })));
const AffiliatesPage = lazy(() => import('./pages/AffiliatesPage').then(m => ({ default: m.AffiliatesPage })));
const CateringPage = lazy(() => import('./pages/CateringPage').then(m => ({ default: m.CateringPage })));
const GalleryPage = lazy(() => import('./pages/GalleryPage').then(m => ({ default: m.GalleryPage })));
const GiftCardsPage = lazy(() => import('./pages/GiftCardsPage').then(m => ({ default: m.GiftCardsPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then(m => ({ default: m.NotificationsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccountPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })));
import { NotFoundPage } from './pages/NotFoundPage';
import { SplashScreen } from './components/SplashScreen';
import { ServiceWorkerUpdater } from './components/PWAControls';
import { OfflineBanner } from './components/OfflineBanner';
import type { RoutePath } from './types';

const SPLASH_SESSION_KEY = 'sk_splash_entered_v1';

function parseRouteFromHash(): RoutePath {
  if (typeof window === 'undefined') return 'home';
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  const cleanHash = rawHash.split('?')[0].replace(/\/$/, '');

  if (!cleanHash || cleanHash === 'home') return 'home';
  switch (cleanHash) {
    case 'menu':
    case 'weekly-menu':
      return 'menu';
    case 'meal-prep':
    case 'mealprep':
      return 'meal-prep';
    case 'events':
    case 'pop-up-events':
    case 'popups':
      return 'events';
    case 'affiliates':
    case 'partners':
    case 'gyms':
      return 'affiliates';
    case 'catering':
      return 'catering';
    case 'gallery':
    case 'photos':
    case 'media':
      return 'gallery';
    case 'gift-cards':
    case 'giftcards':
    case 'gifts':
      return 'gift-cards';
    case 'notifications':
    case 'alerts':
    case 'updates':
      return 'notifications';
    case 'about':
      return 'about';
    case 'account':
    case 'my-account':
    case 'login':
      return 'account';
    case 'admin':
    case 'dashboard':
      return 'admin';
    default:
      return 'not-found';
  }
}

function RouterShell() {
  const [route, setRoute] = useState<RoutePath>(() => parseRouteFromHash());
  const [hasEntered, setHasEntered] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(()=>{void syncPrivacy()},[])
  useEffect(()=>{if(hasEntered)arrival(route)},[route,hasEntered])
  useEffect(()=>view(hasEntered?route:'welcome'),[route,hasEntered])
  const scrollPageToTop = useCallback(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    } catch {
      window.scrollTo(0, 0);
    }
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, []);

  const handleEnterSite = useCallback(() => {
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setHasEntered(true);
    scrollPageToTop();
  }, [scrollPageToTop]);

  useLayoutEffect(() => {
    if (!hasEntered) return;
    scrollPageToTop();
    const raf = window.requestAnimationFrame(scrollPageToTop);
    return () => window.cancelAnimationFrame(raf);
  }, [route, hasEntered, scrollPageToTop]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash());
      scrollPageToTop();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [scrollPageToTop]);

  const navigate = useCallback(
    (next: RoutePath) => {
      const targetHash = next === 'home' ? '#/' : `#/${next}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
        scrollPageToTop();
      } else {
        setRoute(next);
        scrollPageToTop();
      }
    },
    [scrollPageToTop]
  );

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage navigate={navigate} />;
      case 'menu':
        return <WeeklyMenuPage />;
      case 'meal-prep':
        return <MealPrepPage navigate={navigate} />;
      case 'events':
        return <EventsPage />;
      case 'affiliates':
        return <AffiliatesPage navigate={navigate} />;
      case 'catering':
        return <CateringPage />;
      case 'gallery':
        return <GalleryPage navigate={navigate} />;
      case 'gift-cards':
        return <GiftCardsPage navigate={navigate} />;
      case 'notifications':
        return <NotificationsPage navigate={navigate} />;
      case 'about':
        return <AboutPage />;
      case 'account':
        return <AccountPage navigate={navigate} />;
      case 'admin':
        return <AdminDashboardPage navigate={navigate} scrollPageToTop={scrollPageToTop} />;
      case 'not-found':
      default:
        return <NotFoundPage navigate={navigate} />;
    }
  };

  return (
    <>
      {!hasEntered ? (
        <SplashScreen onEnter={handleEnterSite} />
      ) : (
        <>
          <OfflineBanner />
          <Layout currentRoute={route} navigate={navigate}>
            <OrderUpdates /><Suspense fallback={<p role="status" className="p-8 text-center">Loading page…</p>}>{renderPage()}</Suspense><MetricsControl />
          </Layout>
          <CartDrawer navigate={navigate} />
          {route !== 'admin' && <AskKateDrawer navigate={navigate} />}
        </>
      )}
      <ServiceWorkerUpdater />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppDataProvider>
          <CartProvider>
            <RouterShell />
          </CartProvider>
        </AppDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
