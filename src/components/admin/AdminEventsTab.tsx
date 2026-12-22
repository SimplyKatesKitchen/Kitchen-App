import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  DEFAULT_BRAND_MEDIA_LIBRARY,
  EVENT_TYPE_LABELS,
} from '../../lib/constants';
import { formatEventDate, validateEventInput } from '../../lib/validation';
import { SmartImage } from '../SmartImage';
import type { EventRsvp, EventType, PopupEvent, PublishStatus } from '../../types';

const EMPTY_EVENT = {
  title: '',
  eventType: 'pop_up' as EventType,
  date: '',
  startTime: '',
  endTime: '',
  locationName: '',
  locationAddress: '',
  description: '',
  imageUrl: '',
  status: 'draft' as PublishStatus,
  preorderEnabled: false,
  isDevelopmentSample: false,
};

export const AdminEventsTab: React.FC = () => {
  const {
    events,
    eventRsvps,
    createEvent,
    updateEvent,
    deleteEvent,
    deleteEventRsvp,
  } = useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedRsvpEventId, setExpandedRsvpEventId] = useState<string | null>(
    null
  );
  const [copiedEventId, setCopiedEventId] = useState<string | null>(null);

  const rsvpsByEvent = useMemo(() => {
    const map: Record<string, EventRsvp[]> = {};
    for (const r of eventRsvps) {
      if (!map[r.eventId]) map[r.eventId] = [];
      map[r.eventId].push(r);
    }
    return map;
  }, [eventRsvps]);

  const handleCopyRsvpEmails = async (eventId: string, list: EventRsvp[]) => {
    const emails = Array.from(
      new Set(list.map((r) => r.email.trim()).filter(Boolean))
    ).join(', ');
    if (!emails) return;
    try {
      await navigator.clipboard.writeText(emails);
      setCopiedEventId(eventId);
      window.setTimeout(() => {
        setCopiedEventId((prev) => (prev === eventId ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked in non-secure context; ignore silently
    }
  };

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (evt: PopupEvent) => {
    setEditingId(evt.id);
    setForm({
      title: evt.title,
      eventType: evt.eventType,
      date: evt.date,
      startTime: evt.startTime || '',
      endTime: evt.endTime || '',
      locationName: evt.locationName,
      locationAddress: evt.locationAddress || '',
      description: evt.description,
      imageUrl: evt.imageUrl || '',
      status: evt.status,
      preorderEnabled: Boolean(evt.preorderEnabled),
      isDevelopmentSample: Boolean(evt.isDevelopmentSample),
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = validateEventInput({
      title: form.title,
      eventType: form.eventType,
      date: form.date,
      locationName: form.locationName,
      imageUrl: form.imageUrl,
    });
    if (err) {
      setError(err);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateEvent(editingId, form);
      } else {
        await createEvent(form);
      }
      setModalOpen(false);
    } catch {
      setError('Could not save event. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const photoChoices = DEFAULT_BRAND_MEDIA_LIBRARY.filter(
    (m) => !m.isVideo && m.category !== 'qr'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Pop-Up Events Calendar
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Schedule markets, gym pop-ups, and community events.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Event</span>
        </button>
      </div>

      {events.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 text-center">
          <p className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
            No events scheduled yet
          </p>
          <p className="text-sm text-[#625A5C]">
            Create your first pop-up or gym event to display on the public
            calendar.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl divide-y divide-[#E8DFE0]">
          {events.map((evt) => {
            const evtRsvps = rsvpsByEvent[evt.id] || [];
            const totalGuests = evtRsvps.reduce(
              (sum, r) => sum + (r.partySize || 1),
              0
            );
            const rsvpExpanded = expandedRsvpEventId === evt.id;
            return (
              <div key={evt.id} className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#625A5C] mb-1">
                      <span className="tabular-nums font-medium text-[#1F1D1E]">
                        {formatEventDate(evt.date)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{EVENT_TYPE_LABELS[evt.eventType]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          evt.status === 'published'
                            ? 'text-[#4E632B] font-semibold'
                            : 'text-[#8F8588]'
                        }
                      >
                        {evt.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <p className="font-semibold text-[#1F1D1E] truncate">
                      {evt.title}
                    </p>
                    <p className="text-xs text-[#625A5C] truncate">
                      {evt.locationName}
                      {evt.startTime ? ` · ${evt.startTime}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRsvpEventId((prev) =>
                          prev === evt.id ? null : evt.id
                        )
                      }
                      className={`min-h-[38px] px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        totalGuests > 0
                          ? 'bg-[#EEF2E6] border-[#CBD6B6] text-[#3C4D20]'
                          : 'bg-[#FCF9F7] border-[#E8DFE0] text-[#625A5C]'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        {totalGuests} {totalGuests === 1 ? 'guest' : 'guests'} ({evtRsvps.length})
                      </span>
                      {rsvpExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateEvent(evt.id, {
                          status:
                            evt.status === 'published' ? 'draft' : 'published',
                        })
                      }
                      className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] text-xs font-medium hover:bg-[#FDF3F5]"
                    >
                      {evt.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(evt)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full border border-[#E8DFE0] hover:bg-[#FDF3F5]"
                      aria-label={`Edit ${evt.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEvent(evt.id)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full border border-[#E8DFE0] text-[#C91852] hover:bg-[#FDF3F5]"
                      aria-label={`Delete ${evt.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {rsvpExpanded && (
                  <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1F1D1E]">
                        Pop-Up RSVP Guest List ({totalGuests} total{' '}
                        {totalGuests === 1 ? 'attendee' : 'attendees'})
                      </p>
                      {evtRsvps.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleCopyRsvpEmails(evt.id, evtRsvps)}
                          className="min-h-[32px] px-3 rounded-full bg-white border border-[#E8DFE0] text-[11px] font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] inline-flex items-center gap-1.5"
                        >
                          {copiedEventId === evt.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#4E632B]" />
                              <span>Copied Emails</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#C91852]" />
                              <span>Copy RSVP Emails</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {evtRsvps.length === 0 ? (
                      <p className="text-xs text-[#625A5C]">
                        No RSVPs yet for this event. Guests can RSVP from the
                        Pop-Up Events page.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E8DFE0] bg-white rounded-xl border border-[#E8DFE0]">
                        {evtRsvps.map((r) => (
                          <div
                            key={r.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#1F1D1E]">
                                {r.customerName}
                              </span>
                              <span className="text-[#625A5C] ml-2">
                                {r.email}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-2 py-0.5 rounded-full bg-[#FDF3F5] text-[#C91852] font-semibold tabular-nums">
                                Party of {r.partySize}
                              </span>
                              <button
                                type="button"
                                onClick={() => deleteEventRsvp(r.id)}
                                aria-label={`Remove RSVP from ${r.customerName}`}
                                className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-full text-[#8F8588] hover:text-[#C91852]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#E8DFE0] max-h-[92vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                {editingId ? 'Edit Event' : 'New Event'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#FDF3F5]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Event Type
                  </label>
                  <select
                    value={form.eventType}
                    onChange={(e) =>
                      setForm({ ...form, eventType: e.target.value as EventType })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  >
                    {(Object.keys(EVENT_TYPE_LABELS) as EventType[]).map((k) => (
                      <option key={k} value={k}>
                        {EVENT_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Start Time
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="e.g. 9:00 AM"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    End Time
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="e.g. 1:00 PM"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Location Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={form.locationName}
                    onChange={(e) =>
                      setForm({ ...form, locationName: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Address (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={form.locationAddress}
                    onChange={(e) =>
                      setForm({ ...form, locationAddress: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Event Photo URL
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  placeholder="/assets/aistudio/... or https://..."
                  className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                />
                <div className="flex gap-2 overflow-x-auto py-1">
                  {photoChoices.map((media) => (
                    <button
                      key={media.key}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: media.rawPath })}
                      className={`w-12 h-12 rounded-xl overflow-hidden border-2 shrink-0 ${
                        form.imageUrl === media.rawPath
                          ? 'border-[#C91852]'
                          : 'border-[#E8DFE0]'
                      }`}
                      title={media.title}
                    >
                      <SmartImage
                        src={media.rawPath}
                        alt={media.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as PublishStatus })
                  }
                  className="min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.preorderEnabled}
                    onChange={(e) =>
                      setForm({ ...form, preorderEnabled: e.target.checked })
                    }
                    className="accent-[#4E632B]"
                  />
                  Flag for future gym pop-up preorders
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-5 rounded-full border border-[#E8DFE0] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
