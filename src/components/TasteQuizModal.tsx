import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  recommendMealBundle,
  type TasteQuizDiet,
  type TasteQuizFlavor,
  type TasteQuizGoal,
} from '../lib/menuFun';
import { formatCurrencyCents, formatPrice } from '../lib/validation';
import { SmartImage } from './SmartImage';
import type { MenuItem } from '../types';

interface TasteQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  publishedItems: MenuItem[];
  stockMap?: Record<string, number>;
  orderingEnabled: boolean;
  onAddBundle: (items: MenuItem[]) => void;
  onViewDetails: (item: MenuItem) => void;
}

const GOAL_OPTIONS: Array<{
  id: TasteQuizGoal;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'high_protein',
    title: 'High Protein Fuel',
    subtitle: 'Hearty 30g–45g+ protein meals for workouts & busy days',
  },
  {
    id: 'lean_light',
    title: 'Lean & Light',
    subtitle: 'Lower-calorie, crisp, balanced plates under 500 cal',
  },
  {
    id: 'comfort',
    title: 'Kitchen Comfort Favorites',
    subtitle: 'Crowd-pleasing signature bowls, bakes, and warm classics',
  },
];

const FLAVOR_OPTIONS: Array<{
  id: TasteQuizFlavor;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'savory',
    title: 'Savory & Bold',
    subtitle: 'Buffalo, teriyaki, garlic-herb, roasted & seasoned proteins',
  },
  {
    id: 'fresh',
    title: 'Fresh & Crisp',
    subtitle: 'Bright lemon, tender greens, bowls & vibrant veggies',
  },
  {
    id: 'sweet',
    title: 'Sweet & Fruit-Forward',
    subtitle: 'Waffle bowls, fresh fruit cups, specialty drinks & treats',
  },
];

const DIET_OPTIONS: Array<{
  id: TasteQuizDiet;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'any',
    title: 'No Preference',
    subtitle: 'Show me the very best matches across the whole menu',
  },
  {
    id: 'gluten_free',
    title: 'Gluten-Free',
    subtitle: 'Prioritize dishes tagged Gluten-Free by Kate',
  },
  {
    id: 'dairy_free',
    title: 'Dairy-Free',
    subtitle: 'Prioritize dishes tagged Dairy-Free by Kate',
  },
  {
    id: 'low_carb',
    title: 'Low-Carb',
    subtitle: 'Prioritize ≤30g carb or Low-Carb tagged dishes',
  },
];

export const TasteQuizModal: React.FC<TasteQuizModalProps> = ({
  isOpen,
  onClose,
  publishedItems,
  stockMap,
  orderingEnabled,
  onAddBundle,
  onViewDetails,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [goal, setGoal] = useState<TasteQuizGoal>('high_protein');
  const [flavor, setFlavor] = useState<TasteQuizFlavor>('savory');
  const [diet, setDiet] = useState<TasteQuizDiet>('any');
  const [addedBundle, setAddedBundle] = useState(false);

  const result = useMemo(
    () =>
      recommendMealBundle(
        publishedItems,
        { goal, flavor, diet },
        stockMap,
        3
      ),
    [publishedItems, goal, flavor, diet, stockMap]
  );

  if (!isOpen) return null;

  const resetQuiz = () => {
    setStep(1);
    setAddedBundle(false);
  };

  const handleClose = () => {
    resetQuiz();
    onClose();
  };

  const handleAddAll = () => {
    const items = result.picks.map((p) => p.item);
    if (items.length === 0) return;
    onAddBundle(items);
    setAddedBundle(true);
    window.setTimeout(() => {
      handleClose();
    }, 600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="taste-quiz-title"
    >
      <div className="w-full max-w-lg bg-[#FCF7F6] rounded-t-[28px] sm:rounded-[28px] border border-[#EBC8D3] max-h-[90vh] overflow-y-auto shadow-[0_24px_64px_-18px_rgba(0,0,0,0.45)]">
        <div className="sticky top-0 z-10 bg-[#FCF7F6]/95 backdrop-blur-sm px-6 pt-5 pb-4 border-b border-[#EED9DF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1))}
                className="min-h-[36px] min-w-[36px] rounded-full border border-[#E8D5DA] bg-white flex items-center justify-center text-[#1B1718] hover:bg-[#FDF3F5]"
                aria-label="Previous step"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <p className="text-[11px] font-semibold text-[#C91852] uppercase tracking-wider">
                {step < 4 ? `Find My Meals · Step ${step} of 3` : 'Your Custom 3-Meal Bundle'}
              </p>
              <h2
                id="taste-quiz-title"
                className="font-display text-2xl sm:text-3xl font-semibold text-[#1B1718] leading-tight"
              >
                {step === 1 && 'What is your goal this week?'}
                {step === 2 && 'What flavor vibe sounds best?'}
                {step === 3 && 'Any dietary preference?'}
                {step === 4 && 'Picked fresh for your week'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#5C5255] hover:bg-[#FDF3F5] shrink-0"
            aria-label="Close meal quiz"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Progress Bar */}
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  step >= idx ? 'bg-[#C91852]' : 'bg-[#EED9DF]'
                }`}
              />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-3">
              {GOAL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setGoal(opt.id);
                    setStep(2);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                    goal === opt.id
                      ? 'bg-white border-[#C91852] shadow-sm'
                      : 'bg-white border-[#E8DFE0] hover:border-[#C91852]/60'
                  }`}
                >
                  <p className="font-display text-2xl font-semibold text-[#1B1718]">
                    {opt.title}
                  </p>
                  <p className="text-xs text-[#625A5C] mt-1 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              {FLAVOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFlavor(opt.id);
                    setStep(3);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                    flavor === opt.id
                      ? 'bg-white border-[#C91852] shadow-sm'
                      : 'bg-white border-[#E8DFE0] hover:border-[#C91852]/60'
                  }`}
                >
                  <p className="font-display text-2xl font-semibold text-[#1B1718]">
                    {opt.title}
                  </p>
                  <p className="text-xs text-[#625A5C] mt-1 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              {DIET_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDiet(opt.id);
                    setStep(4);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                    diet === opt.id
                      ? 'bg-white border-[#C91852] shadow-sm'
                      : 'bg-white border-[#E8DFE0] hover:border-[#C91852]/60'
                  }`}
                >
                  <p className="font-display text-2xl font-semibold text-[#1B1718]">
                    {opt.title}
                  </p>
                  <p className="text-xs text-[#625A5C] mt-1 leading-relaxed">
                    {opt.subtitle}
                  </p>
                </button>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              {result.picks.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E8DFE0] p-6 text-center space-y-2">
                  <UtensilsCrossed className="w-8 h-8 text-[#C91852] mx-auto" />
                  <p className="text-sm font-semibold text-[#1B1718]">
                    No published menu items are available yet
                  </p>
                  <p className="text-xs text-[#625A5C]">
                    Check back once this week&apos;s menu drops!
                  </p>
                </div>
              ) : (
                <>
                  {diet !== 'any' && !result.allDietMatched && (
                    <p className="text-xs text-[#5C5255] bg-[#FDF3F5] border border-[#EBC8D3] rounded-xl px-3.5 py-2.5">
                      We matched your dietary preference first and rounded out your 3-meal starter bundle with our closest kitchen favorites.
                    </p>
                  )}

                  <div className="space-y-3">
                    {result.picks.map(({ item, reason }) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3.5 p-3 rounded-2xl bg-white border border-[#E8DFE0]"
                      >
                        {item.imageUrl?.trim() ? (
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#FDF3F5] shrink-0">
                            <SmartImage
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                              fallbackLabel={item.name}
                            />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] flex items-center justify-center text-[#C91852] shrink-0">
                            <Sparkles className="w-5 h-5" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              handleClose();
                              onViewDetails(item);
                            }}
                            className="font-display text-xl font-semibold text-[#1B1718] hover:text-[#C91852] transition-colors text-left leading-tight block truncate w-full"
                          >
                            {item.name}
                          </button>
                          <p className="text-[11px] font-medium text-[#4E632B] mt-0.5 truncate">
                            {reason}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-xs text-[#625A5C] tabular-nums">
                            <span className="font-semibold text-[#1B1718]">
                              {formatPrice(item.priceCents, item.priceLabel)}
                            </span>
                            {item.nutrition?.calories != null && (
                              <span>
                                · {item.nutrition.calories} cal
                                {item.nutrition.proteinGrams != null
                                  ? ` / ${item.nutrition.proteinGrams}g P`
                                  : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bundle Totals Strip */}
                  <div className="grid grid-cols-3 gap-2.5 text-center rounded-2xl bg-white border border-[#EBC8D3] p-3.5 tabular-nums">
                    <div>
                      <p className="text-base font-bold text-[#1B1718]">
                        {result.totalPriceCents > 0
                          ? formatCurrencyCents(result.totalPriceCents)
                          : `${result.picks.length} dishes`}
                      </p>
                      <p className="text-[11px] text-[#625A5C]">Bundle Est.</p>
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#4E632B]">
                        {result.totalProtein > 0 ? `${result.totalProtein}g` : '—'}
                      </p>
                      <p className="text-[11px] text-[#625A5C]">Total Protein</p>
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#1B1718]">
                        {result.totalCalories > 0 ? `${result.totalCalories}` : '—'}
                      </p>
                      <p className="text-[11px] text-[#625A5C]">Total Cal</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                    {orderingEnabled && (
                      <button
                        type="button"
                        onClick={handleAddAll}
                        disabled={addedBundle}
                        className="flex-1 min-h-[46px] px-5 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:bg-[#4E632B]"
                      >
                        {addedBundle ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Added to Bag!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-4 h-4" />
                            <span>Add {result.picks.length}-Meal Bundle</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetQuiz}
                      className="min-h-[46px] px-5 rounded-full border border-[#E8D5DA] bg-white text-[#1B1718] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retake Quiz</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
