import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Dumbbell,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import {
  GYM_AFFILIATES,
  formatGymDiscountLabel,
  getGymAffiliateById,
  isValidGymAffiliateId,
  normalizeGymCode,
} from '../lib/affiliates';
import { formatCurrencyCents } from '../lib/validation';
import type { GymAffiliateId, GymMembership, RoutePath } from '../types';

export const ACCOUNT_FOCUS_GYM_STORAGE_KEY = 'sk_account_focus_gym';

interface AccountMembershipsSectionProps {
  navigate: (route: RoutePath) => void;
}

export const AccountMembershipsSection: React.FC<AccountMembershipsSectionProps> = ({
  navigate,
}) => {
  const { user, profile } = useAuth();
  const { myGymMemberships, submitGymMembership, removeMyGymMembership } =
    useAppData();

  const sectionRef = useRef<HTMLElement | null>(null);
  const [selectedGymId, setSelectedGymId] =
    useState<GymAffiliateId>('club-sweat');
  const [codeInput, setCodeInput] = useState('');
  const [memberNote, setMemberNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const focused = sessionStorage.getItem(ACCOUNT_FOCUS_GYM_STORAGE_KEY);
      if (focused) {
        sessionStorage.removeItem(ACCOUNT_FOCUS_GYM_STORAGE_KEY);
        if (isValidGymAffiliateId(focused)) {
          setSelectedGymId(focused);
        }
        window.setTimeout(() => {
          sectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  if (!user) return null;

  const membershipByGym = new Map<GymAffiliateId, GymMembership>(
    myGymMemberships.map((m) => [m.gymId, m])
  );
  const selectedExisting = membershipByGym.get(selectedGymId);
  const isSelectedApproved = selectedExisting?.status === 'approved';
  const approvedCount = myGymMemberships.filter(
    (m) => m.status === 'approved'
  ).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    const cleaned = normalizeGymCode(codeInput);
    if (cleaned.length < 2) {
      setError('Enter the private discount code given to you by your gym.');
      return;
    }
    setBusy(true);
    try {
      await submitGymMembership({
        gymId: selectedGymId,
        submittedCode: cleaned,
        memberNote: memberNote.trim() || undefined,
      });
      const gymName = getGymAffiliateById(selectedGymId)?.name || 'your gym';
      setFeedback(
        `Submitted your ${gymName} code for admin approval. Once we confirm your gym membership, your discount will activate automatically on your account.`
      );
      setCodeInput('');
      setMemberNote('');
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not submit your gym code right now. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEditPendingOrDenied = (m: GymMembership) => {
    setSelectedGymId(m.gymId);
    setCodeInput(m.submittedCode || '');
    setMemberNote(m.memberNote || '');
    setFeedback(null);
    setError(null);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleRemove = async (membershipId: string) => {
    setRemovingId(membershipId);
    setFeedback(null);
    setError(null);
    try {
      await removeMyGymMembership(membershipId);
      setFeedback('Gym membership entry removed from your account.');
    } catch {
      setError('Unable to remove this membership right now.');
    } finally {
      setRemovingId(null);
    }
  };

  const memberDisplayName =
    profile?.displayName || user.displayName || user.email || 'Member';

  return (
    <section
      id="memberships"
      ref={sectionRef}
      className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-6 scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8DFE0]">
        <div>
          <p className="text-xs font-semibold text-[#C91852] inline-flex items-center gap-1.5 mb-1">
            <Dumbbell className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Memberships · Private Partner Perks</span>
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Gym Partner Memberships
          </h2>
          <p className="mt-1 text-sm text-[#625A5C] max-w-2xl">
            Member of Club Sweat, GFiT Cherry Hill, Laughing Buddha, or The Firm?
            Attach the private code from your studio here. Once our team confirms
            your active membership, your discount unlocks for online orders and
            pop-ups.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('affiliates')}
          className="min-h-[40px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#9E1442] hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 whitespace-nowrap"
        >
          <span>Meet Our 4 Partner Gyms</span>
          <ArrowRight className="w-3.5 h-3.5" />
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

      {/* Existing attached gym memberships */}
      {myGymMemberships.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#625A5C]">
            <span className="font-semibold text-[#1F1D1E]">
              Your Linked Gym Memberships ({myGymMemberships.length})
            </span>
            {approvedCount > 0 && (
              <span className="font-semibold text-[#4E632B]">
                {approvedCount} active member{' '}
                {approvedCount === 1 ? 'perk' : 'perks'} ready for checkout &amp;
                pop-ups
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {myGymMemberships.map((m) => {
              const gymProfile = getGymAffiliateById(m.gymId);
              const discountText = formatGymDiscountLabel(
                m.discountType,
                m.discountValue
              );

              if (m.status === 'approved') {
                return (
                  <div
                    key={m.id}
                    className="rounded-3xl bg-charcoal-editorial text-[#FAF5F3] p-5 sm:p-6 border border-white/15 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#A9CE74]">
                          <BadgeCheck className="w-4 h-4" />
                          <span>Verified Gym Member Pass</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F7C7D6]">
                            Online &amp; Pop-Ups
                          </span>
                        </div>
                        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                          {m.gymName}
                        </h3>
                        <p className="text-xs text-[#D6C9CD]">
                          Member: <strong className="text-white">{memberDisplayName}</strong>
                          {gymProfile?.cityRegion ? ` · ${gymProfile.cityRegion}` : ''}
                        </p>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <p className="font-display text-3xl font-semibold text-[#F7C7D6]">
                          {discountText}
                        </p>
                        {m.approvedCode && (
                          <p className="text-xs font-mono text-[#D6C9CD] mt-0.5">
                            Code: {m.approvedCode}
                          </p>
                        )}
                        {m.minSubtotalCents && m.minSubtotalCents > 0 ? (
                          <p className="text-[11px] text-[#B9AAB0] mt-0.5">
                            Min. order {formatCurrencyCents(m.minSubtotalCents)}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#D6C9CD] leading-relaxed">
                        Apply in 1 tap inside your bag at online checkout or show
                        this verified pass at any Simply Kate&apos;s pop-up table.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('menu')}
                        className="min-h-[38px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        Order with Member Discount
                      </button>
                    </div>
                  </div>
                );
              }

              const isDenied = m.status === 'denied';
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isDenied
                      ? 'bg-[#FDF3F5] border-[#EBC8D3]'
                      : 'bg-[#FCF9F7] border-[#E8DFE0]'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                      {isDenied ? (
                        <span className="inline-flex items-center gap-1 text-[#A51141]">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Not Approved</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#9E1442]">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Pending Admin Verification</span>
                        </span>
                      )}
                      <span className="text-[#8F8588]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-[#1F1D1E]">
                        {m.submittedCode}
                      </span>
                    </div>
                    <p className="font-display text-2xl font-semibold text-[#1F1D1E]">
                      {m.gymName}
                    </p>
                    {m.memberNote && (
                      <p className="text-xs text-[#625A5C]">
                        Your note: {m.memberNote}
                      </p>
                    )}
                    {isDenied && m.adminNotes ? (
                      <p className="text-xs font-medium text-[#A51141]">
                        Kitchen note: {m.adminNotes}
                      </p>
                    ) : !isDenied ? (
                      <p className="text-xs text-[#625A5C]">
                        We&apos;ll verify your membership with {m.gymName} and
                        unlock your discount on this account once confirmed.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditPendingOrDenied(m)}
                      className="min-h-[38px] px-3.5 rounded-full bg-white border border-[#E8DFE0] text-xs font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isDenied ? 'Update & Resubmit' : 'Edit Code'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={removingId === m.id}
                      onClick={() => handleRemove(m.id)}
                      className="min-h-[38px] px-3 rounded-full text-xs font-semibold text-[#8F8588] hover:text-[#C91852] hover:bg-white inline-flex items-center gap-1 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Attach a Gym Partner Code Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#FCF9F7] border border-[#E8DFE0] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <KeyRound
            className="w-5 h-5 text-[#C91852] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-sans text-sm font-semibold text-[#1F1D1E]">
              Attach a Partner Gym Code
            </h3>
            <p className="text-xs text-[#625A5C] mt-0.5">
              Select your gym and enter the private member code given to you by
              their staff. Codes are private and require admin confirmation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {GYM_AFFILIATES.map((gym) => {
            const existing = membershipByGym.get(gym.id);
            const active = selectedGymId === gym.id;
            return (
              <button
                key={gym.id}
                type="button"
                onClick={() => {
                  setSelectedGymId(gym.id);
                  setError(null);
                  setFeedback(null);
                }}
                className={`text-left rounded-2xl border p-3.5 transition-colors ${
                  active
                    ? 'bg-[#1F1D1E] border-[#1F1D1E] text-white'
                    : 'bg-white border-[#E8DFE0] text-[#1F1D1E] hover:border-[#C91852]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{gym.name}</span>
                  {existing && (
                    <span
                      className={`text-[11px] font-semibold ${
                        existing.status === 'approved'
                          ? active
                            ? 'text-[#A9CE74]'
                            : 'text-[#4E632B]'
                          : existing.status === 'denied'
                          ? active
                            ? 'text-[#F7C7D6]'
                            : 'text-[#A51141]'
                          : active
                          ? 'text-[#F7C7D6]'
                          : 'text-[#C91852]'
                      }`}
                    >
                      {existing.status === 'approved'
                        ? 'Approved'
                        : existing.status === 'denied'
                        ? 'Denied'
                        : 'Pending'}
                    </span>
                  )}
                </div>
                <p
                  className={`text-xs mt-0.5 truncate ${
                    active ? 'text-[#D6C9CD]' : 'text-[#625A5C]'
                  }`}
                >
                  {gym.cityRegion}
                </p>
              </button>
            );
          })}
        </div>

        {isSelectedApproved ? (
          <div className="rounded-xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              Your <strong>{selectedExisting.gymName}</strong> membership is
              already approved and active on your account.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="gym-membership-code"
                className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
              >
                Private Code From Your Gym *
              </label>
              <input
                id="gym-membership-code"
                type="text"
                required
                maxLength={32}
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(normalizeGymCode(e.target.value));
                  setError(null);
                }}
                placeholder="ENTER PRIVATE GYM CODE"
                className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-white px-3.5 text-sm font-mono uppercase"
              />
            </div>
            <div>
              <label
                htmlFor="gym-membership-note"
                className="block text-xs font-semibold text-[#1F1D1E] mb-1.5"
              >
                Name on Gym Roster / Location (Optional)
              </label>
              <input
                id="gym-membership-note"
                type="text"
                maxLength={300}
                value={memberNote}
                onChange={(e) => setMemberNote(e.target.value)}
                placeholder="Helps us verify your membership faster"
                className="w-full min-h-[44px] rounded-xl border border-[#E8DFE0] bg-white px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {!isSelectedApproved && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-[#625A5C]">
              Need your gym&apos;s private code? Ask the front desk or coach at
              your studio.
            </p>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              {busy
                ? 'Submitting…'
                : selectedExisting
                ? 'Update & Resubmit for Approval'
                : 'Submit for Verification'}
            </button>
          </div>
        )}
      </form>
    </section>
  );
};
