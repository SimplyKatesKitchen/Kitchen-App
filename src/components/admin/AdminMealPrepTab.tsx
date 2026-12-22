import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { formatEventDate, formatPrice } from '../../lib/validation';
import type {
  MealPrepPlan,
  PrepCadence,
  PublishStatus,
  SubscriptionStatus,
} from '../../types';

const SUB_STATUSES: SubscriptionStatus[] = [
  'requested',
  'active',
  'paused',
  'cancelled',
];

export const AdminMealPrepTab: React.FC = () => {
  const {
    mealPrepPlans,
    subscriptions,
    adminHealth,
    getStaffNote,
    saveStaffNote,
    createMealPrepPlan,
    updateMealPrepPlan,
    deleteMealPrepPlan,
    updateSubscriptionAdmin,
    deleteSubscription,
  } = useAppData();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mealsPerWeek, setMealsPerWeek] = useState('5');
  const [priceDollars, setPriceDollars] = useState('');
  const [priceLabel, setPriceLabel] = useState('');
  const [cadence, setCadence] = useState<PrepCadence>('weekly');
  const [highlights, setHighlights] = useState('');
  const [status, setStatus] = useState<PublishStatus>('published');
  const [sortOrder, setSortOrder] = useState('1');
  const [busy, setBusy] = useState(false);
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [subNotesDraft, setSubNotesDraft] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setMealsPerWeek('5');
    setPriceDollars('');
    setPriceLabel('');
    setCadence('weekly');
    setHighlights('');
    setStatus('published');
    setSortOrder(String(mealPrepPlans.length + 1));
  };

  const loadForEdit = (plan: MealPrepPlan) => {
    setEditingId(plan.id);
    setName(plan.name);
    setDescription(plan.description);
    setMealsPerWeek(String(plan.mealsPerWeek));
    setPriceDollars(
      typeof plan.priceCents === 'number' ? (plan.priceCents / 100).toFixed(2) : ''
    );
    setPriceLabel(plan.priceLabel || '');
    setCadence(plan.cadence);
    setHighlights(plan.highlights || '');
    setStatus(plan.status);
    setSortOrder(String(plan.sortOrder));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!name.trim() || !description.trim()) {
      setError('Plan name and description are required.');
      return;
    }
    const parsedPrice = priceDollars.trim()
      ? Math.round(Number(priceDollars) * 100)
      : null;
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      setError('Please enter a valid price amount.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        mealsPerWeek: Math.max(1, Math.min(50, Math.round(Number(mealsPerWeek) || 5))),
        priceCents: parsedPrice,
        priceLabel: priceLabel.trim() || undefined,
        cadence,
        highlights: highlights.trim() || undefined,
        status,
        sortOrder: Math.round(Number(sortOrder) || 1),
      };
      if (editingId) {
        await updateMealPrepPlan(editingId, payload);
        setMessage(`Updated plan "${payload.name}".`);
      } else {
        await createMealPrepPlan(payload);
        setMessage(`Created plan "${payload.name}".`);
      }
      resetForm();
    } catch {
      setError('Unable to save meal prep plan right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Meal Prep Plans &amp; Subscriptions
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Publish recurring prep options and manage customer subscription
          requests.
        </p>
      </div>

      {message && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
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

      {/* Plan Editor Form */}
      <form
        onSubmit={handleSavePlan}
        className="bg-white border border-[#E8DFE0] rounded-3xl p-6 sm:p-7 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            {editingId ? 'Edit Meal Prep Plan' : 'Add Meal Prep Plan'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#625A5C] hover:text-[#1F1D1E]"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Plan Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., 5-Meal Fresh Start"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Cadence
            </label>
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as PrepCadence)}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            >
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
            Description
          </label>
          <textarea
            rows={2}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
            placeholder="Describe what is included in this meal prep plan…"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Meals / Cycle
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={mealsPerWeek}
              onChange={(e) => setMealsPerWeek(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Price ($)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={priceDollars}
              onChange={(e) => setPriceDollars(e.target.value)}
              placeholder="Optional"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Price Label
            </label>
            <input
              type="text"
              value={priceLabel}
              onChange={(e) => setPriceLabel(e.target.value)}
              placeholder="e.g., per week"
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PublishStatus)}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
              Sort Order
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#1F1D1E] mb-1">
            Highlights (one per line, optional)
          </label>
          <textarea
            rows={2}
            value={highlights}
            onChange={(e) => setHighlights(e.target.value)}
            placeholder={'Fresh Sunday pickup\nRotating high-protein menu'}
            className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="min-h-[42px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] inline-flex items-center gap-2 disabled:opacity-60"
        >
          <Plus className="w-4 h-4" />
          <span>{editingId ? 'Save Changes' : 'Publish Plan'}</span>
        </button>
      </form>

      {/* Existing Plans List */}
      <section className="space-y-3">
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
          Plans ({mealPrepPlans.length})
        </h3>
        {mealPrepPlans.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            No meal prep plans created yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mealPrepPlans.map((plan) => (
              <article
                key={plan.id}
                className="bg-white border border-[#E8DFE0] rounded-2xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#4E632B] capitalize">
                      {plan.cadence} · {plan.mealsPerWeek} meals
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FDF3F5] text-[#C91852] font-semibold capitalize">
                      {plan.status}
                    </span>
                  </div>
                  <h4 className="font-display text-2xl font-semibold text-[#1F1D1E] mt-1">
                    {plan.name}
                  </h4>
                  <p className="text-xs font-semibold text-[#1F1D1E] mt-0.5">
                    {formatPrice(plan.priceCents, plan.priceLabel)}
                  </p>
                  <p className="text-xs text-[#625A5C] mt-1.5">
                    {plan.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-[#E8DFE0]">
                  <button
                    type="button"
                    onClick={() => loadForEdit(plan)}
                    className="min-h-[34px] px-3.5 rounded-full border border-[#E8DFE0] text-xs font-semibold hover:bg-[#FDF3F5]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteMealPrepPlan(plan.id);
                      setMessage(`Deleted plan "${plan.name}".`);
                    }}
                    className="min-h-[34px] px-3.5 rounded-full border border-[#EBC8D3] text-[#C91852] text-xs font-semibold hover:bg-[#FDF3F5] inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Customer Subscriptions */}
      <section className="space-y-3 pt-4 border-t border-[#E8DFE0]">
        <div className="flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-[#4E632B]" />
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Subscription Requests ({subscriptions.length})
          </h3>
        </div>
        {adminHealth.subscriptions.error && (
          <div
            role="alert"
            className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141] flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Subscriptions query issue: {adminHealth.subscriptions.error}
            </span>
          </div>
        )}
        {subscriptions.length === 0 ? (
          <p className="text-sm text-[#625A5C]">
            No customer subscription requests yet.
          </p>
        ) : (
          <div className="space-y-3">
            {subscriptions.map((sub) => {
              const currentStaffNote =
                subNotesDraft[sub.id] ??
                getStaffNote('mealPrepSubscriptions', sub.id, sub.adminNotes);
              const hasLegacyNote =
                typeof sub.adminNotes === 'string' &&
                sub.adminNotes.trim().length > 0;
              return (
                <article
                  key={sub.id}
                  className="bg-white border border-[#E8DFE0] rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#1F1D1E]">
                        {sub.planName}{' '}
                        <span className="text-xs font-normal text-[#625A5C]">
                          · {sub.customerName} ({sub.email} · {sub.phone})
                        </span>
                      </p>
                      <p className="text-xs text-[#625A5C] capitalize">
                        {sub.cadence} · {sub.mealsPerWeek} meals
                        {sub.startDate
                          ? ` · Start: ${formatEventDate(sub.startDate)}`
                          : ''}
                      </p>
                      {sub.dietaryNotes && (
                        <p className="text-xs text-[#5C5255]">
                          Customer dietary notes: {sub.dietaryNotes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={sub.status}
                        onChange={async (e) => {
                          await updateSubscriptionAdmin(sub.id, {
                            status: e.target.value as SubscriptionStatus,
                            startDate: sub.startDate ?? undefined,
                          });
                          setMessage(`Updated subscription for ${sub.customerName}.`);
                        }}
                        className="min-h-[36px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-semibold capitalize"
                      >
                        {SUB_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteSubscription(sub.id);
                          setMessage(`Removed subscription for ${sub.customerName}.`);
                        }}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#EBC8D3] text-[#C91852] hover:bg-[#FDF3F5]"
                        aria-label={`Delete subscription for ${sub.customerName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E8DFE0]">
                    <label className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#625A5C] mb-1">
                      <Lock className="w-3 h-3 text-[#4E632B]" />
                      <span>Private Staff Note (Admin Only)</span>
                      {hasLegacyNote && (
                        <span className="text-[10px] font-semibold text-[#A51141] bg-[#FDF3F5] px-2 py-0.5 rounded-full">
                          Legacy — save to move to private vault
                        </span>
                      )}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={currentStaffNote}
                        onChange={(e) =>
                          setSubNotesDraft((prev) => ({
                            ...prev,
                            [sub.id]: e.target.value,
                          }))
                        }
                        placeholder="Billing coordination, pickup reminders, kitchen notes…"
                        className="flex-1 min-h-[36px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs"
                      />
                      <button
                        type="button"
                        disabled={savingNoteId === sub.id}
                        onClick={async () => {
                          setSavingNoteId(sub.id);
                          setError(null);
                          setMessage(null);
                          try {
                            await saveStaffNote(
                              'mealPrepSubscriptions',
                              sub.id,
                              currentStaffNote
                            );
                            setMessage(
                              `Saved private staff note for ${sub.customerName}.`
                            );
                          } catch {
                            setError('Unable to save staff note right now.');
                          } finally {
                            setSavingNoteId(null);
                          }
                        }}
                        className="min-h-[36px] px-4 rounded-xl bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] disabled:opacity-50"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
