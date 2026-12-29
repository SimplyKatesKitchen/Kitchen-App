import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents } from '../../lib/validation';
import type { AdminTabKey } from './AdminOverviewTab';

export type GaugeTone = 'berry' | 'sage' | 'rose' | 'charcoal';

const TONE_COLORS: Record<
  GaugeTone,
  { stroke: string; track: string; text: string; bar: string; darkText: string }
> = {
  berry: {
    stroke: '#C91852',
    track: '#F6DCE4',
    text: 'text-[#C91852]',
    bar: 'bg-[#C91852]',
    darkText: 'text-[#F6B3C7]',
  },
  sage: {
    stroke: '#4E632B',
    track: '#DCE5CE',
    text: 'text-[#4E632B]',
    bar: 'bg-[#4E632B]',
    darkText: 'text-[#C5DF9B]',
  },
  rose: {
    stroke: '#E05281',
    track: '#F9E5EB',
    text: 'text-[#A51141]',
    bar: 'bg-[#E05281]',
    darkText: 'text-[#FAD0DE]',
  },
  charcoal: {
    stroke: '#1B1718',
    track: '#E8DFE0',
    text: 'text-[#1B1718]',
    bar: 'bg-[#1B1718]',
    darkText: 'text-[#FAF5F3]',
  },
};

interface RadialGaugeProps {
  value: number;
  max: number;
  label: string;
  sublabel?: string;
  displayValue?: string;
  tone?: GaugeTone;
  dark?: boolean;
  size?: number;
  onClick?: () => void;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  max,
  label,
  sublabel,
  displayValue,
  tone = 'berry',
  dark = false,
  size = 96,
  onClick,
}) => {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;
  const palette = TONE_COLORS[tone];

  const inner = (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={dark ? 'rgba(255,255,255,0.12)' : palette.track}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={
              dark && tone === 'berry'
                ? '#F279A1'
                : dark && tone === 'sage'
                ? '#A9CC6F'
                : palette.stroke
            }
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`admin-digital-digits text-lg font-bold leading-none ${
              dark ? 'text-white' : 'text-[#1B1718]'
            }`}
          >
            {displayValue ?? `${pct}%`}
          </span>
        </div>
      </div>
      <p
        className={`mt-2.5 text-xs font-semibold leading-snug ${
          dark ? 'text-[#FAF5F3]' : 'text-[#1B1718]'
        }`}
      >
        {label}
      </p>
      {sublabel && (
        <p
          className={`mt-0.5 text-[11px] leading-snug ${
            dark ? 'text-[#C9B8BE]' : 'text-[#625A5C]'
          }`}
        >
          {sublabel}
        </p>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full rounded-2xl p-4 transition-colors text-center ${
          dark
            ? 'admin-digital-bezel hover:border-[#F6B3C7]/50'
            : 'admin-digital-card hover:border-[#C91852]/50'
        }`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      className={`rounded-2xl p-4 ${
        dark ? 'admin-digital-bezel' : 'admin-digital-card'
      }`}
    >
      {inner}
    </div>
  );
};

interface DigitalReadoutProps {
  label: string;
  value: string | number;
  detail?: string;
  tone?: GaugeTone;
  dark?: boolean;
  onClick?: () => void;
}

export const DigitalReadout: React.FC<DigitalReadoutProps> = ({
  label,
  value,
  detail,
  tone = 'berry',
  dark = true,
  onClick,
}) => {
  const palette = TONE_COLORS[tone];
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p
          className={`text-[11px] font-medium truncate ${
            dark ? 'text-[#D6C5CB]' : 'text-[#625A5C]'
          }`}
        >
          {label}
        </p>
        {onClick && (
          <ArrowRight
            className={`w-3.5 h-3.5 shrink-0 ${
              dark ? 'text-[#F6B3C7]' : 'text-[#C91852]'
            }`}
          />
        )}
      </div>
      <p
        className={`mt-1.5 admin-digital-digits text-2xl sm:text-3xl font-bold leading-none truncate ${
          dark ? palette.darkText : palette.text
        }`}
      >
        {value}
      </p>
      {detail && (
        <p
          className={`mt-1.5 text-[11px] leading-snug truncate ${
            dark ? 'text-[#AEA0A5]' : 'text-[#756A6D]'
          }`}
        >
          {detail}
        </p>
      )}
    </>
  );

  const classes = dark
    ? 'admin-digital-bezel rounded-2xl px-4 py-3.5 text-left transition-colors'
    : 'admin-digital-card rounded-2xl px-4 py-3.5 text-left transition-colors';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${classes} w-full hover:border-[#C91852]/60`}
      >
        {content}
      </button>
    );
  }

  return <div className={classes}>{content}</div>;
};

interface SegmentedMeterProps {
  label: string;
  value: number;
  max: number;
  valueLabel?: string;
  segments?: number;
  tone?: GaugeTone;
  dark?: boolean;
}

export const SegmentedMeter: React.FC<SegmentedMeterProps> = ({
  label,
  value,
  max,
  valueLabel,
  segments = 12,
  tone = 'berry',
  dark = false,
}) => {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const activeCount = Math.round(ratio * segments);
  const activeColor =
    dark && tone === 'berry'
      ? 'bg-[#F279A1]'
      : dark && tone === 'sage'
      ? 'bg-[#A9CC6F]'
      : TONE_COLORS[tone].bar;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span
          className={
            dark
              ? 'text-[#E6D6DA] font-medium'
              : 'text-[#4E4649] font-medium'
          }
        >
          {label}
        </span>
        <span
          className={`admin-digital-digits font-semibold ${
            dark ? 'text-white' : 'text-[#1B1718]'
          }`}
        >
          {valueLabel ?? `${value}/${max}`}
        </span>
      </div>
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {Array.from({ length: segments }).map((_, idx) => (
          <div
            key={idx}
            className={`h-2.5 rounded-sm transition-colors ${
              idx < activeCount
                ? activeColor
                : dark
                ? 'bg-white/10'
                : 'bg-[#F3E4E8]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export interface DigitalBarItem {
  label: string;
  value: number;
  displayValue: string;
  sublabel?: string;
  tone?: GaugeTone;
}

interface DigitalBarChartProps {
  title: string;
  subtitle?: string;
  items: DigitalBarItem[];
  emptyMessage?: string;
  dark?: boolean;
}

/**
 * Responsive digital column chart in Simply Kate's charcoal/berry/sage palette.
 */
export const DigitalBarChart: React.FC<DigitalBarChartProps> = ({
  title,
  subtitle,
  items,
  emptyMessage = 'Live bars appear automatically once records are logged.',
  dark = true,
}) => {
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  return (
    <section
      className={
        dark
          ? 'admin-command-banner rounded-3xl p-5 sm:p-6 text-white border border-[#EBC8D3]/25 space-y-4'
          : 'admin-digital-card rounded-3xl p-5 sm:p-6 space-y-4'
      }
    >
      <div>
        <h3
          className={`font-display text-2xl font-semibold ${
            dark ? 'text-white' : 'text-[#1B1718]'
          }`}
        >
          {title}
        </h3>
        {subtitle && (
          <p
            className={`text-xs mt-0.5 ${
              dark ? 'text-[#C9B8BE]' : 'text-[#625A5C]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <div
          className={`rounded-2xl p-6 text-center text-xs ${
            dark
              ? 'admin-digital-bezel text-[#C9B8BE]'
              : 'bg-[#FDF3F5] border border-[#EBC8D3] text-[#625A5C]'
          }`}
        >
          {emptyMessage}
        </div>
      ) : (
        <div
          className={`rounded-2xl p-4 sm:p-5 ${
            dark ? 'admin-digital-bezel' : 'bg-[#FAF4F6] border border-[#EBC8D3]/70'
          }`}
        >
          <div className="grid grid-flow-col auto-cols-fr items-end gap-2 sm:gap-3 h-44 pt-5">
            {items.map((item) => {
              const heightPct =
                item.value > 0
                  ? Math.max(12, Math.round((item.value / maxVal) * 100))
                  : 4;
              const tone = item.tone ?? 'berry';
              const barColor =
                dark && tone === 'berry'
                  ? 'bg-gradient-to-t from-[#C91852] to-[#F692B3]'
                  : dark && tone === 'sage'
                  ? 'bg-gradient-to-t from-[#4E632B] to-[#A9CC6F]'
                  : dark && tone === 'rose'
                  ? 'bg-gradient-to-t from-[#A51141] to-[#FAD0DE]'
                  : TONE_COLORS[tone].bar;

              return (
                <div
                  key={item.label}
                  className="h-full flex flex-col items-center justify-end gap-1.5 min-w-0"
                >
                  <span
                    className={`admin-digital-digits text-[10px] sm:text-[11px] font-semibold truncate max-w-full ${
                      dark ? 'text-[#F6B3C7]' : 'text-[#1B1718]'
                    }`}
                  >
                    {item.displayValue}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[44px] rounded-t-lg transition-all duration-500 ${barColor}`}
                      title={`${item.label}: ${item.displayValue}`}
                    />
                  </div>
                  <div className="text-center max-w-full">
                    <p
                      className={`text-[10px] font-semibold truncate ${
                        dark ? 'text-[#EFE4E8]' : 'text-[#3D3538]'
                      }`}
                    >
                      {item.label}
                    </p>
                    {item.sublabel && (
                      <p
                        className={`admin-digital-digits text-[9px] truncate ${
                          dark ? 'text-[#AFA0A5]' : 'text-[#7A6E72]'
                        }`}
                      >
                        {item.sublabel}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

interface PipelineStage {
  label: string;
  count: number;
  tone?: GaugeTone;
}

interface PipelineTrackerProps {
  title: string;
  subtitle?: string;
  stages: PipelineStage[];
  onAction?: () => void;
  actionLabel?: string;
  dark?: boolean;
}

const DARK_PIPELINE_DIGITS: Record<GaugeTone, string> = {
  berry: 'text-[#F26B9A]',
  sage: 'text-[#B3D67B]',
  rose: 'text-[#F6B7CB]',
  charcoal: 'text-[#FFF8FA]',
};

export const PipelineTracker: React.FC<PipelineTrackerProps> = ({
  title,
  subtitle,
  stages,
  onAction,
  actionLabel,
  dark = false,
}) => {
  const total = stages.reduce((sum, s) => sum + s.count, 0);

  return (
    <div
      className={
        dark
          ? 'cockpit-instrument rounded-2xl p-4 sm:p-5 space-y-4'
          : 'admin-digital-card rounded-3xl p-5 sm:p-6 space-y-4'
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3
            className={`font-display text-xl sm:text-2xl font-semibold ${
              dark ? 'text-[#FFF8FA]' : 'text-[#1B1718]'
            }`}
          >
            {title}
          </h3>
          {subtitle && (
            <p
              className={`text-xs mt-0.5 ${
                dark ? 'text-[#B9A6AE]' : 'text-[#625A5C]'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
        {onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className={`text-xs font-semibold inline-flex items-center gap-1 self-start sm:self-auto ${
              dark
                ? 'text-[#F26B9A] hover:text-[#FFF8FA]'
                : 'text-[#C91852] hover:text-[#A51141]'
            }`}
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Proportional bar */}
      <div
        className={`h-3 w-full rounded-full overflow-hidden flex ${
          dark ? 'bg-[#2C2327]' : 'bg-[#F5E6EA]'
        }`}
      >
        {total > 0 ? (
          stages.map((stage) => {
            if (stage.count <= 0) return null;
            const pct = (stage.count / total) * 100;
            const tone = stage.tone ?? 'berry';
            return (
              <div
                key={stage.label}
                style={{ width: `${pct}%` }}
                className={`${TONE_COLORS[tone].bar} h-full border-r ${
                  dark ? 'border-[#161213]/60' : 'border-white/40'
                } last:border-r-0 transition-all duration-500`}
                title={`${stage.label}: ${stage.count}`}
              />
            );
          })
        ) : (
          <div
            className={`w-full h-full ${dark ? 'bg-[#2C2327]' : 'bg-[#F5E6EA]'}`}
          />
        )}
      </div>

      {/* Stage digital tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {stages.map((stage) => {
          const share = total > 0 ? Math.round((stage.count / total) * 100) : 0;
          const tone = stage.tone ?? 'berry';
          return (
            <div
              key={stage.label}
              className={
                dark
                  ? 'rounded-xl bg-[#181316]/90 border border-[#3C2F35] px-3.5 py-3'
                  : 'rounded-2xl bg-[#FAF4F6] border border-[#EBC8D3]/70 px-3.5 py-3'
              }
            >
              <p
                className={`text-[11px] font-medium truncate ${
                  dark ? 'text-[#D6C5CB]' : 'text-[#625A5C]'
                }`}
              >
                {stage.label}
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span
                  className={`admin-digital-digits text-2xl font-bold ${
                    dark ? DARK_PIPELINE_DIGITS[tone] : TONE_COLORS[tone].text
                  }`}
                >
                  {stage.count}
                </span>
                <span
                  className={`admin-digital-digits text-[11px] ${
                    dark ? 'text-[#9F8B93]' : 'text-[#7A6E72]'
                  }`}
                >
                  {share}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AdminTabTelemetryStripProps {
  activeTab: AdminTabKey;
  onSelectTab: (tab: AdminTabKey) => void;
}

/**
 * Context-aware digital display, radial gauge, and segmented tracker strip
 * rendered consistently across every Admin Dashboard page in Simply Kate's palette.
 */
export const AdminTabTelemetryStrip: React.FC<AdminTabTelemetryStripProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const {
    siteConfig,
    menuItems,
    mealPrepPlans,
    events,
    orders,
    inquiries,
    subscriptions,
    giftCards,
    announcements,
    promoCodes,
    reviews,
    customers,
    mediaAssets,
    eventRsvps,
    affiliateGyms,
    gymMemberships,
    legacyAdminNotesCount,
    adminHealth,
  } = useAppData();

  if (activeTab === 'overview' || activeTab === 'messages' || activeTab === 'marketing') return null;

  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const paidOrders = validOrders.filter((o) => o.paymentStatus.startsWith('paid_'));
  const unpaidOrders = validOrders.filter((o) => o.paymentStatus === 'unpaid');
  const openOrders = validOrders.filter((o) => o.status !== 'completed');
  const promoOrders = validOrders.filter(
    (o) => Boolean(o.promoCode) || (o.discountCents || 0) > 0
  );
  const totalPromoSavingsCents = validOrders.reduce(
    (sum, o) => sum + (o.discountCents || 0),
    0
  );
  const popupPreordersCount = validOrders.filter(
    (o) => o.orderType === 'popup_preorder'
  ).length;

  const prepOrders = orders.filter(
    (o) =>
      (o.paymentStatus.startsWith('paid_') ||
        (o.paymentStatus === 'unpaid' &&
          o.subtotalCents === 0 &&
          !o.hasUnpricedItems &&
          !!o.promoId)) &&
      (o.status === 'confirmed' || o.status === 'preparing')
  );
  const prepDishes = prepOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const readyOrdersCount = orders.filter((o) => o.status === 'ready').length;

  const paidOrderRev = paidOrders.reduce((s, o) => s + (o.subtotalCents || 0), 0);
  const paidGiftCards = giftCards.filter((g) => g.paymentStatus.startsWith('paid_'));
  const paidGiftRev = paidGiftCards.reduce((s, g) => s + (g.amountCents || 0), 0);
  const outstandingGiftLiabilityCents = paidGiftCards
    .filter((g) => g.status === 'active')
    .reduce((s, g) => s + (g.balanceCents || 0), 0);
  const redeemedGiftValueCents = Math.max(
    0,
    paidGiftRev - outstandingGiftLiabilityCents
  );

  const paidCateringRev = inquiries.reduce((sum, inq) => {
    if (inq.paymentStatus === 'deposit_paid') return sum + (inq.depositAmountCents || 0);
    if (inq.paymentStatus?.startsWith('paid_')) return sum + (inq.quotedAmountCents || 0);
    return sum;
  }, 0);
  const quotedPipelineCents = inquiries
    .filter((inq) => inq.status !== 'archived' && (inq.quotedAmountCents || 0) > 0)
    .reduce((sum, inq) => sum + (inq.quotedAmountCents || 0), 0);

  const publishedMenu = menuItems.filter((m) => m.status === 'published');
  const availableMenu = publishedMenu.filter((m) => m.availability === 'available');
  const verifiedNutritionMenu = publishedMenu.filter((m) => m.nutrition?.verified);
  const publishedPlans = mealPrepPlans.filter((p) => p.status === 'published');
  const activeSubs = subscriptions.filter((s) => s.status === 'active');
  const requestedSubs = subscriptions.filter((s) => s.status === 'requested');
  const publishedEvents = events.filter((e) => e.status === 'published');
  const preorderEvents = publishedEvents.filter((e) => e.preorderEnabled);
  const totalRsvpGuests = eventRsvps.reduce((s, r) => s + (r.partySize || 1), 0);
  const openInquiries = inquiries.filter(
    (i) => i.status === 'new' || i.status === 'reviewed'
  );
  const paidInquiries = inquiries.filter(
    (i) =>
      i.paymentStatus === 'deposit_paid' ||
      Boolean(i.paymentStatus?.startsWith('paid_'))
  );
  const activeGifts = giftCards.filter((g) => g.status === 'active');
  const requestedGifts = giftCards.filter((g) => g.status === 'requested');
  const approvedReviews = reviews.filter((r) => r.status === 'approved');
  const pendingReviews = reviews.filter((r) => r.status === 'pending');
  const activePromos = promoCodes.filter((p) => p.active);
  const approvedGymMembers = gymMemberships.filter((m) => m.status === 'approved');
  const pendingGymMembers = gymMemberships.filter((m) => m.status === 'pending');
  const activeGymsConfigured = affiliateGyms.filter((g) => g.active).length;
  const liveAlerts = announcements.filter((a) => a.status === 'published');
  const smsOptIn = customers.filter((c) => c.preferredContact === 'sms' || c.phone);
  const menuOptIn = customers.filter((c) => c.notifications?.weeklyMenu);

  // Repeat buyers tracker
  const buyerOrderCounts = new Map<string, number>();
  validOrders.forEach((o) => {
    const emailKey = o.email.trim().toLowerCase();
    buyerOrderCounts.set(emailKey, (buyerOrderCounts.get(emailKey) || 0) + 1);
  });
  const repeatBuyersCount = Array.from(buyerOrderCounts.values()).filter(
    (c) => c >= 2
  ).length;

  const galleryMedia = mediaAssets.filter((m) => m.showInGallery !== false);
  const featuredMedia = mediaAssets.filter((m) => m.featured);

  const businessFields = [
    siteConfig.businessName,
    siteConfig.tagline,
    siteConfig.contactEmail,
    siteConfig.contactPhone,
    siteConfig.serviceArea,
    siteConfig.operatingHours,
    siteConfig.instagramUrl,
    siteConfig.stripePaymentLinkUrl,
    siteConfig.venmoUrl,
  ];
  const filledBusinessFields = businessFields.filter(
    (v) => typeof v === 'string' && v.trim().length > 0
  ).length;

  const healthEntries = Object.values(adminHealth);
  const healthyCollections = healthEntries.filter((h) => !h.error).length;

  type StripConfig = {
    gauge: { value: number; max: number; label: string; sublabel: string; tone: GaugeTone };
    readouts: Array<{ label: string; value: string | number; detail: string; tone: GaugeTone }>;
    meter: { label: string; value: number; max: number; valueLabel: string; tone: GaugeTone };
  };

  const configs: Record<Exclude<AdminTabKey, 'overview' | 'messages' | 'marketing'>, StripConfig> = {
    notifications: {
      gauge: {
        value: healthyCollections,
        max: Math.max(healthEntries.length, 1),
        label: 'Systems Online',
        sublabel: `${unpaidOrders.length} unpaid · ${pendingReviews.length} reviews`,
        tone: unpaidOrders.length > 0 ? 'berry' : 'sage',
      },
      readouts: [
        { label: 'Unpaid Open Orders', value: unpaidOrders.length, detail: 'Match Square / Venmo', tone: 'berry' },
        { label: 'Pending Reviews', value: pendingReviews.length, detail: `${approvedReviews.length} approved live`, tone: 'rose' },
        { label: 'Live Announcements', value: liveAlerts.length, detail: 'Customer alerts published', tone: 'sage' },
      ],
      meter: {
        label: 'Healthy Admin Collections',
        value: healthyCollections,
        max: Math.max(healthEntries.length, 1),
        valueLabel: `${healthyCollections}/${healthEntries.length} synced`,
        tone: 'sage',
      },
    },
    affiliates: {
      gauge: {
        value: activeGymsConfigured,
        max: 4,
        label: 'Partner Gyms Ready',
        sublabel: `${activeGymsConfigured} of 4 private codes active`,
        tone: activeGymsConfigured === 4 ? 'sage' : 'berry',
      },
      readouts: [
        { label: 'Pending Approvals', value: pendingGymMembers.length, detail: 'Awaiting membership check', tone: 'berry' },
        { label: 'Approved Members', value: approvedGymMembers.length, detail: 'Active online & pop-up perks', tone: 'sage' },
        { label: 'Total Requests', value: gymMemberships.length, detail: 'Across 4 partner gyms', tone: 'rose' },
      ],
      meter: {
        label: 'Verified Member Approval Progress',
        value: approvedGymMembers.length,
        max: Math.max(gymMemberships.length, 1),
        valueLabel: `${approvedGymMembers.length}/${gymMemberships.length} approved`,
        tone: 'sage',
      },
    },
    orders: {
      gauge: {
        value: paidOrders.length,
        max: Math.max(validOrders.length, 1),
        label: 'Verified Paid',
        sublabel: `${paidOrders.length} of ${validOrders.length} active`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Open Orders', value: openOrders.length, detail: `${orders.length} loaded total`, tone: 'berry' },
        { label: 'Awaiting Verify', value: unpaidOrders.length, detail: 'Match Square / Venmo', tone: 'rose' },
        { label: 'Paid Order Total', value: formatCurrencyCents(paidOrderRev), detail: 'Verified receipts', tone: 'sage' },
      ],
      meter: {
        label: 'Fulfillment Progress (Ready & Completed)',
        value: validOrders.filter((o) => o.status === 'ready' || o.status === 'completed').length,
        max: Math.max(validOrders.length, 1),
        valueLabel: `${validOrders.filter((o) => o.status === 'ready' || o.status === 'completed').length}/${validOrders.length}`,
        tone: 'berry',
      },
    },
    prep: {
      gauge: {
        value: readyOrdersCount,
        max: Math.max(prepOrders.length + readyOrdersCount, 1),
        label: 'Batch Ready',
        sublabel: `${readyOrdersCount} ready · ${prepOrders.length} cooking`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Dishes to Cook', value: prepDishes, detail: 'Paid confirmed/prep', tone: 'berry' },
        { label: 'Active Tickets', value: prepOrders.length, detail: 'In kitchen queue', tone: 'rose' },
        { label: 'Ready for Pickup', value: readyOrdersCount, detail: 'Packed & waiting', tone: 'sage' },
      ],
      meter: {
        label: 'Paid Queue vs Open Orders',
        value: prepOrders.length,
        max: Math.max(openOrders.length, 1),
        valueLabel: `${prepOrders.length}/${openOrders.length} queued`,
        tone: 'berry',
      },
    },
    alerts: {
      gauge: {
        value: menuOptIn.length,
        max: Math.max(customers.length, 1),
        label: 'Alert Opt-In',
        sublabel: `${menuOptIn.length} of ${customers.length} profiles`,
        tone: 'berry',
      },
      readouts: [
        { label: 'Live Banners', value: liveAlerts.length, detail: `${announcements.length} total alerts`, tone: 'berry' },
        { label: 'SMS Reachable', value: smsOptIn.length, detail: 'Phone / SMS saved', tone: 'sage' },
        { label: 'Registered Profiles', value: customers.length, detail: 'Audience directory', tone: 'rose' },
      ],
      meter: {
        label: 'Published Announcement Ratio',
        value: liveAlerts.length,
        max: Math.max(announcements.length, 1),
        valueLabel: `${liveAlerts.length}/${announcements.length} live`,
        tone: 'sage',
      },
    },
    promos: {
      gauge: {
        value: approvedReviews.length,
        max: Math.max(reviews.length, 1),
        label: 'Reviews Live',
        sublabel: `${pendingReviews.length} pending approval`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Active Promos', value: activePromos.length, detail: `${promoOrders.length} orders discounted`, tone: 'berry' },
        { label: 'Promo Savings', value: formatCurrencyCents(totalPromoSavingsCents), detail: 'Total discounts honored', tone: 'rose' },
        { label: 'Pending Reviews', value: pendingReviews.length, detail: `${approvedReviews.length} approved live`, tone: 'sage' },
      ],
      meter: {
        label: 'Orders Using Promo Codes',
        value: promoOrders.length,
        max: Math.max(validOrders.length, 1),
        valueLabel: `${promoOrders.length}/${validOrders.length} orders`,
        tone: 'berry',
      },
    },
    visitors: {
      gauge: {
        value: publishedMenu.length + publishedEvents.length,
        max: Math.max(menuItems.length + events.length, 1),
        label: 'Live Catalog',
        sublabel: 'Published storefront items',
        tone: 'berry',
      },
      readouts: [
        { label: 'Storefront Ordering', value: siteConfig.orderingEnabled ? 'OPEN' : 'PAUSED', detail: 'Live checkout state', tone: siteConfig.orderingEnabled ? 'sage' : 'rose' },
        { label: 'RSVP Guests', value: totalRsvpGuests, detail: `${eventRsvps.length} event RSVPs`, tone: 'berry' },
        { label: 'Registered Users', value: customers.length, detail: `${repeatBuyersCount} repeat buyers`, tone: 'rose' },
      ],
      meter: {
        label: 'Healthy Admin Collections',
        value: healthyCollections,
        max: Math.max(healthEntries.length, 1),
        valueLabel: `${healthyCollections}/${healthEntries.length} online`,
        tone: 'sage',
      },
    },
    operations: {
      gauge: {
        value: paidOrders.length,
        max: Math.max(validOrders.length, 1),
        label: 'Cycle Paid Rate',
        sublabel: `${prepDishes} dishes in prep`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Ordering Status', value: siteConfig.orderingEnabled ? 'OPEN' : 'PAUSED', detail: 'Storefront checkout', tone: siteConfig.orderingEnabled ? 'sage' : 'rose' },
        { label: 'Kitchen Queue', value: prepDishes, detail: `${prepOrders.length} active tickets`, tone: 'berry' },
        { label: 'Open Orders', value: openOrders.length, detail: `${unpaidOrders.length} awaiting verify`, tone: 'rose' },
      ],
      meter: {
        label: 'Available Published Dishes',
        value: availableMenu.length,
        max: Math.max(publishedMenu.length, 1),
        valueLabel: `${availableMenu.length}/${publishedMenu.length} in stock`,
        tone: 'berry',
      },
    },
    insights: {
      gauge: {
        value: paidOrders.length,
        max: Math.max(validOrders.length, 1),
        label: 'Collection Rate',
        sublabel: `${paidOrders.length}/${validOrders.length} orders paid`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Paid Orders', value: formatCurrencyCents(paidOrderRev), detail: `${paidOrders.length} verified`, tone: 'berry' },
        { label: 'Gift Card Sales', value: formatCurrencyCents(paidGiftRev), detail: `${formatCurrencyCents(outstandingGiftLiabilityCents)} open balance`, tone: 'rose' },
        { label: 'Paid Catering', value: formatCurrencyCents(paidCateringRev), detail: `${formatCurrencyCents(quotedPipelineCents)} quoted`, tone: 'sage' },
      ],
      meter: {
        label: 'Combined Cashflow — Orders Share',
        value: paidOrderRev,
        max: Math.max(paidOrderRev + paidGiftRev + paidCateringRev, 1),
        valueLabel: formatCurrencyCents(paidOrderRev + paidGiftRev + paidCateringRev),
        tone: 'berry',
      },
    },
    menu: {
      gauge: {
        value: publishedMenu.length,
        max: Math.max(menuItems.length, 1),
        label: 'Published Menu',
        sublabel: `${menuItems.length - publishedMenu.length} drafts`,
        tone: 'berry',
      },
      readouts: [
        { label: 'Live Dishes', value: publishedMenu.length, detail: `${menuItems.length} total catalog`, tone: 'berry' },
        { label: 'In Stock', value: availableMenu.length, detail: 'Ready to order', tone: 'sage' },
        { label: 'Verified Macros', value: verifiedNutritionMenu.length, detail: `of ${publishedMenu.length} live dishes`, tone: 'rose' },
      ],
      meter: {
        label: 'Nutrition Verified Coverage (Live Menu)',
        value: verifiedNutritionMenu.length,
        max: Math.max(publishedMenu.length, 1),
        valueLabel: `${verifiedNutritionMenu.length}/${publishedMenu.length} verified`,
        tone: 'sage',
      },
    },
    plans: {
      gauge: {
        value: activeSubs.length,
        max: Math.max(subscriptions.length, 1),
        label: 'Active Plans',
        sublabel: `${requestedSubs.length} new requests`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Published Plans', value: publishedPlans.length, detail: `${mealPrepPlans.length} configured`, tone: 'berry' },
        { label: 'Active Members', value: activeSubs.length, detail: 'Confirmed schedules', tone: 'sage' },
        { label: 'New Requests', value: requestedSubs.length, detail: 'Awaiting follow-up', tone: 'rose' },
      ],
      meter: {
        label: 'Published Meal Prep Tiers',
        value: publishedPlans.length,
        max: Math.max(mealPrepPlans.length, 1),
        valueLabel: `${publishedPlans.length}/${mealPrepPlans.length} live`,
        tone: 'berry',
      },
    },
    events: {
      gauge: {
        value: preorderEvents.length,
        max: Math.max(publishedEvents.length, 1),
        label: 'Preorder Ready',
        sublabel: `${publishedEvents.length} published dates`,
        tone: 'berry',
      },
      readouts: [
        { label: 'Published Events', value: publishedEvents.length, detail: `${preorderEvents.length} with preorders`, tone: 'berry' },
        { label: 'RSVP Headcount', value: totalRsvpGuests, detail: `${eventRsvps.length} RSVP entries`, tone: 'sage' },
        { label: 'Pop-Up Preorders', value: popupPreordersCount, detail: 'Event-linked orders', tone: 'rose' },
      ],
      meter: {
        label: 'Published Event Schedule',
        value: publishedEvents.length,
        max: Math.max(events.length, 1),
        valueLabel: `${publishedEvents.length}/${events.length} live`,
        tone: 'sage',
      },
    },
    inquiries: {
      gauge: {
        value: paidInquiries.length,
        max: Math.max(inquiries.length, 1),
        label: 'Booked & Paid',
        sublabel: `${openInquiries.length} open leads`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Open Inquiries', value: openInquiries.length, detail: `${inquiries.length} total leads`, tone: 'berry' },
        { label: 'Quoted Pipeline', value: formatCurrencyCents(quotedPipelineCents), detail: 'Active event quotes', tone: 'rose' },
        { label: 'Catering Collected', value: formatCurrencyCents(paidCateringRev), detail: 'Deposits + paid full', tone: 'sage' },
      ],
      meter: {
        label: 'Catering Revenue Collected vs Quoted Pipeline',
        value: paidCateringRev,
        max: Math.max(quotedPipelineCents, paidCateringRev, 1),
        valueLabel: `${formatCurrencyCents(paidCateringRev)} / ${formatCurrencyCents(Math.max(quotedPipelineCents, paidCateringRev))}`,
        tone: 'berry',
      },
    },
    rewards: {
      gauge: {
        value: redeemedGiftValueCents,
        max: Math.max(paidGiftRev, 1),
        label: 'Cards Redeemed',
        sublabel: `${activeGifts.length} active · ${requestedGifts.length} pending`,
        tone: 'berry',
      },
      readouts: [
        { label: 'Gift Card Sales', value: formatCurrencyCents(paidGiftRev), detail: `${paidGiftCards.length} paid cards`, tone: 'berry' },
        { label: 'Open Liability', value: formatCurrencyCents(outstandingGiftLiabilityCents), detail: 'Unredeemed balances', tone: 'rose' },
        { label: 'Redeemed Value', value: formatCurrencyCents(redeemedGiftValueCents), detail: `${requestedGifts.length} new requests`, tone: 'sage' },
      ],
      meter: {
        label: 'Gift Card Redemption Progress',
        value: redeemedGiftValueCents,
        max: Math.max(paidGiftRev, 1),
        valueLabel: `${formatCurrencyCents(redeemedGiftValueCents)} / ${formatCurrencyCents(paidGiftRev)}`,
        tone: 'sage',
      },
    },
    customers: {
      gauge: {
        value: repeatBuyersCount,
        max: Math.max(buyerOrderCounts.size, 1),
        label: 'Repeat Buyers',
        sublabel: `${repeatBuyersCount} of ${buyerOrderCounts.size} buyers`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Total Customers', value: customers.length, detail: 'Verified profiles', tone: 'berry' },
        { label: 'SMS / Phone Saved', value: smsOptIn.length, detail: 'Direct text ready', tone: 'sage' },
        { label: 'Weekly Alerts On', value: menuOptIn.length, detail: 'Notification opt-in', tone: 'rose' },
      ],
      meter: {
        label: 'Contact Readiness (SMS / Phone)',
        value: smsOptIn.length,
        max: Math.max(customers.length, 1),
        valueLabel: `${smsOptIn.length}/${customers.length} reachable`,
        tone: 'berry',
      },
    },
    business: {
      gauge: {
        value: filledBusinessFields,
        max: businessFields.length,
        label: 'Profile Complete',
        sublabel: `${filledBusinessFields} of ${businessFields.length} fields`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Square Link', value: siteConfig.stripePaymentLinkUrl ? 'LIVE' : 'UNSET', detail: 'Card checkout', tone: siteConfig.stripePaymentLinkUrl ? 'sage' : 'rose' },
        { label: 'Venmo Link', value: siteConfig.venmoUrl ? 'LIVE' : 'UNSET', detail: 'Tagged purchase', tone: siteConfig.venmoUrl ? 'sage' : 'rose' },
        { label: 'Instagram', value: siteConfig.instagramHandle || 'UNSET', detail: 'Storefront social', tone: 'berry' },
      ],
      meter: {
        label: 'Storefront Profile Readiness',
        value: filledBusinessFields,
        max: businessFields.length,
        valueLabel: `${Math.round((filledBusinessFields / businessFields.length) * 100)}%`,
        tone: 'berry',
      },
    },
    media: {
      gauge: {
        value: galleryMedia.length,
        max: Math.max(mediaAssets.length, 1),
        label: 'In Gallery',
        sublabel: `${featuredMedia.length} featured`,
        tone: 'berry',
      },
      readouts: [
        { label: 'Custom Uploads', value: mediaAssets.length, detail: 'Saved in library', tone: 'berry' },
        { label: 'Visible in Gallery', value: galleryMedia.length, detail: 'Public gallery feed', tone: 'sage' },
        { label: 'Hidden Built-Ins', value: siteConfig.hiddenMediaKeys?.length || 0, detail: 'Restorable anytime', tone: 'rose' },
      ],
      meter: {
        label: 'Gallery Visibility Share',
        value: galleryMedia.length,
        max: Math.max(mediaAssets.length, 1),
        valueLabel: `${galleryMedia.length}/${mediaAssets.length} public`,
        tone: 'sage',
      },
    },
    settings: {
      gauge: {
        value: healthyCollections,
        max: Math.max(healthEntries.length, 1),
        label: 'Data Health',
        sublabel: `${healthyCollections}/${healthEntries.length} collections OK`,
        tone: 'sage',
      },
      readouts: [
        { label: 'Online Ordering', value: siteConfig.orderingEnabled ? 'OPEN' : 'PAUSED', detail: 'Storefront toggle', tone: siteConfig.orderingEnabled ? 'sage' : 'rose' },
        { label: 'Ask Kate AI', value: siteConfig.askKateEnabled ? 'LIVE' : 'HIDDEN', detail: 'Customer helper', tone: siteConfig.askKateEnabled ? 'berry' : 'rose' },
        { label: 'Legacy Notes', value: legacyAdminNotesCount, detail: legacyAdminNotesCount > 0 ? 'Migrate on Overview' : 'Vault clean', tone: legacyAdminNotesCount > 0 ? 'rose' : 'sage' },
      ],
      meter: {
        label: 'System Readiness (Ordering, AI, Square, Venmo)',
        value: [
          siteConfig.orderingEnabled,
          siteConfig.askKateEnabled,
          Boolean(siteConfig.stripePaymentLinkUrl),
          Boolean(siteConfig.venmoUrl),
        ].filter(Boolean).length,
        max: 4,
        valueLabel: `${[
          siteConfig.orderingEnabled,
          siteConfig.askKateEnabled,
          Boolean(siteConfig.stripePaymentLinkUrl),
          Boolean(siteConfig.venmoUrl),
        ].filter(Boolean).length}/4 active`,
        tone: 'berry',
      },
    },
  };

  const cfg = configs[activeTab];
  if (!cfg) return null;

  return (
    <section
      aria-label="Live tab telemetry"
      className="mb-7 admin-command-banner rounded-3xl p-4 sm:p-5 text-white border border-[#EBC8D3]/25"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-3 flex justify-center">
          <div className="w-full max-w-[200px]">
            <RadialGauge
              value={cfg.gauge.value}
              max={cfg.gauge.max}
              label={cfg.gauge.label}
              sublabel={cfg.gauge.sublabel}
              tone={cfg.gauge.tone}
              dark
              size={88}
            />
          </div>
        </div>

        <div className="lg:col-span-9 space-y-3.5 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {cfg.readouts.map((r) => (
              <DigitalReadout
                key={r.label}
                label={r.label}
                value={r.value}
                detail={r.detail}
                tone={r.tone}
                dark
                onClick={
                  activeTab === 'settings' &&
                  r.label === 'Legacy Notes' &&
                  legacyAdminNotesCount > 0
                    ? () => onSelectTab('overview')
                    : undefined
                }
              />
            ))}
          </div>

          <div className="admin-digital-bezel rounded-2xl px-4 py-3">
            <SegmentedMeter
              label={cfg.meter.label}
              value={cfg.meter.value}
              max={cfg.meter.max}
              valueLabel={cfg.meter.valueLabel}
              tone={cfg.meter.tone}
              dark
              segments={14}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
