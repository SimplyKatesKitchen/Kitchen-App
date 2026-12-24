import {track} from '../lib/traffic'
import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Monitor,
  RefreshCw,
  Share,
  Share2,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall, type PlatformKind } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { resolveAssetPath } from '../lib/constants';

const APP_ICON_URL = resolveAssetPath('/pwa-192x192-v2.png');

const DISMISS_STORAGE_KEY = 'sk_install_prompt_dismissed_at';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getPlatformGuide(platform: PlatformKind): {
  title: string;
  steps: string[];
} {
  switch (platform) {
    case 'ios':
      return {
        title: 'Install on iPhone or iPad',
        steps: [
          'Tap the Share icon in the Safari toolbar.',
          'Scroll down and choose Add to Home Screen.',
          'Tap Add to launch Simply Kate’s like a native app.',
        ],
      };
    case 'android':
      return {
        title: 'Install on Android',
        steps: [
          'Tap the menu button (three dots) in Chrome.',
          'Select Install app or Add to Home screen.',
          'Confirm Install to add Simply Kate’s to your apps.',
        ],
      };
    case 'windows':
      return {
        title: 'Install on Windows',
        steps: [
          'Look for the install icon on the right side of the address bar in Edge or Chrome.',
          'Or open the browser menu (three dots) → Apps → Install this site as an app.',
          'Confirm Install to pin Simply Kate’s to your desktop or Start menu.',
        ],
      };
    case 'macos':
      return {
        title: 'Install on Mac',
        steps: [
          'In Chrome or Edge, click the install icon in the address bar.',
          'In Safari, open File → Add to Dock.',
          'Launch Simply Kate’s directly from your Dock or Applications.',
        ],
      };
    default:
      return {
        title: 'Install Simply Kate’s App',
        steps: [
          'Open your browser menu.',
          'Select Install app or Add to Home Screen.',
          'Simply Kate’s will open in its own window and receive updates automatically.',
        ],
      };
  }
}

interface PWAInstallButtonProps {
  variant?: 'default' | 'subtle' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'default',
}) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass =
    variant === 'full'
      ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] px-4 py-2.5 text-sm font-medium hover:bg-[#F9E5EB] transition-colors'
      : variant === 'subtle'
      ? 'min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-[#C91852] hover:text-[#A51141] transition-colors whitespace-nowrap shrink-0'
      : 'min-h-[40px] inline-flex items-center gap-2 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] px-4 py-2 text-xs font-semibold hover:bg-[#F9E5EB] transition-colors whitespace-nowrap shrink-0';

  const handleClick = async () => {
    track('install_click'); if (isInstallable) {
      await install();
    } else {
      track('guide'); setShowGuide(true);
    }
  };

  const label =
    platform === 'ios'
      ? 'Install on iOS'
      : platform === 'windows'
      ? 'Install for Windows'
      : platform === 'android'
      ? 'Install for Android'
      : 'Install App';

  const guide = getPlatformGuide(platform);

  return (
    <>
      <button type="button" onClick={handleClick} className={baseClass}>
        <Download className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <InstallGuideModal
          title={guide.title}
          steps={guide.steps}
          platform={platform}
          onClose={() => setShowGuide(false)}
        />
      )}
    </>
  );
};

interface InstallGuideModalProps {
  title: string;
  steps: string[];
  platform: PlatformKind;
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  title,
  steps,
  platform,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    role="dialog"
    aria-modal="true"
    aria-labelledby="install-guide-title"
  >
    <div className="w-full max-w-sm rounded-3xl bg-white border border-[#E8DFE0] p-6">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-2.5">
          {platform === 'windows' || platform === 'macos' ? (
            <Monitor className="w-5 h-5 text-[#C91852] shrink-0" />
          ) : (
            <Smartphone className="w-5 h-5 text-[#C91852] shrink-0" />
          )}
          <h3
            id="install-guide-title"
            className="font-display text-2xl font-semibold text-[#1F1D1E]"
          >
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#625A5C] hover:bg-[#FDF3F5]"
          aria-label="Close installation guide"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <p className="text-sm text-[#625A5C] leading-relaxed mb-4">
        Download Simply Kate&apos;s directly to your device for quick access and
        automatic updates whenever new menus or events launch.
      </p>
      <ol className="text-sm text-[#1F1D1E] space-y-2.5 mb-6 list-decimal list-inside">
        {steps.map((step, i) => (
          <li key={i} className="leading-relaxed">
            {platform === 'ios' && i === 0 ? (
              <>
                Tap the{' '}
                <Share className="w-4 h-4 inline mx-0.5 text-[#C91852]" />{' '}
                <strong>Share</strong> icon in the Safari toolbar.
              </>
            ) : (
              step
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[44px] rounded-full bg-[#1F1D1E] text-white text-sm font-medium hover:bg-[#3A3537] transition-colors"
      >
        Got it
      </button>
    </div>
  </div>
);

/**
 * Proactive, dismissible install prompt shown to first-time visitors on
 * Android, Windows, iOS, and desktop browsers (never shown when installed).
 */
export const PWAInstallPromptBanner: React.FC = () => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [visible, setVisible] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (isInstalled) {
      setVisible(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const forcedInstall = params.get('install') === '1';

    if (!forcedInstall) {
      try {
        const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || 0);
        if (dismissedAt && Date.now() - dismissedAt < DISMISS_DURATION_MS) {
          return;
        }
      } catch {
        // ignore storage errors
      }
    }

    const timer = window.setTimeout(
      () => {
        setVisible(true);
      },
      forcedInstall ? 250 : 1800
    );

    return () => window.clearTimeout(timer);
  }, [isInstalled]);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  };

  if (isInstalled || !visible) return null;

  const platformLabel =
    platform === 'ios'
      ? 'iPhone & iPad'
      : platform === 'android'
      ? 'Android'
      : platform === 'windows'
      ? 'Windows'
      : 'your device';

  const guide = getPlatformGuide(platform);

  const handleAction = async () => {
    track('install_click'); if (isInstallable) {
      const accepted = await install();
      if (accepted) dismiss();
    } else {
      track('guide'); setShowGuide(true);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label="Download Simply Kate's app"
        className="fixed bottom-[72px] md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-40 rounded-2xl bg-white border border-[#EBC8D3] p-4 shadow-lg"
      >
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-black border border-[#EBC8D3] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
            <img
              src={APP_ICON_URL}
              alt="Simply Kate's app icon"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#1F1D1E] leading-snug">
              Get the Simply Kate&apos;s app
            </p>
            <p className="text-xs text-[#625A5C] mt-0.5 leading-relaxed">
              Install on {platformLabel} for instant menu access and automatic
              updates.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <button
                type="button"
                onClick={handleAction}
                className="min-h-[38px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors whitespace-nowrap"
              >
                {isInstallable ? 'Install Now' : 'How to Install'}
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="min-h-[38px] px-3 rounded-full text-xs font-medium text-[#625A5C] hover:text-[#1F1D1E] transition-colors whitespace-nowrap"
              >
                Not now
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-[36px] min-w-[36px] -mt-1 -mr-1 flex items-center justify-center rounded-full text-[#625A5C] hover:bg-[#FDF3F5]"
            aria-label="Dismiss install prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showGuide && (
        <InstallGuideModal
          title={guide.title}
          steps={guide.steps}
          platform={platform}
          onClose={() => setShowGuide(false)}
        />
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[72px] md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-full bg-[#1F1D1E] text-white px-4 py-2 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F9E5EB]" />
      <span>Offline — viewing cached public content</span>
    </div>
  );
};

export function getDirectAppDownloadUrl(): string {
  const canonical =
    (import.meta.env?.VITE_KITCHEN_URL || 'https://simplykateskitchen.com/').replace(
      /\/+$/,
      ''
    ) + '/';
  if (typeof window === 'undefined') {
    return `${canonical}?install=1`;
  }
  const host = window.location.hostname.toLowerCase();
  if (
    host === 'simplykateskitchen.com' ||
    host === 'www.simplykateskitchen.com' ||
    host === 'simply-kates-kitchen.pages.dev' ||
    host === 'simplykateskitchen.shop' ||
    host === 'www.simplykateskitchen.shop'
  ) {
    return `${canonical}?install=1`;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${window.location.origin}${normalizedBase}?install=1`;
}

export const ShareAppLinkControl: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const shareUrl = getDirectAppDownloadUrl();

  const copyFallback = (text: string): boolean => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopy = async () => {
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        ok = true;
      } catch {
        ok = copyFallback(shareUrl);
      }
    } else {
      ok = copyFallback(shareUrl);
    }

    if (ok) {
      setCopied(true);
      setStatusMessage('Direct download link copied!');
      window.setTimeout(() => {
        setCopied(false);
        setStatusMessage(null);
      }, 2500);
    } else {
      setStatusMessage('Long-press or select the link above to copy.');
      window.setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: "Simply Kate's App",
          text: "Download Simply Kate's for fresh weekly menus, meal prep, pop-up events, and catering.",
          url: shareUrl,
        });
        track('share'); setStatusMessage('Share sheet opened!');
        window.setTimeout(() => setStatusMessage(null), 2000);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopy();
  };

  return (
    <div className="rounded-2xl bg-white/90 border border-[#EBC8D3] p-3.5 space-y-2.5">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-[#1B1718]">
          Share App Download Link
        </p>
        <p className="text-[11px] text-[#625A5C] leading-snug">
          Send a direct link that opens Simply Kate&apos;s ready to install.
        </p>
      </div>

      <div className="rounded-xl bg-[#FCF7F6] border border-[#E8D5DA] px-2.5 py-2 text-[11px] text-[#5C5255] truncate select-all">
        {shareUrl}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleShare}
          className="min-h-[40px] px-3 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span>Share App</span>
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[40px] px-3 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>

      {statusMessage && (
        <p
          role="status"
          aria-live="polite"
          className="text-[11px] font-medium text-[#4E632B]"
        >
          {statusMessage}
        </p>
      )}
    </div>
  );
};

const RELOADED_BUILD_KEY = 'sk_reloaded_build_v1';
const UPDATE_FOUND_EVENT = 'sk:update-available';

interface LiveVersionPayload {
  version?: string;
  buildTime?: string;
}

function getCurrentBuildTime(): string {
  return typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : '';
}

async function fetchLiveBuildVersion(): Promise<LiveVersionPayload | null> {
  if (typeof window === 'undefined' || !navigator.onLine) return null;
  try {
    const baseHref = resolveAssetPath('/version.json');
    const sep = baseHref.includes('?') ? '&' : '?';
    const res = await fetch(`${baseHref}${sep}t=${Date.now()}`, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as LiveVersionPayload;
    if (typeof data?.buildTime === 'string' && data.buildTime.length > 8) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

async function forceRefreshToLatestBuild(targetBuildTime?: string): Promise<void> {
  try {
    if (targetBuildTime) {
      sessionStorage.setItem(RELOADED_BUILD_KEY, targetBuildTime);
    }
  } catch {
    // ignore storage errors
  }

  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const reg of regs) {
        try {
          await reg.update();
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
        } catch {
          // ignore individual SW update errors
        }
      }
    }
  } catch {
    // ignore
  }

  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => /workbox-precache|precache/i.test(name))
          .map((name) => caches.delete(name))
      );
    }
  } catch {
    // ignore cache clear errors
  }

  window.location.reload();
}

/**
 * Full hard refresh: unregisters stale service workers, clears all cached
 * app bundles/media, and reloads cleanly from the network.
 */
export async function hardRefreshApp(): Promise<void> {
  try {
    sessionStorage.removeItem(RELOADED_BUILD_KEY);
  } catch {
    // ignore storage errors
  }

  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister().catch(() => false)));
    }
  } catch {
    // ignore
  }

  try {
    if ('caches' in window) {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name).catch(() => false)));
    }
  } catch {
    // ignore
  }

  try {
    const manifestHref = resolveAssetPath('/manifest.webmanifest');
    await fetch(`${manifestHref}?refresh=${Date.now()}`, { cache: 'no-store' });
  } catch {
    // ignore
  }

  const url = new URL(window.location.href);
  url.searchParams.set('r', String(Date.now()));
  window.location.replace(url.toString());
}

export const ServiceWorkerUpdater: React.FC = () => {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [applyUpdate, setApplyUpdate] = useState<(() => Promise<void>) | null>(
    null
  );
  const dismissedStampRef = React.useRef<string | null>(null);
  const activeStampRef = React.useRef<string>('pending');
  const userAcceptedRef = React.useRef(false);

  useEffect(() => {
    if (import.meta.env.DEV) {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => {
              reg.unregister().catch(() => {});
            });
          })
          .catch(() => {});
      }
      return;
    }

    let cancelled = false;
    let intervalId: number | undefined;
    let activeReg: ServiceWorkerRegistration | undefined;
    let reloadingForController = false;
    let versionCheckInFlight = false;
    const currentBuild = getCurrentBuildTime();

    const reloadOnceControllerTakesOver = (targetBuildTime?: string) => {
      if (reloadingForController) return;
      reloadingForController = true;
      const manifestHref = resolveAssetPath('/manifest.webmanifest');
      fetch(manifestHref, { cache: 'reload' }).catch(() => {});
      void forceRefreshToLatestBuild(targetBuildTime);
    };

    const showUpdatePrompt = (
      applyNow: () => Promise<void>,
      stamp = 'sw-waiting',
      forceShow = false
    ) => {
      if (cancelled) return;
      if (!forceShow && dismissedStampRef.current === stamp) {
        return;
      }
      activeStampRef.current = stamp;
      setDismissed(false);
      setUpdateAvailable(true);
      setApplyUpdate(() => applyNow);
    };

    const checkLiveVersionStamp = async (forceShow = false) => {
      if (cancelled || versionCheckInFlight || !navigator.onLine || !currentBuild) {
        return;
      }
      versionCheckInFlight = true;
      try {
        const live = await fetchLiveBuildVersion();
        if (cancelled || !live?.buildTime) return;
        if (live.buildTime === currentBuild) return;

        // Guard against infinite prompt/reload loops if a proxy briefly serves old HTML
        try {
          if (
            !forceShow &&
            sessionStorage.getItem(RELOADED_BUILD_KEY) === live.buildTime
          ) {
            return;
          }
        } catch {
          // ignore storage errors
        }

        showUpdatePrompt(
          async () => {
            userAcceptedRef.current = true;
            reloadOnceControllerTakesOver(live.buildTime);
          },
          live.buildTime,
          forceShow
        );
      } finally {
        versionCheckInFlight = false;
      }
    };

    const triggerCheck = () => {
      if (activeReg && navigator.onLine) {
        activeReg.update().catch(() => {});
      }
      if (navigator.onLine) {
        const manifestHref = resolveAssetPath('/manifest.webmanifest');
        fetch(manifestHref, { cache: 'reload' }).catch(() => {});
        void checkLiveVersionStamp(false);
      }
    };

    const handleControllerChange = () => {
      // Only auto-reload on controllerchange once the user explicitly accepted the update
      if (!userAcceptedRef.current || reloadingForController) return;
      reloadingForController = true;
      window.location.reload();
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        handleControllerChange
      );
    }

    const showWaitingPrompt = (reg: ServiceWorkerRegistration, forceShow = false) => {
      if (cancelled || !reg.waiting) return;
      const applyNow = async () => {
        userAcceptedRef.current = true;
        const waiting = reg.waiting;
        if (!waiting) {
          reloadOnceControllerTakesOver();
          return;
        }
        waiting.postMessage({ type: 'SKIP_WAITING' });
        window.setTimeout(() => {
          if (!reloadingForController) {
            reloadingForController = true;
            window.location.reload();
          }
        }, 1200);
      };
      showUpdatePrompt(applyNow, 'sw-waiting', forceShow);
    };

    const watchInstallingWorker = (reg: ServiceWorkerRegistration) => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          showWaitingPrompt(reg);
        }
      });
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (!reg || cancelled) return;
          activeReg = reg;
          if (reg.waiting) {
            showWaitingPrompt(reg);
          } else if (reg.installing) {
            watchInstallingWorker(reg);
          }
          reg.addEventListener('updatefound', () => watchInstallingWorker(reg));
          triggerCheck();
        })
        .catch(() => {});
    }

    // Check version.json immediately even if no SW registration exists yet (e.g. iOS WebKit)
    void checkLiveVersionStamp(false);

    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return;
        const updateSW = registerSW({
          immediate: true,
          onNeedRefresh() {
            if (cancelled) return;
            const applyNow = async () => {
              userAcceptedRef.current = true;
              await updateSW(true);
              window.setTimeout(() => {
                if (!reloadingForController) {
                  reloadingForController = true;
                  window.location.reload();
                }
              }, 1200);
            };
            showUpdatePrompt(applyNow, 'sw-need-refresh');
          },
          onRegisteredSW(_swUrl, registration) {
            if (!registration) return;
            activeReg = registration;
            if (registration.waiting) {
              showWaitingPrompt(registration);
            } else if (registration.installing) {
              watchInstallingWorker(registration);
            }
            triggerCheck();
            intervalId = window.setInterval(triggerCheck, 5 * 60 * 1000);
          },
        });
      })
      .catch(() => {
        // Safe no-op in non-SW environments
      });

    // Listen for manual update checks finding a new version
    const handleManualUpdateFound = (event: Event) => {
      const custom = event as CustomEvent<{ buildTime?: string }>;
      const buildTime = custom.detail?.buildTime;
      showUpdatePrompt(
        async () => {
          userAcceptedRef.current = true;
          reloadOnceControllerTakesOver(buildTime);
        },
        buildTime || 'manual-found',
        true
      );
    };

    // Check whenever the user returns to the app, focuses the window, or reconnects
    let lastFocusCheck = 0;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') triggerCheck();
    };
    const handleFocus = () => {
      const now = Date.now();
      if (now - lastFocusCheck > 20_000) {
        lastFocusCheck = now;
        triggerCheck();
      }
    };
    const handleOnline = () => triggerCheck();

    window.addEventListener(UPDATE_FOUND_EVENT, handleManualUpdateFound);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      if (intervalId) window.clearInterval(intervalId);
      window.removeEventListener(UPDATE_FOUND_EVENT, handleManualUpdateFound);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          handleControllerChange
        );
      }
    };
  }, []);

  if (!updateAvailable || !applyUpdate || dismissed) return null;

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      await applyUpdate();
    } catch {
      window.location.reload();
    }
  };

  const handleDismiss = () => {
    dismissedStampRef.current = activeStampRef.current;
    setDismissed(true);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-title"
    >
      <div className="w-full max-w-sm rounded-[28px] bg-[#FCF7F6] border border-[#EBC8D3] p-6 sm:p-7 text-center shadow-[0_24px_64px_-18px_rgba(0,0,0,0.55)]">
        <div className="w-16 h-16 rounded-2xl bg-black border border-[#EBC8D3] flex items-center justify-center mx-auto mb-4 overflow-hidden shadow-md">
          <img
            src={APP_ICON_URL}
            alt="Simply Kate's app icon"
            className="w-full h-full object-cover"
          />
        </div>
        <h2
          id="app-update-title"
          className="font-display text-3xl font-semibold text-[#1B1718] leading-tight"
        >
          New update available
        </h2>
        <p className="mt-2.5 text-sm text-[#5C5255] leading-relaxed">
          A fresh version of Simply Kate&apos;s is ready with the latest menus,
          photos, app icon, and improvements.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            disabled={updating}
            onClick={handleUpdate}
            className="w-full min-h-[46px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-70"
          >
            <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
            <span>{updating ? 'Updating…' : 'Update Now'}</span>
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={handleDismiss}
            className="w-full min-h-[42px] px-6 rounded-full border border-[#E8D5DA] bg-white text-[#5C5255] text-xs font-semibold hover:text-[#1B1718] hover:bg-[#FDF3F5] transition-colors"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
};

interface AppMaintenanceButtonProps {
  fullWidth?: boolean;
  onActionComplete?: () => void;
}

export const AppUpdateCheckerButton: React.FC<AppMaintenanceButtonProps> = ({
  fullWidth = false,
  onActionComplete,
}) => {
  const [status, setStatus] = useState<'idle' | 'checking' | 'current' | 'found'>(
    'idle'
  );
  const [pendingBuildTime, setPendingBuildTime] = useState<string | undefined>(
    undefined
  );

  const checkForUpdates = useCallback(async () => {
    setStatus('checking');
    try {
      const currentBuild = getCurrentBuildTime();
      const [liveVersion] = await Promise.all([
        fetchLiveBuildVersion(),
        'serviceWorker' in navigator
          ? navigator.serviceWorker
              .getRegistration()
              .then((reg) => reg?.update().catch(() => {}))
              .catch(() => {})
          : Promise.resolve(),
      ]);

      if (liveVersion?.buildTime && currentBuild && liveVersion.buildTime !== currentBuild) {
        setPendingBuildTime(liveVersion.buildTime);
        setStatus('found');
        window.dispatchEvent(
          new CustomEvent(UPDATE_FOUND_EVENT, {
            detail: { buildTime: liveVersion.buildTime },
          })
        );
        onActionComplete?.();
        return;
      }

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          if (reg.waiting) {
            setStatus('found');
            window.dispatchEvent(new CustomEvent(UPDATE_FOUND_EVENT, { detail: {} }));
            onActionComplete?.();
            return;
          }
          if (reg.installing) {
            const installing = reg.installing;
            const becameReady = await new Promise<boolean>((resolve) => {
              const timer = window.setTimeout(
                () => resolve(Boolean(reg.waiting)),
                8000
              );
              const onState = () => {
                if (
                  installing.state === 'installed' ||
                  installing.state === 'activated'
                ) {
                  window.clearTimeout(timer);
                  installing.removeEventListener('statechange', onState);
                  resolve(Boolean(navigator.serviceWorker.controller));
                } else if (installing.state === 'redundant') {
                  window.clearTimeout(timer);
                  installing.removeEventListener('statechange', onState);
                  resolve(Boolean(reg.waiting));
                }
              };
              installing.addEventListener('statechange', onState);
            });
            if (becameReady || reg.waiting) {
              setStatus('found');
              window.dispatchEvent(new CustomEvent(UPDATE_FOUND_EVENT, { detail: {} }));
              onActionComplete?.();
              return;
            }
          }
        }
      }

      setStatus('current');
      window.setTimeout(() => setStatus('idle'), 3000);
    } catch {
      setStatus('current');
      window.setTimeout(() => setStatus('idle'), 3000);
    }
  }, [onActionComplete]);

  const applyWaiting = useCallback(async () => {
    await forceRefreshToLatestBuild(pendingBuildTime);
  }, [pendingBuildTime]);

  const widthClass = fullWidth ? 'w-full justify-center' : '';

  if (status === 'found') {
    return (
      <button
        type="button"
        onClick={applyWaiting}
        className={`inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors whitespace-nowrap ${widthClass}`}
      >
        <RefreshCw className="w-3.5 h-3.5 shrink-0" />
        <span>Restart to Apply Update</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={checkForUpdates}
      disabled={status === 'checking'}
      className={`inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full border border-[#E8DFE0] bg-white text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors disabled:opacity-60 whitespace-nowrap ${widthClass}`}
    >
      {status === 'current' ? (
        <>
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#4E632B]" />
          <span>App is up to date</span>
        </>
      ) : (
        <>
          <RefreshCw
            className={`w-3.5 h-3.5 shrink-0 ${status === 'checking' ? 'animate-spin' : ''}`}
          />
          <span>{status === 'checking' ? 'Checking…' : 'Check for Updates'}</span>
        </>
      )}
    </button>
  );
};

export const AppHardRefreshButton: React.FC<AppMaintenanceButtonProps> = ({
  fullWidth = false,
}) => {
  const [refreshing, setRefreshing] = useState(false);

  const handleHardRefresh = async () => {
    setRefreshing(true);
    await hardRefreshApp();
  };

  return (
    <button
      type="button"
      onClick={handleHardRefresh}
      disabled={refreshing}
      className={`inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#C91852] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors disabled:opacity-60 whitespace-nowrap ${
        fullWidth ? 'w-full justify-center' : ''
      }`}
    >
      <RefreshCw
        className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`}
      />
      <span>{refreshing ? 'Refreshing App…' : 'Hard Refresh App'}</span>
    </button>
  );
};

