import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Home,
  MapPin,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  estimateDistanceFromKitchenMiles,
  formatAddressSingleLine,
  isCompleteSavedAddress,
  normalizeSavedAddress,
  SERVICE_AREA_LABEL,
  validateSavedAddress,
} from '../lib/delivery';
import type { SavedAddress } from '../types';

const EMPTY_ADDRESS: SavedAddress = {
  street: '',
  unit: '',
  city: '',
  state: 'PA',
  zip: '',
  instructions: '',
};

function toDraft(addr: SavedAddress | null | undefined): SavedAddress {
  if (!addr) return { ...EMPTY_ADDRESS };
  return {
    street: addr.street || '',
    unit: addr.unit || '',
    city: addr.city || '',
    state: addr.state || 'PA',
    zip: addr.zip || '',
    instructions: addr.instructions || '',
  };
}

export const SavedAddressesSection: React.FC = () => {
  const { profile, saveUserAddresses } = useAuth();
  const [editing, setEditing] = useState<'home' | 'work' | null>(null);
  const [homeDraft, setHomeDraft] = useState<SavedAddress>(() =>
    toDraft(profile?.homeAddress)
  );
  const [workDraft, setWorkDraft] = useState<SavedAddress>(() =>
    toDraft(profile?.workAddress)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHomeDraft(toDraft(profile?.homeAddress));
    setWorkDraft(toDraft(profile?.workAddress));
  }, [profile?.homeAddress, profile?.workAddress]);

  const handleSaveSlot = async (
    slot: 'home' | 'work',
    e: React.FormEvent
  ) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    const draft = slot === 'home' ? homeDraft : workDraft;
    const label = slot === 'home' ? 'Home address' : 'Work address';
    const normalized = normalizeSavedAddress(draft);
    if (!normalized) {
      setError(`Please enter a complete ${label.toLowerCase()} or tap Clear.`);
      return;
    }
    const validationErr = validateSavedAddress(normalized, label);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setSaving(true);
    try {
      await saveUserAddresses(
        slot === 'home'
          ? { homeAddress: normalized }
          : { workAddress: normalized }
      );
      setFeedback(
        `${label} saved! Admins can now view it for your Monday deliveries, and it will auto-verify your 15-mile delivery radius at checkout.`
      );
      setEditing(null);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : `Could not save your ${label.toLowerCase()} right now.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleClearSlot = async (slot: 'home' | 'work') => {
    setFeedback(null);
    setError(null);
    setSaving(true);
    try {
      await saveUserAddresses(
        slot === 'home' ? { homeAddress: null } : { workAddress: null }
      );
      if (slot === 'home') setHomeDraft({ ...EMPTY_ADDRESS });
      else setWorkDraft({ ...EMPTY_ADDRESS });
      setFeedback(
        slot === 'home' ? 'Home address removed.' : 'Work address removed.'
      );
      setEditing(null);
    } catch {
      setError('Could not remove address right now.');
    } finally {
      setSaving(false);
    }
  };

  const renderSlotCard = (slot: 'home' | 'work') => {
    const isHome = slot === 'home';
    const Icon = isHome ? Home : Briefcase;
    const title = isHome ? 'Home Address' : 'Work Address';
    const saved = isHome ? profile?.homeAddress : profile?.workAddress;
    const hasSaved = isCompleteSavedAddress(saved);
    const isEditing = editing === slot;
    const draft = isHome ? homeDraft : workDraft;
    const setDraft = isHome ? setHomeDraft : setWorkDraft;

    const previewZip = isEditing ? draft.zip : saved?.zip;
    const radius = previewZip ? estimateDistanceFromKitchenMiles(previewZip) : null;

    return (
      <div
        key={slot}
        className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#EBC8D3] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-[#C91852]" />
            </div>
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#1F1D1E]">
                {title}
              </h3>
              <p className="text-[11px] text-[#625A5C]">
                {isHome
                  ? 'Primary residential drop-off'
                  : 'Office or workplace Monday drop-off'}
              </p>
            </div>
          </div>

          {!isEditing && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setError(null);
                  setDraft(toDraft(saved));
                  setEditing(slot);
                }}
                className="min-h-[34px] px-3 rounded-full bg-white border border-[#EBC8D3] text-[11px] font-semibold text-[#1F1D1E] hover:bg-[#FDF3F5] inline-flex items-center gap-1"
              >
                <Pencil className="w-3 h-3 text-[#C91852]" />
                <span>{hasSaved ? 'Edit' : 'Add'}</span>
              </button>
              {hasSaved && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleClearSlot(slot)}
                  aria-label={`Remove ${title.toLowerCase()}`}
                  className="min-h-[34px] w-[34px] rounded-full border border-[#E8DFE0] bg-white text-[#625A5C] hover:text-[#A51141] hover:border-[#EBC8D3] flex items-center justify-center disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {!isEditing ? (
          hasSaved ? (
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-[#1F1D1E] leading-snug">
                {formatAddressSingleLine(saved)}
              </p>
              {saved.instructions && (
                <p className="text-[#5C5255]">
                  Drop-off note: {saved.instructions}
                </p>
              )}
              {radius && radius.valid && (
                <p
                  className={`inline-flex items-center gap-1.5 font-semibold px-2.5 py-1 rounded-full ${
                    radius.beyondMaxRadius
                      ? 'bg-[#C91852] text-white'
                      : radius.withinRadius
                      ? 'bg-[#EEF2E6] text-[#3C4D20]'
                      : 'bg-[#FDF3F5] text-[#A51141]'
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{radius.zoneLabel}</span>
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#625A5C]">
              No {title.toLowerCase()} saved yet. Add it now for 1-tap Monday
              delivery checkout and automatic 15-mile radius verification.
            </p>
          )
        ) : (
          <form onSubmit={(e) => handleSaveSlot(slot, e)} className="space-y-3">
            <div>
              <label
                htmlFor={`${slot}-street`}
                className="block text-[11px] font-semibold text-[#1F1D1E] mb-1"
              >
                Street Address *
              </label>
              <input
                id={`${slot}-street`}
                type="text"
                required
                maxLength={140}
                value={draft.street}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, street: e.target.value }))
                }
                placeholder="123 Market St"
                className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor={`${slot}-unit`}
                  className="block text-[11px] font-semibold text-[#1F1D1E] mb-1"
                >
                  Apt / Suite / Floor (Optional)
                </label>
                <input
                  id={`${slot}-unit`}
                  type="text"
                  maxLength={40}
                  value={draft.unit || ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, unit: e.target.value }))
                  }
                  placeholder="Apt 4B or Suite 200"
                  className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor={`${slot}-city`}
                  className="block text-[11px] font-semibold text-[#1F1D1E] mb-1"
                >
                  City *
                </label>
                <input
                  id={`${slot}-city`}
                  type="text"
                  required
                  maxLength={80}
                  value={draft.city}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, city: e.target.value }))
                  }
                  placeholder="Philadelphia or Cherry Hill"
                  className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor={`${slot}-state`}
                  className="block text-[11px] font-semibold text-[#1F1D1E] mb-1"
                >
                  State *
                </label>
                <select
                  id={`${slot}-state`}
                  value={draft.state || 'PA'}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, state: e.target.value }))
                  }
                  className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
                >
                  <option value="PA">PA (Pennsylvania)</option>
                  <option value="NJ">NJ (New Jersey)</option>
                  <option value="DE">DE (Delaware)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor={`${slot}-zip`}
                  className="block text-[11px] font-semibold text-[#1F1D1E] mb-1"
                >
                  ZIP Code *
                </label>
                <input
                  id={`${slot}-zip`}
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={5}
                  value={draft.zip}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      zip: e.target.value.replace(/\D/g, '').slice(0, 5),
                    }))
                  }
                  placeholder="19103 or 08034"
                  className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${slot}-instructions`}
                className="block text-[11px] font-semibold text-[#1F1D1E] mb-1"
              >
                Delivery Instructions (Optional)
              </label>
              <input
                id={`${slot}-instructions`}
                type="text"
                maxLength={240}
                value={draft.instructions || ''}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    instructions: e.target.value,
                  }))
                }
                placeholder="Front porch, lobby desk, buzzer code…"
                className="w-full min-h-[40px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-sm"
              />
            </div>

            {radius && radius.valid && (
              <p
                className={`text-xs font-semibold px-3 py-2 rounded-xl border ${
                  radius.beyondMaxRadius
                    ? 'bg-[#FFF1F4] border-[#C91852] text-[#8E103A]'
                    : radius.withinRadius
                    ? 'bg-[#EEF2E6] border-[#CBD6B6] text-[#3C4D20]'
                    : 'bg-[#FDF3F5] border-[#EBC8D3] text-[#A51141]'
                }`}
              >
                {radius.zoneLabel}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] disabled:opacity-60"
              >
                {saving ? 'Saving…' : `Save ${title}`}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setEditing(null);
                  setError(null);
                }}
                className="min-h-[40px] px-4 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold text-[#4E4649]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    );
  };

  return (
    <section
      id="addresses"
      className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div>
        <p className="text-xs font-semibold text-[#C91852] mb-1">
          Monday Delivery Addresses · {SERVICE_AREA_LABEL}
        </p>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Saved Home &amp; Work Addresses
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Add your home or work address so Kate&apos;s team has it ready when
          your Monday order comes in and checkout automatically verifies your
          delivery radius. All orders are due Fridays by 11:59 PM ($50 minimum).
          Delivery is $10 within 15 miles (free over $100), +$10 for 15–25
          miles, with a 25-mile max delivery radius.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2"
        >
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderSlotCard('home')}
        {renderSlotCard('work')}
      </div>
    </section>
  );
};
