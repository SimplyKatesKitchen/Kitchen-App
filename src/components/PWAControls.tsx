import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Monitor,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePWAInstall, type PlatformKind } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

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
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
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
    try {
      const dismissedAt = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || 0);
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_DURATION_MS) {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      setVisible(true);
    }, 1800);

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
    if (isInstallable) {
      const accepted = await install();
      if (accepted) dismiss();
    } else {
      setShowGuide(true);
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
          <div className="w-11 h-11 rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] flex items-center justify-center shrink-0 overflow-hidden">
            <Download className="w-5 h-5 text-[#C91852]" />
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

export const ServiceWorkerUpdater: React.FC = () => {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [applyUpdate, setApplyUpdate] = useState<(() => Promise<void>) | null>(
    null
  );

  useEffect(() => {
    if (import.meta.env.DEV) {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => {
            reg.unregister().catch(() => {});
          });
        }).catch(() => {});
      }
      return;
    }

    let cancelled = false;
    let intervalId: number | undefined;
    let activeReg: ServiceWorkerRegistration | undefined;

    const triggerCheck = () => {
      if (activeReg && navigator.onLine) {
        activeReg.update().catch(() => {});
      }
    };

    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (cancelled) return;
        const updateSW = registerSW({
          immediate: true,
          onNeedRefresh() {
            setUpdateAvailable(true);
            setApplyUpdate(() => () => updateSW(true));
          },
          onRegisteredSW(_swUrl, registration) {
            if (!registration) return;
            activeReg = registration;
            // Check for newly pushed app updates every 30 minutes
            intervalId = window.setInterval(triggerCheck, 30 * 60 * 1000);
          },
        });
      })
      .catch(() => {
        // Safe no-op in non-SW environments
      });

    // Also check immediately whenever the user brings the app back to foreground
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') triggerCheck();
    };
    const handleOnline = () => triggerCheck();

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      if (intervalId) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!updateAvailable || !applyUpdate) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-[72px] md:bottom-5 right-4 z-50 flex items-center gap-3 rounded-2xl bg-[#1F1D1E] text-white px-4 py-3 shadow-lg"
    >
      <div className="text-xs">
        <p className="font-semibold">New update ready</p>
        <p className="text-white/75">Reload to install the latest version.</p>
      </div>
      <button
        type="button"
        onClick={() => applyUpdate()}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#C91852] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#A51141] transition-colors whitespace-nowrap"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Update Now
      </button>
    </div>
  );
};

export const AppUpdateCheckerButton: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'checking' | 'current' | 'found'>(
    'idle'
  );

  const checkForUpdates = useCallback(async () => {
    setStatus('checking');
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.update();
          if (reg.waiting) {
            setStatus('found');
            return;
          }
        }
      }
      setStatus('current');
      window.setTimeout(() => setStatus('idle'), 3000);
    } catch {
      setStatus('current');
      window.setTimeout(() => setStatus('idle'), 3000);
    }
  }, []);

  const applyWaiting = useCallback(async () => {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    }
    window.location.reload();
  }, []);

  if (status === 'found') {
    return (
      <button
        type="button"
        onClick={applyWaiting}
        className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Restart to Apply Update</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={checkForUpdates}
      disabled={status === 'checking'}
      className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-full border border-[#E8DFE0] bg-white text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors disabled:opacity-60"
    >
      {status === 'current' ? (
        <>
          <CheckCircle2 className="w-3.5 h-3.5 text-[#4E632B]" />
          <span>App is up to date</span>
        </>
      ) : (
        <>
          <RefreshCw
            className={`w-3.5 h-3.5 ${status === 'checking' ? 'animate-spin' : ''}`}
          />
          <span>{status === 'checking' ? 'Checking…' : 'Check for Updates'}</span>
        </>
      )}
    </button>
  );
};
