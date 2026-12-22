import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatEventDate } from '../../lib/validation';
import type { CateringInquiry, InquiryStatus } from '../../types';

const STATUS_OPTIONS: InquiryStatus[] = [
  'new',
  'reviewed',
  'contacted',
  'archived',
];

export const AdminInquiriesTab: React.FC = () => {
  const { inquiries, updateInquiry, deleteInquiry } = useAppData();
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleSaveNotes = async (inq: CateringInquiry) => {
    setSavingId(inq.id);
    try {
      await updateInquiry(inq.id, {
        status: inq.status,
        adminNotes: notesDraft[inq.id] ?? inq.adminNotes ?? '',
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Catering Inquiries
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Private customer event inquiries stored securely in Firestore. Only
          authorized administrators can access this list.
        </p>
      </div>

      {inquiries.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 text-center">
          <p className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
            No catering inquiries yet
          </p>
          <p className="text-sm text-[#625A5C]">
            When customers submit the Catering Inquiry Form, their details will
            appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <article
              key={inq.id}
              className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#625A5C] mb-1">
                    <span className="font-semibold text-[#C91852] uppercase tracking-wide">
                      {inq.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Event: {formatEventDate(inq.eventDate)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{inq.guestCount} guests</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
                    {inq.customerName} — {inq.eventType}
                  </h3>
                  <p className="text-sm text-[#625A5C] mt-1">
                    {inq.email} · {inq.phone} · {inq.eventLocation}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={inq.status}
                    onChange={(e) =>
                      updateInquiry(inq.id, {
                        status: e.target.value as InquiryStatus,
                        adminNotes: notesDraft[inq.id] ?? inq.adminNotes ?? '',
                      })
                    }
                    className="min-h-[38px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-xs font-semibold capitalize"
                    aria-label="Inquiry status"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteInquiry(inq.id)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full border border-[#E8DFE0] text-[#C91852] hover:bg-[#FDF3F5]"
                    aria-label={`Delete inquiry from ${inq.customerName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {inq.additionalRequests && (
                <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 text-sm text-[#1F1D1E] leading-relaxed">
                  {inq.additionalRequests}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  maxLength={2000}
                  value={notesDraft[inq.id] ?? inq.adminNotes ?? ''}
                  onChange={(e) =>
                    setNotesDraft((prev) => ({
                      ...prev,
                      [inq.id]: e.target.value,
                    }))
                  }
                  placeholder="Internal admin notes…"
                  className="flex-1 min-h-[40px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-4 text-xs"
                />
                <button
                  type="button"
                  disabled={savingId === inq.id}
                  onClick={() => handleSaveNotes(inq)}
                  className="min-h-[40px] px-5 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] disabled:opacity-60"
                >
                  {savingId === inq.id ? 'Saving…' : 'Save Note'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
