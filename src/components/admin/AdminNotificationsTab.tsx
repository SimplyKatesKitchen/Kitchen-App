import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Copy,
  Mail,
  Megaphone,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import {
  fetchAdminPushSubscriptions,
  fetchVapidStatus,
  sendAdminPushNotification,
} from '../../lib/webPush';
import type {
  Announcement,
  AnnouncementActionRoute,
  AnnouncementCategory,
  NotificationPrefs,
  PublishStatus,
  PushSubscriptionRecord,
  PushTopicKey,
  RoutePath,
} from '../../types';
import { DigitalReadout } from './AdminTelemetryKit';

const CATEGORY_OPTIONS: Array<{
  value: AnnouncementCategory;
  label: string;
  prefKey: keyof NotificationPrefs;
}> = [
  { value: 'weekly_menu', label: 'Weekly Menu Drop', prefKey: 'weeklyMenu' },
  { value: 'popup_event', label: 'Pop-Up Event Alert', prefKey: 'popupEvents' },
  { value: 'meal_prep', label: 'Meal Prep Update', prefKey: 'mealPrepUpdates' },
  { value: 'promotion', label: 'Special / Promo', prefKey: 'promotions' },
];

const ROUTE_OPTIONS: Array<{ value: AnnouncementActionRoute; label: string }> = [
  { value: 'none', label: 'No button link' },
  { value: 'menu', label: 'Weekly Menu' },
  { value: 'events', label: 'Pop-Up Events' },
  { value: 'meal-prep', label: 'Meal Prep Plans' },
  { value: 'catering', label: 'Catering' },
  { value: 'gallery', label: 'Photo Gallery' },
  { value: 'gift-cards', label: 'Gift Cards' },
];

interface FormState {
  title: string;
  message: string;
  category: AnnouncementCategory;
  actionRoute: AnnouncementActionRoute;
  pinned: boolean;
  status: PublishStatus;
}

const EMPTY_FORM: FormState = {
  title: '',
  message: '',
  category: 'weekly_menu',
  actionRoute: 'menu',
  pinned: true,
  status: 'published',
};

export const AdminNotificationsTab: React.FC = () => {
  const { user } = useAuth();
  const {
    announcements,
    customers,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
  } = useAppData();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [alsoPushAnnouncement, setAlsoPushAnnouncement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Web Push Broadcast state
  const [pushSubs, setPushSubs] = useState<PushSubscriptionRecord[]>([]);
  const [pushLoading, setPushLoading] = useState(true);
  const [pushServerReady, setPushServerReady] = useState<boolean | null>(null);
  const [pushPreviewMode, setPushPreviewMode] = useState(false);
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushTopic, setPushTopic] = useState<PushTopicKey>('announcements');
  const [pushRoute, setPushRoute] = useState<RoutePath>('menu');
  const [pushAudience, setPushAudience] = useState<'all' | 'customer' | 'admin'>('all');
  const [pushSending, setPushSending] = useState(false);

  const loadPushState = useCallback(async (forceKeyRefresh = false) => {
    setPushLoading(true);
    try {
      const [vapid, subs] = await Promise.all([
        fetchVapidStatus(forceKeyRefresh),
        fetchAdminPushSubscriptions(),
      ]);
      setPushServerReady(vapid.configured);
      setPushPreviewMode(Boolean(vapid.previewMode));
      setPushSubs(subs);
    } finally {
      setPushLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPushState(false);
  }, [loadPushState]);

  const matchedPushDevices = useMemo(() => {
    return pushSubs.filter((s) => {
      if (pushAudience !== 'all' && s.userRole !== pushAudience) return false;
      return Boolean(s.topics?.[pushTopic]);
    });
  }, [pushSubs, pushAudience, pushTopic]);

  const myDeviceCount = useMemo(
    () => (user?.uid ? pushSubs.filter((s) => s.userId === user.uid).length : 0),
    [pushSubs, user?.uid]
  );

  const [segment, setSegment] = useState<keyof NotificationPrefs>('weeklyMenu');
  const [draftSubject, setDraftSubject] = useState("Fresh from Simply Kate's Kitchen");
  const [draftBody, setDraftBody] = useState(
    "Hi there!\n\nOur fresh kitchen update is now live in the Simply Kate's app. Check out the latest weekly menu and upcoming pop-up stops!\n\nWith intention,\nSimply Kate's"
  );

  const audience = useMemo(() => {
    const matched = customers.filter((c) => {

      return Boolean(c.notifications?.[segment]);
    });
    const emails = Array.from(
      new Set(
        matched
          .filter(c => c.preferredContact === 'email').map((c) => c.email.trim())
          .filter((e) => e.includes('@'))
      )
    );
    const phones = Array.from(
      new Set(
        matched
          .filter(c => c.preferredContact === 'sms').map((c) => (c.phone || '').trim())
          .filter((p) => p.length >= 7)
      )
    );
    return { matched, emails, phones };
  }, [customers, segment]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!form.title.trim() || !form.message.trim()) {
      setError('Please enter both a headline and message for the alert.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(),
        message: form.message.trim(),
        category: form.category,
        actionRoute: form.actionRoute,
        pinned: form.pinned,
        status: form.status,
      };
      if (editingId) {
        await updateAnnouncement(editingId, payload);
        setFeedback('Announcement updated.');
      } else {
        await createAnnouncement(payload);
        if (alsoPushAnnouncement && form.status === 'published') {
          const pushRes = await sendAdminPushNotification({
            title: payload.title,
            body: payload.message,
            route: payload.actionRoute === 'none' ? 'notifications' : payload.actionRoute,
            topic: 'announcements',
            tag: `sk-alert-${payload.category}`,
          });
          if (pushRes.error) {
            setFeedback(`Announcement published live. Push note: ${pushRes.error}`);
          } else {
            setFeedback(
              `Announcement published live and pushed to ${pushRes.sent} device${pushRes.sent === 1 ? '' : 's'}.`
            );
          }
          void loadPushState(false);
        } else {
          setFeedback(
            form.status === 'published'
              ? 'Announcement published live to customers.'
              : 'Draft announcement saved.'
          );
        }
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      setAlsoPushAnnouncement(false);
    } catch {
      setError('Could not save announcement. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendTestPush = async () => {
    if (!user?.uid) return;
    setError(null);
    setFeedback(null);
    setPushSending(true);
    try {
      const res = await sendAdminPushNotification({
        title: "Simply Kate's Test Alert",
        body: 'Background push notifications are live on your device!',
        route: 'notifications',
        tag: 'sk-test-push',
        targetUids: [user.uid],
        ignoreTopicOptIn: true,
        urgency: 'high',
      });
      if (res.error) {
        setError(res.error);
      } else if (res.targeted === 0) {
        setError(
          'Your current device is not subscribed yet. Open My Account or Notification Center and tap "Enable Push Notifications" first.'
        );
      } else {
        setFeedback(
          `Test push sent to ${res.sent} of your ${res.targeted} device${res.targeted === 1 ? '' : 's'}.`
        );
        if (res.pruned > 0) void loadPushState(false);
      }
    } finally {
      setPushSending(false);
    }
  };

  const handleSendPushBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (!pushTitle.trim() || !pushBody.trim()) {
      setError('Enter both a push headline and message body.');
      return;
    }
    setPushSending(true);
    try {
      const res = await sendAdminPushNotification({
        title: pushTitle.trim(),
        body: pushBody.trim(),
        route: pushRoute,
        topic: pushTopic,
        targetRole: pushAudience,
        tag: `sk-broadcast-${pushTopic}`,
      });
      if (res.error) {
        setError(res.error);
      } else if (res.targeted === 0) {
        setError('No subscribed devices match this audience and topic yet.');
      } else {
        setFeedback(
          `Push delivered to ${res.sent}/${res.targeted} device${res.targeted === 1 ? '' : 's'}${
            res.pruned > 0 ? ` (${res.pruned} expired cleaned up)` : ''
          }.`
        );
        setPushTitle('');
        setPushBody('');
        if (res.pruned > 0) void loadPushState(false);
      }
    } finally {
      setPushSending(false);
    }
  };

  const handleEdit = (item: Announcement) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      message: item.message,
      category: item.category,
      actionRoute: item.actionRoute,
      pinned: item.pinned,
      status: item.status,
    });
    setFeedback(null);
    setError(null);
  };

  const handleCopyText = async (text: string, label: string) => {
    setError(null);
    if (!text) {
      setError(`No ${label.toLowerCase()} available for this audience segment.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`Copied ${label} to clipboard.`);
    } catch {
      setError('Clipboard access was blocked by your browser.');
    }
  };

  const mailtoHref = useMemo(() => {
    if (audience.emails.length === 0) return '';
    const params = new URLSearchParams({
      bcc: audience.emails.join(','),
      subject: draftSubject.trim() || "Simply Kate's Update",
      body: draftBody.trim(),
    });
    return `mailto:?${params.toString()}`;
  }, [audience.emails, draftSubject, draftBody]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Kitchen Alerts, Email &amp; SMS Broadcasts
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Publish live in-app announcements and prepare segmented email or SMS
          lists matched to each customer&apos;s notification preferences.
        </p>
      </div>

      {feedback && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
        >
          {error}
        </div>
      )}

      {/* Real Background Device Push Broadcast Center */}
      <p className="text-sm text-[#84223F] bg-[#FDF3F5] p-4 rounded-2xl">For AI drafts, audience targeting and tracked campaigns, open Marketing Center in the admin tabs. Quick sends here are separate.</p>
      <section className="bg-white border border-[#EBC8D3] rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <BellRing className="w-5 h-5 text-[#C91852] shrink-0 mt-0.5" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
                  Device Push Notifications
                </h3>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    pushServerReady
                      ? 'bg-[#EEF2E6] text-[#3C4D20] border border-[#CBD6B6]'
                      : 'bg-[#FDF3F5] text-[#A51141] border border-[#EBC8D3]'
                  }`}
                >
                  {pushServerReady === null
                    ? 'Checking server…'
                    : pushServerReady
                      ? 'Push Server Ready'
                      : pushPreviewMode
                        ? 'Preview Mode · Live Push on Cloudflare'
                        : 'Push Service Offline'}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#625A5C]">
                Send instant lock-screen push notifications to opted-in Android,
                Desktop, and installed iPhone/iPad devices at $0 cost.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={pushLoading}
              onClick={() => void loadPushState(true)}
              className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] bg-[#FCF9F7] text-xs font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#C91852] ${pushLoading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              disabled={pushSending || pushServerReady === false}
              onClick={() => void handleSendTestPush()}
              className="min-h-[38px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Test My Device ({myDeviceCount})</span>
            </button>
          </div>
        </div>

        <div className="admin-command-banner rounded-2xl p-3.5 sm:p-4 text-white border border-[#EBC8D3]/25">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <DigitalReadout
              label="Total Subscribed Devices"
              value={pushSubs.length}
              detail="Active browser endpoints"
              tone="rose"
              dark
            />
            <DigitalReadout
              label="Matching This Broadcast"
              value={matchedPushDevices.length}
              detail="Filtered by audience & topic"
              tone="berry"
              dark
            />
            <DigitalReadout
              label="Order Alert Opt-Ins"
              value={pushSubs.filter((s) => s.topics?.orders).length}
              detail="Auto-notified on status updates"
              tone="sage"
              dark
            />
          </div>
        </div>

        <form onSubmit={handleSendPushBroadcast} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Topic Filter
              </label>
              <select
                value={pushTopic}
                onChange={(e) => setPushTopic(e.target.value as PushTopicKey)}
                className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
              >
                <option value="announcements">Weekly Menu &amp; Kitchen Drops</option>
                <option value="orders">Order &amp; Pickup Updates</option>
                <option value="messages">Direct Messages</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Audience
              </label>
              <select
                value={pushAudience}
                onChange={(e) =>
                  setPushAudience(e.target.value as 'all' | 'customer' | 'admin')
                }
                className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
              >
                <option value="all">All Subscribed Devices</option>
                <option value="customer">Customers Only</option>
                <option value="admin">Admins Only</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Open Page on Tap
              </label>
              <select
                value={pushRoute}
                onChange={(e) => setPushRoute(e.target.value as RoutePath)}
                className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
              >
                <option value="menu">Weekly Menu</option>
                <option value="events">Pop-Up Events</option>
                <option value="notifications">Notification Center</option>
                <option value="meal-prep">Meal Prep Plans</option>
                <option value="account">My Account</option>
                <option value="gift-cards">Gift Cards</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Notification Headline *
              </label>
              <input
                type="text"
                maxLength={80}
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                placeholder="e.g., Fresh Weekly Menu Just Dropped!"
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Lock-Screen Message *
              </label>
              <input
                type="text"
                maxLength={240}
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                placeholder="Order your bowls & wraps before Sunday cutoff…"
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[#625A5C]">
              Order status updates &amp; admin DM replies also push automatically to opted-in devices.
            </p>
            <button
              type="submit"
              disabled={pushSending || pushServerReady === false}
              className="min-h-[42px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {pushSending
                  ? 'Sending Push…'
                  : `Send Push (${matchedPushDevices.length})`}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Create / Edit Announcement */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[#C91852]" />
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              {editingId ? 'Edit In-App Announcement' : 'Publish In-App Announcement'}
            </h3>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="text-xs font-semibold text-[#625A5C] hover:text-[#1F1D1E]"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                Headline *
              </label>
              <input
                type="text"
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., This Week's Menu Is Live!"
                className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      category: e.target.value as AnnouncementCategory,
                    }))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                  Action Button
                </label>
                <select
                  value={form.actionRoute}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      actionRoute: e.target.value as AnnouncementActionRoute,
                    }))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
                >
                  {ROUTE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Message *
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              placeholder="Share pickup deadlines, pop-up stops, or fresh weekly menu highlights…"
              className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1F1D1E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.pinned}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, pinned: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#C91852]"
                />
                <span>Pin as top-of-app banner</span>
              </label>

              {!editingId && form.status === 'published' && pushServerReady && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#C91852] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoPushAnnouncement}
                    onChange={(e) => setAlsoPushAnnouncement(e.target.checked)}
                    className="w-4 h-4 accent-[#C91852]"
                  />
                  <span>Also send device push alert</span>
                </label>
              )}

              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as PublishStatus,
                  }))
                }
                aria-label="Announcement status"
                className="min-h-[36px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-xs font-semibold"
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{editingId ? 'Save Changes' : 'Publish Alert'}</span>
            </button>
          </div>
        </form>

        {/* Existing Announcements List */}
        {announcements.length > 0 && (
          <div className="pt-5 border-t border-[#E8DFE0] space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#8F8588]">
              Existing Announcements ({announcements.length})
            </h4>
            {announcements.map((item) => {
              const catLabel =
                CATEGORY_OPTIONS.find((c) => c.value === item.category)?.label ||
                item.category;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1F1D1E]">
                        {item.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          item.status === 'published'
                            ? 'bg-[#EEF2E6] text-[#3C4D20]'
                            : 'bg-[#E8DFE0] text-[#5C5255]'
                        }`}
                      >
                        {item.status === 'published' ? 'Live' : 'Draft'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#FDF3F5] text-[#C91852] text-[10px] font-semibold">
                        {catLabel}
                      </span>
                      {item.pinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1B1718] text-white text-[10px] font-semibold">
                          <Pin className="w-2.5 h-2.5" />
                          Banner
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5C5255] leading-relaxed">
                      {item.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateAnnouncement(item.id, {
                          status:
                            item.status === 'published' ? 'draft' : 'published',
                        })
                      }
                      className="min-h-[34px] px-3 rounded-full border border-[#E8DFE0] bg-white text-[11px] font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5]"
                    >
                      {item.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full border border-[#E8DFE0] bg-white text-[#5C5255] hover:text-[#1F1D1E]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAnnouncement(item.id);
                        setFeedback(`Deleted "${item.title}".`);
                      }}
                      aria-label={`Delete ${item.title}`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#C91852] hover:bg-[#FDF3F5]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Segmented Email & SMS Audience Broadcast */}
      <section className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-5">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Segmented Email &amp; SMS Broadcast Helper
          </h3>
          <p className="mt-1 text-xs text-[#625A5C]">
            Filter opted-in customer accounts by preference, then open a pre-filled
            BCC email draft or copy SMS numbers for your phone or texting app.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'weeklyMenu', label: 'Weekly Menu Opt-Ins' },
            { key: 'popupEvents', label: 'Pop-Up Event Opt-Ins' },
            { key: 'mealPrepUpdates', label: 'Meal Prep Opt-Ins' },
            { key: 'promotions', label: 'Promotions Opt-Ins' },
          ].map((opt) => {
            const active = segment === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  setSegment(opt.key as keyof NotificationPrefs)
                }
                className={`min-h-[36px] px-4 rounded-full text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#1B1718] text-white'
                    : 'bg-[#FCF9F7] border border-[#E8DFE0] text-[#5C5255] hover:bg-[#FDF3F5]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="admin-command-banner rounded-2xl p-3.5 sm:p-4 text-white border border-[#EBC8D3]/25">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <DigitalReadout
              label="Matched Customers"
              value={audience.matched.length}
              detail="In selected segment"
              tone="rose"
              dark
            />
            <DigitalReadout
              label="Ready Email Addresses"
              value={audience.emails.length}
              detail="Ready for BCC blast"
              tone="berry"
              dark
            />
            <DigitalReadout
              label="Ready SMS Phone Numbers"
              value={audience.phones.length}
              detail="Ready for text alert"
              tone="sage"
              dark
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Email Subject Line
            </label>
            <input
              type="text"
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Message Preview (Email / SMS Copy)
            </label>
            <textarea
              rows={2}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {mailtoHref ? (
            <a
              href={mailtoHref}
              className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>Open Email Draft ({audience.emails.length} BCC)</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="min-h-[42px] px-5 rounded-full bg-[#E8DFE0] text-[#8F8588] text-xs font-semibold inline-flex items-center gap-2 cursor-not-allowed"
            >
              <Mail className="w-4 h-4" />
              <span>No Opted-In Emails</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              handleCopyText(audience.emails.join(', '), 'BCC Email List')
            }
            className="min-h-[42px] px-4 rounded-full border border-[#E8DFE0] bg-white text-[#1F1D1E] text-xs font-semibold hover:bg-[#FDF3F5] inline-flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Emails</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleCopyText(audience.phones.join(', '), 'SMS Phone List')
            }
            className="min-h-[42px] px-4 rounded-full border border-[#CBD6B6] bg-[#EEF2E6] text-[#3C4D20] text-xs font-semibold hover:bg-[#E2EAD3] inline-flex items-center gap-2"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Copy SMS Numbers ({audience.phones.length})</span>
          </button>
        </div>
      </section>
    </div>
  );
};
