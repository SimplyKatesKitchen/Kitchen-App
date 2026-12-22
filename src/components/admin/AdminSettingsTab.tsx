import React from 'react';
import { Shield, Smartphone, Sparkles } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAILS } from '../../lib/constants';
import { ASK_KATE_CONFIG } from '../../lib/askKateAdapter';
import { AppUpdateCheckerButton, PWAInstallButton } from '../PWAControls';

export const AdminSettingsTab: React.FC = () => {
  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
  const buildTime =
    typeof __BUILD_TIME__ !== 'undefined'
      ? new Date(__BUILD_TIME__).toLocaleString()
      : 'Local build';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Application Settings
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Platform configuration, app update delivery, administrator access, and
          future AI readiness.
        </p>
      </div>

      {/* Authorized Administrators */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-3">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Authorized Administrators
          </h3>
        </div>
        <p className="text-sm text-[#625A5C]">
          Enforced by Firestore security rules with verified email checks. Both
          accounts hold equal administrative privileges:
        </p>
        <ul className="space-y-2 pt-1 text-sm font-medium text-[#1F1D1E]">
          {AUTHORIZED_ADMIN_EMAILS.map((email) => (
            <li
              key={email}
              className="rounded-xl bg-[#FCF9F7] border border-[#E8DFE0] px-4 py-2.5"
            >
              {email}
            </li>
          ))}
        </ul>
      </section>

      {/* PWA & Update Push Management */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Installed Apps &amp; Updates (Android, Windows, iOS)
          </h3>
        </div>
        <p className="text-sm text-[#625A5C] leading-relaxed">
          Every time updates are deployed to GitHub Pages, the service worker
          generates a fresh build hash. Installed apps on Android, Windows, and
          iOS automatically check for updates on launch, when returning to the
          foreground, and every 30 minutes, prompting users with an{' '}
          <strong>Update Now</strong> banner.
        </p>
        <div className="text-xs text-[#625A5C] space-y-1 tabular-nums">
          <p>
            Current Version: <strong className="text-[#1F1D1E]">{version}</strong>
          </p>
          <p>
            Build Timestamp:{' '}
            <strong className="text-[#1F1D1E]">{buildTime}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <PWAInstallButton />
          <AppUpdateCheckerButton />
        </div>
      </section>

      {/* Future Ask Kate AI Readiness */}
      <section className="bg-[#FDF3F5] border border-[#EBC8D3] rounded-3xl p-6 sm:p-7 space-y-2">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Ask Kate Assistant (Inactive in Phase 1)
          </h3>
        </div>
        <p className="text-sm text-[#625A5C] leading-relaxed">
          Architecture boundary is prepared in{' '}
          <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-[#E8DFE0]">
            src/lib/askKateAdapter.ts
          </code>{' '}
          to package published menu, event, and business data for{' '}
          <strong>{ASK_KATE_CONFIG.provider}</strong> in a future phase. Status:{' '}
          <strong>Inactive</strong>.
        </p>
      </section>

      {/* External Configuration Reminders */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-2 text-sm text-[#625A5C]">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
          External Configuration Checklist
        </h3>
        <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
          <li>Enable Email/Password sign-in in Firebase Console if desired alongside Google Sign-In.</li>
          <li>Connect your GitHub repository and enable GitHub Pages with GitHub Actions.</li>
          <li>Point <strong className="text-[#1F1D1E]">simplykateskitchen.shop</strong> DNS and add it to Firebase Authorized Domains.</li>
          <li>Verify the site in Google Search Console and submit <code className="text-xs">/sitemap.xml</code>.</li>
        </ul>
      </section>
    </div>
  );
};
