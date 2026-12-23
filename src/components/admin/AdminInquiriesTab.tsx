import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Lock,
  Mail,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatCurrencyCents, formatEventDate } from '../../lib/validation';
import type {
  CateringInquiry,
  CateringPaymentStatus,
  InquiryStatus,
} from '../../types';
import { PipelineTracker } from './AdminTelemetryKit';

const STATUS_OPTIONS: InquiryStatus[] = [
  'new',
  'reviewed',
  'contacted',
  'archived',
];

const PAYMENT_STATUS_OPTIONS: Array<{
  value: CateringPaymentStatus;
  label: string;
}> = [
  { value: 'unpaid', label: 'Unpaid / Quote Sent' },
  { value: 'deposit_paid', label: 'Deposit Paid' },
  { value: 'paid_square', label: 'Paid (Square)' },
  { value: 'paid_venmo', label: 'Paid (Venmo)' },
];

interface ProposalDraft {
  quotedDollars: string;
  depositDollars: string;
  paymentStatus: CateringPaymentStatus;
  proposalSummary: string;
  adminNotes: string;
}

function centsToDollarString(cents?: number | null): string {
  if (typeof cents !== 'number' || !Number.isFinite(cents) || cents <= 0) {
    return '';
  }
  return (cents / 100).toFixed(2);
}

function parseDollarInput(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.]/g, '').trim();
  if (!cleaned) return null;
  const val = Number(cleaned);
  if (!Number.isFinite(val) || val < 0) return null;
  return Math.round(val * 100);
}

export const AdminInquiriesTab: React.FC = () => {
  const {
    siteConfig,
    inquiries,
    adminHealth,
    getStaffNote,
    updateInquiry,
    deleteInquiry,
  } = useAppData();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, ProposalDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [printInquiry, setPrintInquiry] = useState<CateringInquiry | null>(null);

  const getDraft = (inq: CateringInquiry): ProposalDraft => {
    if (drafts[inq.id]) return drafts[inq.id];
    return {
      quotedDollars: centsToDollarString(inq.quotedAmountCents),
      depositDollars: centsToDollarString(inq.depositAmountCents),
      paymentStatus: inq.paymentStatus ?? 'unpaid',
      proposalSummary: inq.proposalSummary ?? '',
      adminNotes: getStaffNote('cateringInquiries', inq.id, inq.adminNotes),
    };
  };

  const setDraftField = (
    inq: CateringInquiry,
    patch: Partial<ProposalDraft>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [inq.id]: { ...getDraft(inq), ...patch },
    }));
  };

  const handleSaveProposal = async (inq: CateringInquiry) => {
    const d = getDraft(inq);
    setSavingId(inq.id);
    try {
      await updateInquiry(inq.id, {
        status: inq.status,
        adminNotes: d.adminNotes,
        quotedAmountCents: parseDollarInput(d.quotedDollars),
        depositAmountCents: parseDollarInput(d.depositDollars),
        proposalSummary: d.proposalSummary,
        paymentStatus: d.paymentStatus,
      });
      setSavedId(inq.id);
      window.setTimeout(() => {
        setSavedId((prev) => (prev === inq.id ? null : prev));
      }, 2000);
    } finally {
      setSavingId(null);
    }
  };

  const buildProposalMailto = (inq: CateringInquiry): string => {
    const d = getDraft(inq);
    const quoteCents = parseDollarInput(d.quotedDollars) ?? inq.quotedAmountCents;
    const depositCents =
      parseDollarInput(d.depositDollars) ?? inq.depositAmountCents;
    const summaryText = d.proposalSummary.trim() || inq.proposalSummary?.trim() || '';

    const subject = `${siteConfig.businessName} Catering Proposal — ${inq.eventType} (${formatEventDate(inq.eventDate)})`;
    const bodyLines = [
      `Hi ${inq.customerName},`,
      '',
      `Thank you so much for reaching out to ${siteConfig.businessName}! Here is your custom catering proposal for your upcoming ${inq.eventType}:`,
      '',
      `Event Date: ${formatEventDate(inq.eventDate)}`,
      `Estimated Guests: ${inq.guestCount}`,
      `Location: ${inq.eventLocation}`,
    ];

    if (typeof quoteCents === 'number' && quoteCents > 0) {
      bodyLines.push(`Quoted Total: ${formatCurrencyCents(quoteCents)}`);
    }
    if (typeof depositCents === 'number' && depositCents > 0) {
      bodyLines.push(`Deposit to Reserve Date: ${formatCurrencyCents(depositCents)}`);
    }
    if (summaryText) {
      bodyLines.push('', 'Proposed Menu & Setup:', summaryText);
    }
    if (siteConfig.stripePaymentLinkUrl || siteConfig.venmoUrl) {
      bodyLines.push('', 'Payment Options:');
      if (siteConfig.stripePaymentLinkUrl) {
        bodyLines.push(`• Pay by Card (Square): ${siteConfig.stripePaymentLinkUrl}`);
      }
      if (siteConfig.venmoUrl) {
        bodyLines.push(`• Venmo: ${siteConfig.venmoUrl}`);
      }
    }
    bodyLines.push(
      '',
      'Please reply to confirm or let me know if you would like any adjustments!',
      '',
      `Warmly,\n${siteConfig.businessName}`
    );

    return `mailto:${encodeURIComponent(inq.email)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Catering Inquiries &amp; Proposals
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Build custom quotes, track deposits &amp; payments, email proposals, or
          save printable proposal sheets. Saved proposals also appear on the
          customer&apos;s Account page.
        </p>
      </div>

      {adminHealth.inquiries.error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141] flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Inquiries query issue: {adminHealth.inquiries.error}</span>
        </div>
      )}

      <PipelineTracker
        title="Catering Booking Pipeline"
        subtitle="Track every catering lead from initial inquiry through deposit and booked payment."
        stages={[
          {
            label: 'New',
            count: inquiries.filter((i) => i.status === 'new').length,
            tone: 'rose',
          },
          {
            label: 'Reviewed',
            count: inquiries.filter((i) => i.status === 'reviewed').length,
            tone: 'berry',
          },
          {
            label: 'Contacted',
            count: inquiries.filter((i) => i.status === 'contacted').length,
            tone: 'berry',
          },
          {
            label: 'Paid / Deposit',
            count: inquiries.filter(
              (i) =>
                i.paymentStatus === 'deposit_paid' ||
                Boolean(i.paymentStatus?.startsWith('paid_'))
            ).length,
            tone: 'sage',
          },
          {
            label: 'Archived',
            count: inquiries.filter((i) => i.status === 'archived').length,
            tone: 'charcoal',
          },
        ]}
      />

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
          {inquiries.map((inq) => {
            const isExpanded = expandedId === inq.id;
            const d = getDraft(inq);
            const hasSavedQuote =
              typeof inq.quotedAmountCents === 'number' &&
              inq.quotedAmountCents > 0;
            return (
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
                      {hasSavedQuote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#4E632B] tabular-nums">
                            Quote: {formatCurrencyCents(inq.quotedAmountCents!)}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
                      {inq.customerName} — {inq.eventType}
                    </h3>
                    <p className="text-sm text-[#625A5C] mt-1">
                      {inq.email} · {inq.phone} · {inq.eventLocation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={inq.status}
                      onChange={(e) =>
                        updateInquiry(inq.id, {
                          status: e.target.value as InquiryStatus,
                          adminNotes: d.adminNotes,
                          quotedAmountCents: parseDollarInput(d.quotedDollars),
                          depositAmountCents: parseDollarInput(d.depositDollars),
                          proposalSummary: d.proposalSummary,
                          paymentStatus: d.paymentStatus,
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
                      onClick={() =>
                        setExpandedId((prev) => (prev === inq.id ? null : inq.id))
                      }
                      className="min-h-[38px] px-4 rounded-full bg-[#FDF3F5] border border-[#EED9DF] text-[#C91852] text-xs font-semibold hover:bg-[#F9E5EB] inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{hasSavedQuote ? 'Edit Proposal' : 'Build Proposal'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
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
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8F8588] mb-1">
                      Customer Request Details
                    </p>
                    {inq.additionalRequests}
                  </div>
                )}

                {isExpanded && (
                  <div className="rounded-2xl bg-[#FDF3F5]/60 border border-[#EED9DF] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#C91852]">
                        Proposal &amp; Quote Builder
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={buildProposalMailto(inq)}
                          className="min-h-[34px] px-3.5 rounded-full bg-white border border-[#E8DFE0] text-xs font-semibold text-[#1F1D1E] hover:bg-[#FAF6F7] inline-flex items-center gap-1.5"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#C91852]" />
                          <span>Email Proposal</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setPrintInquiry(inq)}
                          className="min-h-[34px] px-3.5 rounded-full bg-white border border-[#E8DFE0] text-xs font-semibold text-[#1F1D1E] hover:bg-[#FAF6F7] inline-flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#4E632B]" />
                          <span>Print / PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                          Total Quote ($)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={d.quotedDollars}
                          onChange={(e) =>
                            setDraftField(inq, { quotedDollars: e.target.value })
                          }
                          placeholder="e.g. 850.00"
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                          Deposit Requested ($)
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={d.depositDollars}
                          onChange={(e) =>
                            setDraftField(inq, { depositDollars: e.target.value })
                          }
                          placeholder="e.g. 250.00"
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                          Payment Status
                        </label>
                        <select
                          value={d.paymentStatus}
                          onChange={(e) =>
                            setDraftField(inq, {
                              paymentStatus: e.target
                                .value as CateringPaymentStatus,
                            })
                          }
                          className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs font-semibold"
                        >
                          {PAYMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
                        Proposal Menu &amp; Setup Summary (Visible to Customer)
                      </label>
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={d.proposalSummary}
                        onChange={(e) =>
                          setDraftField(inq, { proposalSummary: e.target.value })
                        }
                        placeholder="Outline menu items, grazing board styling, serving setup, delivery timing, and dietary accommodations…"
                        className="w-full rounded-xl border border-[#E8DFE0] bg-white p-3 text-sm"
                      />
                    </div>

                    <div>
                      <label className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[#1F1D1E] mb-1">
                        <Lock className="w-3.5 h-3.5 text-[#4E632B]" />
                        <span>Private Staff Note (Admin Only — never shown to customer)</span>
                        {typeof inq.adminNotes === 'string' &&
                          inq.adminNotes.trim().length > 0 && (
                            <span className="text-[10px] font-semibold text-[#A51141] bg-white px-2 py-0.5 rounded-full border border-[#EBC8D3]">
                              Legacy — save to move to private vault
                            </span>
                          )}
                      </label>
                      <input
                        type="text"
                        maxLength={2000}
                        value={d.adminNotes}
                        onChange={(e) =>
                          setDraftField(inq, { adminNotes: e.target.value })
                        }
                        placeholder="Internal prep notes, staffing, or kitchen reminders…"
                        className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-1">
                      <button
                        type="button"
                        disabled={savingId === inq.id}
                        onClick={() => handleSaveProposal(inq)}
                        className="min-h-[42px] px-6 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30] disabled:opacity-60 inline-flex items-center gap-1.5"
                      >
                        {savedId === inq.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Saved Proposal</span>
                          </>
                        ) : savingId === inq.id ? (
                          <span>Saving…</span>
                        ) : (
                          <span>Save Proposal &amp; Notes</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Proposal Sheet Modal */}
      {printInquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-[#E8DFE0] max-h-[90vh] overflow-y-auto p-6 sm:p-10 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#E8DFE0] pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#C91852]">
                  Catering Proposal
                </p>
                <h3 className="font-display text-3xl font-semibold text-[#1B1718] mt-1">
                  {siteConfig.businessName}
                </h3>
                <p className="text-xs text-[#625A5C] mt-0.5">
                  {siteConfig.tagline}
                  {siteConfig.contactEmail ? ` · ${siteConfig.contactEmail}` : ''}
                  {siteConfig.contactPhone ? ` · ${siteConfig.contactPhone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrintInquiry(null)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full hover:bg-[#FDF3F5] print:hidden"
                aria-label="Close proposal preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8F8588]">
                  Prepared For
                </p>
                <p className="font-semibold text-[#1F1D1E]">
                  {printInquiry.customerName}
                </p>
                <p className="text-xs text-[#625A5C]">{printInquiry.email}</p>
                <p className="text-xs text-[#625A5C]">{printInquiry.phone}</p>
              </div>
              <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8F8588]">
                  Event Details
                </p>
                <p className="font-semibold text-[#1F1D1E]">
                  {printInquiry.eventType} · {printInquiry.guestCount} guests
                </p>
                <p className="text-xs text-[#625A5C]">
                  {formatEventDate(printInquiry.eventDate)}
                </p>
                <p className="text-xs text-[#625A5C]">
                  {printInquiry.eventLocation}
                </p>
              </div>
            </div>

            {(() => {
              const d = getDraft(printInquiry);
              const quoteCents =
                parseDollarInput(d.quotedDollars) ?? printInquiry.quotedAmountCents;
              const depositCents =
                parseDollarInput(d.depositDollars) ??
                printInquiry.depositAmountCents;
              const summaryText =
                d.proposalSummary.trim() ||
                printInquiry.proposalSummary?.trim() ||
                '';
              return (
                <>
                  <div className="rounded-2xl bg-[#FDF3F5] border border-[#EED9DF] p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#C91852]">
                        Quoted Total
                      </p>
                      <p className="font-display text-3xl font-semibold text-[#1F1D1E] tabular-nums">
                        {typeof quoteCents === 'number' && quoteCents > 0
                          ? formatCurrencyCents(quoteCents)
                          : 'Custom Quote TBD'}
                      </p>
                    </div>
                    {typeof depositCents === 'number' && depositCents > 0 && (
                      <div className="text-right">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#4E632B]">
                          Booking Deposit
                        </p>
                        <p className="font-display text-2xl font-semibold text-[#1F1D1E] tabular-nums">
                          {formatCurrencyCents(depositCents)}
                        </p>
                      </div>
                    )}
                  </div>

                  {summaryText && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#8F8588]">
                        Proposed Menu &amp; Service Scope
                      </p>
                      <p className="text-sm text-[#1F1D1E] leading-relaxed whitespace-pre-line">
                        {summaryText}
                      </p>
                    </div>
                  )}
                </>
              );
            })()}

            <div className="pt-4 border-t border-[#E8DFE0] flex flex-wrap items-center justify-end gap-3 print:hidden">
              <button
                type="button"
                onClick={() => setPrintInquiry(null)}
                className="min-h-[42px] px-5 rounded-full border border-[#E8DFE0] text-xs font-semibold text-[#1F1D1E]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
