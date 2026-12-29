import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Dumbbell,
  ExternalLink,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import {
  GYM_AFFILIATES,
  doesSubmittedCodeMatchGymConfig,
  formatGymDiscountLabel,
  normalizeGymCode,
} from '../../lib/affiliates';
import { formatCurrencyCents } from '../../lib/validation';
import type {
  AffiliateGymConfig,
  GymAffiliateId,
  GymMembership,
  GymMembershipStatus,
  PromoDiscountType,
  RoutePath,
} from '../../types';

interface AdminAffiliatesTabProps {
  navigate: (route: RoutePath) => void;
}

interface GymFormState {
  code: string;
  discountType: PromoDiscountType;
  discountAmount: string;
  minSubtotalDollars: string;
  active: boolean;
  appliesToOnline: boolean;
  appliesToPopups: boolean;
  notes: string;
}

interface ReviewFormState {
  approvedCode: string;
  discountType: PromoDiscountType;
  discountAmount: string;
  minSubtotalDollars: string;
  adminNotes: string;
}

function buildDefaultGymForm(
  gymId: GymAffiliateId,
  existing?: AffiliateGymConfig
): GymFormState {
  if (existing) {
    return {
      code: existing.code || '',
      discountType: existing.discountType || 'percent',
      discountAmount:
        existing.discountType === 'fixed'
          ? String((existing.discountValue || 500) / 100)
          : String(existing.discountValue || 10),
      minSubtotalDollars:
        existing.minSubtotalCents && existing.minSubtotalCents > 0
          ? String((existing.minSubtotalCents / 100).toFixed(2)).replace(
              /\.00$/,
              ''
            )
          : '',
      active: existing.active ?? true,
      appliesToOnline: existing.appliesToOnline ?? true,
      appliesToPopups: existing.appliesToPopups ?? true,
      notes: existing.notes || '',
    };
  }
  const profile = GYM_AFFILIATES.find((g) => g.id === gymId);
  return {
    code: profile?.suggestedCodeExample || '',
    discountType: 'percent',
    discountAmount: '10',
    minSubtotalDollars: '',
    active: true,
    appliesToOnline: true,
    appliesToPopups: true,
    notes: '',
  };
}

export const AdminAffiliatesTab: React.FC<AdminAffiliatesTabProps> = ({
  navigate,
}) => {
  const {
    affiliateGyms,
    gymMemberships,
    saveAffiliateGymConfig,
    reviewGymMembershipAdmin,
    deleteGymMembershipAdmin,
  } = useAppData();

  const [statusFilter, setStatusFilter] = useState<'all' | GymMembershipStatus>(
    'pending'
  );
  const [gymFilter, setGymFilter] = useState<'all' | GymAffiliateId>('all');
  const [gymForms, setGymForms] = useState<Record<GymAffiliateId, GymFormState>>(
    () => ({
      'club-sweat': buildDefaultGymForm('club-sweat'),
      'gfit-cherry-hill': buildDefaultGymForm('gfit-cherry-hill'),
      'laughing-buddha': buildDefaultGymForm('laughing-buddha'),
      'the-firm': buildDefaultGymForm('the-firm'),
    })
  );
  const [reviewForms, setReviewForms] = useState<
    Record<string, ReviewFormState>
  >({});
  const [savingGymId, setSavingGymId] = useState<GymAffiliateId | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [copiedGymId, setCopiedGymId] = useState<GymAffiliateId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const gymConfigMap = useMemo(() => {
    const map = new Map<GymAffiliateId, AffiliateGymConfig>();
    affiliateGyms.forEach((cfg) => map.set(cfg.gymId, cfg));
    return map;
  }, [affiliateGyms]);

  useEffect(() => {
    setGymForms({
      'club-sweat': buildDefaultGymForm(
        'club-sweat',
        gymConfigMap.get('club-sweat')
      ),
      'gfit-cherry-hill': buildDefaultGymForm(
        'gfit-cherry-hill',
        gymConfigMap.get('gfit-cherry-hill')
      ),
      'laughing-buddha': buildDefaultGymForm(
        'laughing-buddha',
        gymConfigMap.get('laughing-buddha')
      ),
      'the-firm': buildDefaultGymForm('the-firm', gymConfigMap.get('the-firm')),
    });
  }, [gymConfigMap]);

  const counts = useMemo(
    () => ({
      all: gymMemberships.length,
      pending: gymMemberships.filter((m) => m.status === 'pending').length,
      approved: gymMemberships.filter((m) => m.status === 'approved').length,
      denied: gymMemberships.filter((m) => m.status === 'denied').length,
    }),
    [gymMemberships]
  );

  const filteredMemberships = useMemo(
    () =>
      gymMemberships.filter((m) => {
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (gymFilter !== 'all' && m.gymId !== gymFilter) return false;
        return true;
      }),
    [gymMemberships, statusFilter, gymFilter]
  );

  const getReviewDraft = (m: GymMembership): ReviewFormState => {
    if (reviewForms[m.id]) return reviewForms[m.id];
    const cfg = gymConfigMap.get(m.gymId);
    const dType = m.discountType || cfg?.discountType || 'percent';
    const dVal =
      typeof m.discountValue === 'number' && m.discountValue > 0
        ? m.discountValue
        : cfg?.discountValue ?? (dType === 'fixed' ? 500 : 10);
    const minCents =
      typeof m.minSubtotalCents === 'number'
        ? m.minSubtotalCents
        : cfg?.minSubtotalCents ?? null;
    return {
      approvedCode: m.approvedCode || cfg?.code || m.submittedCode,
      discountType: dType,
      discountAmount: dType === 'fixed' ? String(dVal / 100) : String(dVal),
      minSubtotalDollars:
        minCents && minCents > 0
          ? String((minCents / 100).toFixed(2)).replace(/\.00$/, '')
          : '',
      adminNotes: m.adminNotes || '',
    };
  };

  const updateReviewField = (
    m: GymMembership,
    patch: Partial<ReviewFormState>
  ) => {
    setReviewForms((prev) => ({
      ...prev,
      [m.id]: { ...getReviewDraft(m), ...patch },
    }));
  };

  const handleSaveGym = async (gymId: GymAffiliateId) => {
    setError(null);
    setFeedback(null);
    const form = gymForms[gymId];
    const normalized = normalizeGymCode(form.code);
    if (normalized.length < 2) {
      setError('Private gym code must be 2–32 letters, numbers, dashes, or underscores.');
      return;
    }
    const numericVal = Number(form.discountAmount);
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      setError('Enter a valid positive discount amount.');
      return;
    }
    if (form.discountType === 'percent' && (numericVal < 1 || numericVal > 100)) {
      setError('Percentage discounts must be between 1% and 100%.');
      return;
    }
    if (form.discountType === 'fixed' && (numericVal < 1 || numericVal > 5000)) {
      setError('Dollar discounts must be between $1 and $5,000.');
      return;
    }
    const parsedMin = form.minSubtotalDollars.trim()
      ? Math.round(Number(form.minSubtotalDollars) * 100)
      : null;
    if (parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) {
      setError('Minimum subtotal must be a valid dollar amount.');
      return;
    }

    setSavingGymId(gymId);
    try {
      await saveAffiliateGymConfig({
        gymId,
        code: normalized,
        discountType: form.discountType,
        discountValue:
          form.discountType === 'percent'
            ? Math.round(numericVal)
            : Math.round(numericVal * 100),
        minSubtotalCents: parsedMin,
        active: form.active,
        appliesToOnline: form.appliesToOnline,
        appliesToPopups: form.appliesToPopups,
        notes: form.notes.trim(),
      });
      const gymName =
        GYM_AFFILIATES.find((g) => g.id === gymId)?.name || gymId;
      setFeedback(
        `Saved private partner code ${normalized} for ${gymName}. Only admins can see this code until shared directly with the gym.`
      );
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save gym partner code.'
      );
    } finally {
      setSavingGymId(null);
    }
  };

  const handleReviewDecision = async (
    m: GymMembership,
    decision: 'approved' | 'denied'
  ) => {
    setError(null);
    setFeedback(null);
    const draft = getReviewDraft(m);

    if (decision === 'approved') {
      const normalized = normalizeGymCode(draft.approvedCode);
      if (normalized.length < 2) {
        setError('Enter a valid approved code before approving this member.');
        return;
      }
      const numericVal = Number(draft.discountAmount);
      if (!Number.isFinite(numericVal) || numericVal <= 0) {
        setError('Enter a valid discount amount before approving.');
        return;
      }
      const parsedMin = draft.minSubtotalDollars.trim()
        ? Math.round(Number(draft.minSubtotalDollars) * 100)
        : null;

      setReviewingId(m.id);
      try {
        await reviewGymMembershipAdmin(m.id, {
          decision: 'approved',
          approvedCode: normalized,
          discountType: draft.discountType,
          discountValue:
            draft.discountType === 'percent'
              ? Math.round(numericVal)
              : Math.round(numericVal * 100),
          minSubtotalCents: parsedMin,
          adminNotes: draft.adminNotes.trim(),
        });
        setFeedback(
          `Approved ${m.customerName} for ${m.gymName} (${formatGymDiscountLabel(
            draft.discountType,
            draft.discountType === 'percent'
              ? Math.round(numericVal)
              : Math.round(numericVal * 100)
          )}). Their perk is now active for online checkout and pop-ups.`
        );
      } catch (err) {
        setError(
          err instanceof Error && err.message
            ? err.message
            : 'Could not approve membership.'
        );
      } finally {
        setReviewingId(null);
      }
      return;
    }

    setReviewingId(m.id);
    try {
      await reviewGymMembershipAdmin(m.id, {
        decision: 'denied',
        adminNotes: draft.adminNotes.trim(),
      });
      setFeedback(`Marked ${m.customerName}'s ${m.gymName} request as denied.`);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not update membership status.'
      );
    } finally {
      setReviewingId(null);
    }
  };

  const handleDeleteMembership = async (m: GymMembership) => {
    setError(null);
    setFeedback(null);
    setReviewingId(m.id);
    try {
      await deleteGymMembershipAdmin(m.id);
      setFeedback(`Removed ${m.customerName}'s ${m.gymName} membership record.`);
    } catch {
      setError('Unable to delete membership record.');
    } finally {
      setReviewingId(null);
    }
  };

  const handleCopyCode = async (gymId: GymAffiliateId, code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedGymId(gymId);
      window.setTimeout(() => setCopiedGymId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C91852] inline-flex items-center gap-1.5 mb-1">
            <Lock className="w-3.5 h-3.5" />
            <span>Private Partner Codes · Admin Verification Required</span>
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#1B1718]">
            Gym Partners &amp; Member Approvals
          </h2>
          <p className="mt-1 text-sm text-[#625A5C] max-w-2xl">
            Manage private discount codes for Club Sweat, GFiT Cherry Hill,
            Laughing Buddha, and The Firm. Codes are never public — members
            attach them under Account → Memberships, and you approve or deny
            after confirming active gym membership.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('affiliates')}
          className="min-h-[42px] px-4 rounded-full bg-white border border-[#EBC8D3] text-xs font-semibold text-[#1B1718] hover:bg-[#FDF3F5] hover:border-[#C91852] inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          <span>View Public Gym Partners Page</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#C91852]" />
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-sm text-[#3C4D20] flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-sm text-[#A51141]"
        >
          {error}
        </div>
      )}

      {/* SECTION 1: Member Verification & Approvals Queue */}
      <section className="admin-digital-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EBC8D3]">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
              Member Verification Queue
            </h3>
            <p className="text-xs text-[#625A5C] mt-0.5">
              Confirm active membership with the gym, then Approve to activate
              their account-attached discount for online orders &amp; pop-ups.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['pending', `Pending (${counts.pending})`],
                ['approved', `Approved (${counts.approved})`],
                ['denied', `Denied (${counts.denied})`],
                ['all', `All (${counts.all})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold transition-colors ${
                  statusFilter === key
                    ? 'bg-[#C91852] text-white'
                    : 'bg-white border border-[#E8DFE0] text-[#4E4649] hover:bg-[#FDF3F5]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Gym filter */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#625A5C]">Filter by gym:</span>
          <button
            type="button"
            onClick={() => setGymFilter('all')}
            className={`min-h-[32px] px-3 rounded-full font-semibold ${
              gymFilter === 'all'
                ? 'bg-[#1B1718] text-white'
                : 'bg-[#FCF9F7] border border-[#E8DFE0] text-[#4E4649]'
            }`}
          >
            All 4 Gyms
          </button>
          {GYM_AFFILIATES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGymFilter(g.id)}
              className={`min-h-[32px] px-3 rounded-full font-semibold ${
                gymFilter === g.id
                  ? 'bg-[#1B1718] text-white'
                  : 'bg-[#FCF9F7] border border-[#E8DFE0] text-[#4E4649]'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        {filteredMemberships.length === 0 ? (
          <div className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-8 text-center space-y-1.5">
            <Dumbbell className="w-8 h-8 text-[#C91852]/50 mx-auto" />
            <p className="text-sm font-semibold text-[#1B1718]">
              No {statusFilter === 'all' ? '' : statusFilter} gym membership
              requests found
            </p>
            <p className="text-xs text-[#625A5C] max-w-md mx-auto">
              When members submit their gym code under Account → Memberships,
              their verification requests appear right here for approval.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredMemberships.map((m) => {
              const cfg = gymConfigMap.get(m.gymId);
              const matchState = doesSubmittedCodeMatchGymConfig(
                m.submittedCode,
                cfg
              );
              const draft = getReviewDraft(m);
              const isBusy = reviewingId === m.id;

              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-white border border-[#E8DFE0] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold">
                        {m.status === 'approved' ? (
                          <span className="inline-flex items-center gap-1 text-[#4E632B]">
                            <BadgeCheck className="w-4 h-4" />
                            <span>Approved · Active</span>
                          </span>
                        ) : m.status === 'denied' ? (
                          <span className="inline-flex items-center gap-1 text-[#A51141]">
                            <XCircle className="w-4 h-4" />
                            <span>Denied</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#C91852]">
                            <Clock className="w-4 h-4" />
                            <span>Pending Review</span>
                          </span>
                        )}
                        <span className="text-[#8F8588]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#1B1718]">{m.gymName}</span>
                        <span className="text-[#8F8588]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[#1B1718]">
                          Submitted: {m.submittedCode}
                        </span>
                      </div>
                      <h4 className="text-base font-semibold text-[#1B1718]">
                        {m.customerName}{' '}
                        <span className="text-xs font-normal text-[#625A5C]">
                          ({m.customerEmail})
                        </span>
                      </h4>
                      {m.memberNote && (
                        <p className="text-xs text-[#4E4649]">
                          Member note: <strong>{m.memberNote}</strong>
                        </p>
                      )}
                    </div>

                    {/* Instant Code Match Indicator */}
                    <div className="text-xs font-semibold shrink-0">
                      {matchState === 'matches' ? (
                        <span className="inline-flex items-center gap-1.5 text-[#3C4D20] bg-[#EEF2E6] border border-[#CBD6B6] rounded-full px-3 py-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Matches {m.gymName} private code</span>
                        </span>
                      ) : matchState === 'mismatch' ? (
                        <span className="inline-flex items-center gap-1.5 text-[#A51141] bg-[#FDF3F5] border border-[#EBC8D3] rounded-full px-3 py-1">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>
                            Differs from saved code ({cfg?.code})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[#625A5C] bg-[#FCF9F7] border border-[#E8DFE0] rounded-full px-3 py-1">
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Set {m.gymName} code below</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Approval Discount Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#F1E6E9]">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                        Approved Code
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={draft.approvedCode}
                        onChange={(e) =>
                          updateReviewField(m, {
                            approvedCode: normalizeGymCode(e.target.value),
                          })
                        }
                        className="w-full min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                        Discount Type &amp; Amount
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={draft.discountType}
                          onChange={(e) =>
                            updateReviewField(m, {
                              discountType: e.target.value as PromoDiscountType,
                            })
                          }
                          aria-label="Discount type"
                          className="min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-2.5 text-xs"
                        >
                          <option value="percent">% Off</option>
                          <option value="fixed">$ Off</option>
                        </select>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={draft.discountAmount}
                          onChange={(e) =>
                            updateReviewField(m, {
                              discountAmount: e.target.value,
                            })
                          }
                          aria-label="Discount amount"
                          className="w-full min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                        Min Order $ (Optional)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="None"
                        value={draft.minSubtotalDollars}
                        onChange={(e) =>
                          updateReviewField(m, {
                            minSubtotalDollars: e.target.value,
                          })
                        }
                        className="w-full min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#625A5C] mb-1">
                        Note to Member (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        placeholder="e.g., Confirmed with gym roster"
                        value={draft.adminNotes}
                        onChange={(e) =>
                          updateReviewField(m, { adminNotes: e.target.value })
                        }
                        className="w-full min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReviewDecision(m, 'approved')}
                        className="min-h-[38px] px-4 rounded-full bg-[#4E632B] text-white text-xs font-semibold hover:bg-[#3C4D20] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {m.status === 'approved'
                            ? 'Update Approved Perk'
                            : 'Approve Membership'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReviewDecision(m, 'denied')}
                        className="min-h-[38px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-[#A51141] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>
                          {m.status === 'approved' ? 'Revoke / Deny' : 'Deny'}
                        </span>
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeleteMembership(m)}
                      className="min-h-[36px] px-3 rounded-full text-xs font-semibold text-[#8F8588] hover:text-[#C91852] hover:bg-[#FDF3F5] inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Record</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: Private Gym Partner Discount Codes (4 Gyms) */}
      <section className="space-y-4">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
            Private Partner Codes (4 Official Gyms)
          </h3>
          <p className="text-xs text-[#625A5C] mt-0.5">
            Stored in admin-only Firestore records — customers cannot see or
            query these codes. Share each code directly with that gym&apos;s
            owner or front desk.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {GYM_AFFILIATES.map((gym) => {
            const existing = gymConfigMap.get(gym.id);
            const form = gymForms[gym.id];
            const approvedForGym = gymMemberships.filter(
              (m) => m.gymId === gym.id && m.status === 'approved'
            ).length;
            const pendingForGym = gymMemberships.filter(
              (m) => m.gymId === gym.id && m.status === 'pending'
            ).length;
            const isSaving = savingGymId === gym.id;

            return (
              <div
                key={gym.id}
                className="admin-digital-card rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#C91852]">
                      {gym.cityRegion}
                    </p>
                    <h4 className="font-display text-2xl font-semibold text-[#1B1718]">
                      {gym.name}
                    </h4>
                    <p className="text-xs text-[#625A5C] mt-0.5">
                      {approvedForGym} approved · {pendingForGym} pending
                      {existing
                        ? ` · Saved (${formatGymDiscountLabel(
                            existing.discountType,
                            existing.discountValue
                          )})`
                        : ' · Not configured yet'}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                      existing?.active
                        ? 'bg-[#EEF2E6] text-[#3C4D20]'
                        : 'bg-[#FCF9F7] text-[#625A5C] border border-[#E8DFE0]'
                    }`}
                  >
                    {existing
                      ? existing.active
                        ? 'Active'
                        : 'Paused'
                      : 'Setup Needed'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1B1718] mb-1">
                      Private Gym Code *
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={32}
                        value={form.code}
                        onChange={(e) =>
                          setGymForms((prev) => ({
                            ...prev,
                            [gym.id]: {
                              ...prev[gym.id],
                              code: normalizeGymCode(e.target.value),
                            },
                          }))
                        }
                        placeholder={gym.suggestedCodeExample}
                        className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-mono uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyCode(gym.id, form.code)}
                        aria-label={`Copy ${gym.name} code`}
                        className="min-h-[40px] px-3 rounded-xl border border-[#E8DFE0] bg-white hover:bg-[#FDF3F5] text-xs font-semibold text-[#1B1718] shrink-0"
                      >
                        {copiedGymId === gym.id ? (
                          <Check className="w-3.5 h-3.5 text-[#4E632B]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#1B1718] mb-1">
                      Member Discount *
                    </label>
                    <div className="flex gap-1.5">
                      <select
                        value={form.discountType}
                        onChange={(e) =>
                          setGymForms((prev) => ({
                            ...prev,
                            [gym.id]: {
                              ...prev[gym.id],
                              discountType: e.target.value as PromoDiscountType,
                            },
                          }))
                        }
                        aria-label={`${gym.name} discount type`}
                        className="min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-2.5 text-xs"
                      >
                        <option value="percent">% Off</option>
                        <option value="fixed">$ Off</option>
                      </select>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={form.discountAmount}
                        onChange={(e) =>
                          setGymForms((prev) => ({
                            ...prev,
                            [gym.id]: {
                              ...prev[gym.id],
                              discountAmount: e.target.value,
                            },
                          }))
                        }
                        aria-label={`${gym.name} discount amount`}
                        className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#1B1718] mb-1">
                      Min Subtotal $ (Optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="None (default $50 order min)"
                      value={form.minSubtotalDollars}
                      onChange={(e) =>
                        setGymForms((prev) => ({
                          ...prev,
                          [gym.id]: {
                            ...prev[gym.id],
                            minSubtotalDollars: e.target.value,
                          },
                        }))
                      }
                      className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#1B1718] mb-1">
                      Internal Partner Notes
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      placeholder="Contact name or verification notes"
                      value={form.notes}
                      onChange={(e) =>
                        setGymForms((prev) => ({
                          ...prev,
                          [gym.id]: { ...prev[gym.id], notes: e.target.value },
                        }))
                      }
                      className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#1B1718]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.appliesToOnline}
                      onChange={(e) =>
                        setGymForms((prev) => ({
                          ...prev,
                          [gym.id]: {
                            ...prev[gym.id],
                            appliesToOnline: e.target.checked,
                          },
                        }))
                      }
                      className="w-4 h-4 accent-[#C91852]"
                    />
                    <span>Online Orders</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.appliesToPopups}
                      onChange={(e) =>
                        setGymForms((prev) => ({
                          ...prev,
                          [gym.id]: {
                            ...prev[gym.id],
                            appliesToPopups: e.target.checked,
                          },
                        }))
                      }
                      className="w-4 h-4 accent-[#C91852]"
                    />
                    <span>Pop-Ups</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) =>
                        setGymForms((prev) => ({
                          ...prev,
                          [gym.id]: {
                            ...prev[gym.id],
                            active: e.target.checked,
                          },
                        }))
                      }
                      className="w-4 h-4 accent-[#4E632B]"
                    />
                    <span>Partner Active</span>
                  </label>
                </div>

                <div className="pt-3 border-t border-[#F1E6E9] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {gym.links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#9E1442] hover:underline inline-flex items-center gap-1 font-medium"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSaveGym(gym.id)}
                    className="min-h-[38px] px-4 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving…' : 'Save Private Code'}</span>
                  </button>
                </div>
                {existing?.minSubtotalCents ? (
                  <p className="text-[11px] text-[#625A5C]">
                    Minimum subtotal:{' '}
                    {formatCurrencyCents(existing.minSubtotalCents)}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
