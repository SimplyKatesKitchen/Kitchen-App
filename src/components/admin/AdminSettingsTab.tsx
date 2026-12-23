import React, { useState } from 'react';
import { CreditCard, Shield, ShoppingBag, Smartphone, Sparkles } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAILS, getAdminRoleTitle } from '../../lib/constants';
import { ASK_KATE_CONFIG, isAskKateConfigured } from '../../lib/askKateAdapter';
import { useAppData } from '../../context/AppDataContext';
import { AppUpdateCheckerButton, PWAInstallButton } from '../PWAControls';

export const AdminSettingsTab: React.FC = () => {
  const { siteConfig, saveSiteConfig } = useAppData();
  const [savingToggle, setSavingToggle] = useState(false);
  const [savingAskKate, setSavingAskKate] = useState(false);
  const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
  const buildTime =
    typeof __BUILD_TIME__ !== 'undefined'
      ? new Date(__BUILD_TIME__).toLocaleString()
      : 'Local build';
  const basePath = import.meta.env.BASE_URL || '/Kitchen-App/';
  const askKateWorkerReady = isAskKateConfigured();
  const hasStripeLink = Boolean(siteConfig.stripePaymentLinkUrl?.trim());

  const handleToggleOrdering = async () => {
    setSavingToggle(true);
    try {
      await saveSiteConfig({ orderingEnabled: !siteConfig.orderingEnabled });
    } finally {
      setSavingToggle(false);
    }
  };

  const handleToggleAskKate = async () => {
    setSavingAskKate(true);
    try {
      await saveSiteConfig({ askKateEnabled: !siteConfig.askKateEnabled });
    } finally {
      setSavingAskKate(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Application Settings
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Platform toggles, Ask Kate assistant control, payment links, app
          update delivery, and administrator access.
        </p>
      </div>

      {/* Online Ordering Toggle */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C91852]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Online Order Requests
            </h3>
          </div>
          <p className="text-sm text-[#625A5C]">
            When enabled, customers can add menu items to their bag and submit
            pickup or pop-up preorder requests.
          </p>
        </div>
        <button
          type="button"
          disabled={savingToggle}
          onClick={handleToggleOrdering}
          className={`min-h-[42px] px-5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
            siteConfig.orderingEnabled
              ? 'bg-[#4E632B] text-white hover:bg-[#3C4D20]'
              : 'bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] hover:bg-[#F9E5EB]'
          }`}
        >
          {savingToggle
            ? 'Saving…'
            : siteConfig.orderingEnabled
            ? 'Ordering Open (Pause)'
            : 'Ordering Paused (Open)'}
        </button>
      </section>

      {/* Ask Kate Assistant Live Toggle */}
      <section className="bg-[#FDF3F5] border border-[#EBC8D3] rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#C91852]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Ask Kate Kitchen Assistant
            </h3>
          </div>
          <p className="text-sm text-[#625A5C] leading-relaxed">
            Floating customer helper grounded strictly in your live published
            menu, nutrition, pop-up events, meal prep plans, and business hours.
            Mode:{' '}
            <strong className="text-[#1F1D1E]">
              {!siteConfig.askKateEnabled
                ? 'Paused (Hidden)'
                : askKateWorkerReady
                ? `Active (${ASK_KATE_CONFIG.provider})`
                : 'Active (Live Kitchen Guide)'}
            </strong>
            .
          </p>
          <p className="text-xs text-[#625A5C]">
            Optional Workers AI endpoint (
            <code className="text-[11px] bg-white px-1.5 py-0.5 rounded border border-[#E8DFE0]">
              VITE_ASK_KATE_ENDPOINT
            </code>
            ): <strong>{askKateWorkerReady ? 'Connected' : 'Using Built-In Live Guide'}</strong>.
          </p>
        </div>
        <button
          type="button"
          disabled={savingAskKate}
          onClick={handleToggleAskKate}
          className={`min-h-[42px] px-5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
            siteConfig.askKateEnabled
              ? 'bg-[#4E632B] text-white hover:bg-[#3C4D20]'
              : 'bg-white border border-[#EBC8D3] text-[#C91852] hover:bg-[#F9E5EB]'
          }`}
        >
          {savingAskKate
            ? 'Saving…'
            : siteConfig.askKateEnabled
            ? 'Ask Kate Live (Hide)'
            : 'Ask Kate Hidden (Enable)'}
        </button>
      </section>

      {/* Square Payment Link Status */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-2">
        <div className="flex items-center gap-2.5">
          <CreditCard className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Card Payments (Square Payment Link)
          </h3>
        </div>
        <p className="text-sm text-[#625A5C] leading-relaxed">
          Status:{' '}
          <strong className={hasStripeLink ? 'text-[#3C4D20]' : 'text-[#625A5C]'}>
            {hasStripeLink ? 'Configured & Live on Checkout Confirmations' : 'Not Configured Yet'}
          </strong>
          . Match the payment amount and order number in Square or Venmo before marking paid. No cash or payment at pickup.
        </p>
      </section>

      {/* Authorized Administrators */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-3">
        <div className="flex items-center gap-2.5">
          <Shield className="w-5 h-5 text-[#C91852]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Authorized Administrators &amp; Role Titles
          </h3>
        </div>
        <p className="text-sm text-[#625A5C]">
          Enforced by Firestore security rules with verified email checks. Both
          accounts hold full administrative privileges with distinct profile titles:
        </p>
        <ul className="space-y-2 pt-1 text-sm font-medium text-[#1F1D1E]">
          {AUTHORIZED_ADMIN_EMAILS.map((email) => {
            const title = getAdminRoleTitle(email, true) || 'Administrator';
            return (
              <li
                key={email}
                className="rounded-xl bg-[#FCF9F7] border border-[#E8DFE0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <span>{email}</span>
                <span className="text-xs font-semibold text-[#C91852]">
                  {title}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-4 text-xs text-[#4E4649] space-y-1.5 leading-relaxed">
          <p className="font-semibold text-[#1F1D1E]">
            Security, MFA &amp; Future Staff Access Readiness
          </p>
          <p>
            • <strong>Admin 2-Step Verification (MFA):</strong> Both admin accounts sign in via Google. Keep Google 2-Step Verification enabled on both Google accounts (plus GitHub 2FA on repository maintainers).
          </p>
          <p>
            • <strong>Private Vault &amp; Access Boundaries:</strong> Internal kitchen notes stay isolated in <code className="bg-white px-1 rounded">/staffNotes</code>, payment verification requires manual Square/Venmo receipt matching, and no additional staff roles are active until explicitly added to Firestore rules.
          </p>
          <p>
            • <strong>Multi-Location Readiness:</strong> Current pickup windows and pop-up venues operate under one kitchen database. Expanding to separate kitchens later will add a <code className="bg-white px-1 rounded">locationId</code> partition on orders, inventory, and staff roles before granting new logins.
          </p>
        </div>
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
          Every time updates are deployed to{' '}
          <strong className="text-[#1F1D1E]">
            SimplyKatesKitchen/Kitchen-App
          </strong>
          , the service worker generates a fresh build hash. Installed apps on
          Android, Windows, and iOS automatically check for updates on launch,
          when returning to the foreground, and every 30 minutes, prompting
          users with an <strong>Update Now</strong> banner.
        </p>
        <div className="admin-command-banner rounded-2xl p-3.5 border border-[#EBC8D3]/25">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="admin-digital-bezel rounded-xl px-3.5 py-2.5">
              <p className="text-[11px] text-[#D6C5CB]">Current Version</p>
              <p className="admin-digital-digits text-sm font-bold text-[#F6B3C7] mt-1">
                v{version}
              </p>
            </div>
            <div className="admin-digital-bezel rounded-xl px-3.5 py-2.5">
              <p className="text-[11px] text-[#D6C5CB]">Base Path</p>
              <p className="admin-digital-digits text-sm font-bold text-[#C5DF9B] mt-1 truncate">
                {basePath}
              </p>
            </div>
            <div className="admin-digital-bezel rounded-xl px-3.5 py-2.5">
              <p className="text-[11px] text-[#D6C5CB]">Build Timestamp</p>
              <p className="admin-digital-digits text-sm font-bold text-[#FAF5F3] mt-1 truncate">
                {buildTime}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <PWAInstallButton />
          <AppUpdateCheckerButton />
        </div>
      </section>

      {/* External Configuration Reminders */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-2 text-sm text-[#625A5C]">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
          Production Hosting &amp; External Checklist
        </h3>
        <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
          <li>
            Primary production storefront runs at root on Cloudflare Workers:{' '}
            <strong className="text-[#1F1D1E]">https://simply-kates-kitchen.mynewline2025s.workers.dev/</strong>.
          </li>
          <li>
            Legacy GitHub Pages (<strong className="text-[#1F1D1E]">simplykateskitchen.github.io/Kitchen-App/</strong>) acts strictly as a forwarding mirror and unregisters old service workers after live Cloudflare uptime checks pass.
          </li>
          <li>
            After publishing major menu changes, trigger a Cloudflare production rebuild so static <code className="text-xs">/discover/</code> search pages and sitemaps stay fresh (the live app itself reads Firestore immediately).
          </li>
          <li>
            When Kate is ready to connect <strong className="text-[#1F1D1E]">simplykateskitchen.shop</strong>, attach the custom domain in Cloudflare, add it to Firebase Authorized Domains, and keep DNS untouched until ready.
          </li>
          <li>
            Square and Venmo remain manual checkout links until Kate explicitly completes Square Merchant OAuth authorization.
          </li>
        </ul>
      </section>
    </div>
  );
};
