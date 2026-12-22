import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';

export const AdminBusinessTab: React.FC = () => {
  const { siteConfig, saveSiteConfig } = useAppData();
  const [form, setForm] = useState(siteConfig);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(siteConfig);
  }, [siteConfig]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      await saveSiteConfig(form);
      setSavedMsg('Business information saved and published.');
    } catch {
      setErrorMsg('Could not save business information. Please verify your entries.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Business Information
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Configure verified contact details, hours, policies, social links,
            and page introductions. Leave blank until finalized.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[42px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] disabled:opacity-60 self-start sm:self-auto"
        >
          {saving ? 'Saving…' : 'Save Business Info'}
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-sm text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-sm text-[#A51141]">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Business Name
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tagline</label>
            <input
              type="text"
              maxLength={180}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Public Contact Email
            </label>
            <input
              type="email"
              maxLength={160}
              value={form.contactEmail || ''}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              placeholder="Unset"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              maxLength={40}
              value={form.contactPhone || ''}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              placeholder="Unset"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Service Area / City
            </label>
            <input
              type="text"
              maxLength={200}
              value={form.serviceArea || ''}
              onChange={(e) => setForm({ ...form, serviceArea: e.target.value })}
              placeholder="Unset"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Instagram Handle
            </label>
            <input
              type="text"
              maxLength={80}
              value={form.instagramHandle || ''}
              onChange={(e) =>
                setForm({ ...form, instagramHandle: e.target.value })
              }
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Instagram URL
            </label>
            <input
              type="url"
              maxLength={300}
              value={form.instagramUrl || ''}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Website URL
            </label>
            <input
              type="url"
              maxLength={300}
              value={form.websiteUrl || ''}
              onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Venmo URL (Optional)
            </label>
            <input
              type="url"
              maxLength={300}
              value={form.venmoUrl || ''}
              onChange={(e) => setForm({ ...form, venmoUrl: e.target.value })}
              placeholder="https://venmo.com/u/…"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Stripe Payment Link URL (Optional)
            </label>
            <input
              type="url"
              maxLength={300}
              value={form.stripePaymentLinkUrl || ''}
              onChange={(e) =>
                setForm({ ...form, stripePaymentLinkUrl: e.target.value })
              }
              placeholder="https://buy.stripe.com/…"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Payment &amp; Pickup Instructions (Optional)
          </label>
          <textarea
            rows={2}
            maxLength={1000}
            value={form.paymentInstructions || ''}
            onChange={(e) =>
              setForm({ ...form, paymentInstructions: e.target.value })
            }
            placeholder="Shown after order confirmation (e.g., include order number in Venmo/Stripe note)…"
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Operating Hours
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={form.operatingHours || ''}
            onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
            placeholder="Add verified hours when ready…"
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Pickup Time Windows (Optional)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            value={form.pickupWindows || ''}
            onChange={(e) => setForm({ ...form, pickupWindows: e.target.value })}
            placeholder="One slot per line or comma-separated (e.g. Sunday 4:00–6:00 PM, Monday 11:00 AM–1:00 PM)…"
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
          />
          <p className="mt-1 text-[11px] text-[#625A5C]">
            When filled in, customers can choose a preferred pickup window in
            their order bag. Leave blank to hide the selector.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">About Story</label>
          <textarea
            rows={3}
            maxLength={3000}
            value={form.aboutStory || ''}
            onChange={(e) => setForm({ ...form, aboutStory: e.target.value })}
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Meal Prep Intro
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={form.mealPrepIntro || ''}
              onChange={(e) =>
                setForm({ ...form, mealPrepIntro: e.target.value })
              }
              className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Pop-Up Events Intro
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={form.popUpIntro || ''}
              onChange={(e) => setForm({ ...form, popUpIntro: e.target.value })}
              className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Catering Intro
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={form.cateringIntro || ''}
              onChange={(e) =>
                setForm({ ...form, cateringIntro: e.target.value })
              }
              className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            Policies &amp; Allergen Notes
          </label>
          <textarea
            rows={3}
            maxLength={2000}
            value={form.policiesNote || ''}
            onChange={(e) => setForm({ ...form, policiesNote: e.target.value })}
            placeholder="Add verified business policies when finalized…"
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
          />
        </div>
      </div>
    </form>
  );
};
