import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Mail,
  Megaphone,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import type {
  Announcement,
  AnnouncementActionRoute,
  AnnouncementCategory,
  NotificationPrefs,
  PublishStatus,
} from '../../types';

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
  const {
    announcements,
    customers,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
  } = useAppData();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [segment, setSegment] = useState<'all' | keyof NotificationPrefs>('weeklyMenu');
  const [draftSubject, setDraftSubject] = useState("Fresh from Simply Kate's Kitchen");
  const [draftBody, setDraftBody] = useState(
    "Hi there!\n\nOur fresh kitchen update is now live in the Simply Kate's app. Check out the latest weekly menu and upcoming pop-up stops!\n\nWith intention,\nSimply Kate's"
  );

  const audience = useMemo(() => {
    const matched = customers.filter((c) => {
      if (segment === 'all') return true;
      return Boolean(c.notifications?.[segment]);
    });
    const emails = Array.from(
      new Set(
        matched
          .map((c) => c.email.trim())
          .filter((e) => e.includes('@'))
      )
    );
    const phones = Array.from(
      new Set(
        matched
          .map((c) => (c.phone || '').trim())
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
        setFeedback(
          form.status === 'published'
            ? 'Announcement published live to customers.'
            : 'Draft announcement saved.'
        );
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch {
      setError('Could not save announcement. Please try again.');
    } finally {
      setBusy(false);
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
            { key: 'all', label: 'All Customers' },
          ].map((opt) => {
            const active = segment === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  setSegment(opt.key as 'all' | keyof NotificationPrefs)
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4">
            <p className="text-[11px] font-medium text-[#625A5C]">
              Matched Customers
            </p>
            <p className="font-display text-3xl font-semibold text-[#1F1D1E] tabular-nums mt-1">
              {audience.matched.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4">
            <p className="text-[11px] font-medium text-[#625A5C]">
              Ready Email Addresses
            </p>
            <p className="font-display text-3xl font-semibold text-[#C91852] tabular-nums mt-1">
              {audience.emails.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-4">
            <p className="text-[11px] font-medium text-[#625A5C]">
              Ready SMS Phone Numbers
            </p>
            <p className="font-display text-3xl font-semibold text-[#4E632B] tabular-nums mt-1">
              {audience.phones.length}
            </p>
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
