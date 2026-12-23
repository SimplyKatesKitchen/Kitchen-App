import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, RefreshCw, ShoppingBag, Shuffle, X } from 'lucide-react';
import {
  isItemInStock,
  matchesMacroFilter,
  pickSurpriseMenuItem,
  type MacroQuickFilterId,
} from '../lib/menuFun';
import { formatPrice } from '../lib/validation';
import { SmartImage } from './SmartImage';
import type { MenuItem } from '../types';

interface SpinMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  publishedItems: MenuItem[];
  stockMap: Record<string, number>;
  orderingEnabled: boolean;
  initialFilter?: MacroQuickFilterId | 'any';
  onAddToBag: (item: MenuItem) => void;
  onViewDetails: (item: MenuItem) => void;
}

const SPIN_PRESETS: Array<{ id: MacroQuickFilterId | 'any'; label: string }> = [
  { id: 'any', label: 'Any In-Stock' },
  { id: 'high_protein', label: '35g+ Protein' },
  { id: 'under_500', label: 'Under 500 cal' },
  { id: 'gluten_free', label: 'Gluten-Free' },
  { id: 'dairy_free', label: 'Dairy-Free' },
];

export const SpinMenuModal: React.FC<SpinMenuModalProps> = ({
  isOpen,
  onClose,
  publishedItems,
  stockMap,
  orderingEnabled,
  initialFilter = 'any',
  onAddToBag,
  onViewDetails,
}) => {
  const [preset, setPreset] = useState<MacroQuickFilterId | 'any'>(initialFilter);
  const [spinning, setSpinning] = useState(false);
  const [displayItem, setDisplayItem] = useState<MenuItem | null>(null);
  const [settledItem, setSettledItem] = useState<MenuItem | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const eligibleItems = useMemo(() => {
    const inStock = publishedItems.filter((item) =>
      isItemInStock(item, stockMap)
    );
    if (preset === 'any') return inStock;
    return inStock.filter((item) => matchesMacroFilter(item, preset, stockMap));
  }, [publishedItems, stockMap, preset]);

  const runSpin = (
    pool: MenuItem[],
    previousId?: string | null
  ) => {
    clearTimers();
    setJustAdded(false);
    if (pool.length === 0) {
      setSpinning(false);
      setDisplayItem(null);
      setSettledItem(null);
      return;
    }

    const winner = pickSurpriseMenuItem(pool, previousId);
    if (!winner) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || pool.length === 1) {
      setSpinning(false);
      setDisplayItem(winner);
      setSettledItem(winner);
      return;
    }

    setSpinning(true);
    setSettledItem(null);

    // Decelerating reel ticks (~960ms total) using compositor-only transitions
    const delays = [65, 130, 200, 280, 370, 475, 595, 735, 900];
    delays.forEach((delay, idx) => {
      const id = window.setTimeout(() => {
        const isLast = idx === delays.length - 1;
        if (isLast) {
          setDisplayItem(winner);
          setSettledItem(winner);
          setSpinning(false);
        } else {
          const preview = pickSurpriseMenuItem(pool, null);
          if (preview) setDisplayItem(preview);
        }
      }, delay);
      timersRef.current.push(id);
    });
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }
    setPreset(initialFilter);
  }, [isOpen, initialFilter]);

  useEffect(() => {
    if (!isOpen) return;
    runSpin(eligibleItems, null);
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preset]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const active = displayItem;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spin-menu-title"
    >
      <div className="w-full max-w-lg bg-[#FCF9F7] rounded-t-3xl sm:rounded-3xl border border-[#EBC8D3] overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-hero-blush border-b border-[#EBC8D3] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#C91852]">
              Craving Picker
            </p>
            <h2
              id="spin-menu-title"
              className="font-display text-3xl font-semibold text-[#1B1718]"
            >
              Spin the Weekly Menu
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-full bg-white/90 border border-[#EBC8D3] text-[#1B1718] flex items-center justify-center hover:bg-white transition-colors"
            aria-label="Close craving picker"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Preset Filter Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SPIN_PRESETS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreset(opt.id)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  preset === opt.id
                    ? 'bg-[#1F1D1E] text-white'
                    : 'bg-white border border-[#E8DFE0] text-[#5C5255] hover:border-[#C91852]/40'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Spotlight Result Card */}
          {eligibleItems.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E8DFE0] p-7 text-center space-y-3">
              <p className="font-display text-2xl font-semibold text-[#1B1718]">
                No in-stock dishes match that filter
              </p>
              <p className="text-sm text-[#625A5C]">
                Switch back to Any In-Stock to spin across all available meals.
              </p>
              <button
                type="button"
                onClick={() => setPreset('any')}
                className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors"
              >
                Spin All In-Stock
              </button>
            </div>
          ) : active ? (
            <div
              className={`rounded-2xl bg-white border overflow-hidden transition-transform duration-200 ${
                spinning
                  ? 'border-[#EBC8D3] scale-[0.99] opacity-90'
                  : 'border-[#C91852]/45 scale-100 opacity-100 shadow-sm'
              }`}
            >
              {active.imageUrl?.trim() && (
                <div className="aspect-[16/10] w-full bg-[#FDF3F5] overflow-hidden">
                  <SmartImage
                    src={active.imageUrl}
                    alt={active.name}
                    className="w-full h-full object-cover"
                    fallbackLabel={active.name}
                  />
                </div>
              )}
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[#625A5C]">
                  <span>
                    {spinning ? 'Picking your meal…' : `Kitchen Pick · ${active.category}`}
                  </span>
                  <span className="font-semibold text-[#1B1718] tabular-nums">
                    {formatPrice(active.priceCents, active.priceLabel)}
                  </span>
                </div>
                <h3 className="font-display text-3xl font-semibold text-[#1B1718] leading-tight">
                  {active.name}
                </h3>
                <p className="text-sm text-[#5C5255] line-clamp-2 leading-relaxed">
                  {active.description}
                </p>

                {active.nutrition &&
                  (active.nutrition.calories != null ||
                    active.nutrition.proteinGrams != null) && (
                    <div className="pt-2 border-t border-[#F0E4E7] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#4E632B] tabular-nums">
                      {active.nutrition.calories != null && (
                        <span>{active.nutrition.calories} cal</span>
                      )}
                      {active.nutrition.proteinGrams != null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{active.nutrition.proteinGrams}g protein</span>
                        </>
                      )}
                      {active.nutrition.carbsGrams != null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{active.nutrition.carbsGrams}g carbs</span>
                        </>
                      )}
                      {active.nutrition.fatGrams != null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{active.nutrition.fatGrams}g fat</span>
                        </>
                      )}
                    </div>
                  )}

                {active.dietaryTags && active.dietaryTags.length > 0 && (
                  <p className="text-xs text-[#625A5C]">
                    {active.dietaryTags.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          ) : null}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={spinning || eligibleItems.length === 0}
              onClick={() => runSpin(eligibleItems, settledItem?.id)}
              className="min-h-[46px] px-5 rounded-full border border-[#1F1D1E] bg-white text-[#1F1D1E] text-sm font-semibold hover:bg-[#FDF3F5] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`}
              />
              <span>{spinning ? 'Spinning…' : 'Spin Again'}</span>
            </button>

            {settledItem && orderingEnabled && (
              <button
                type="button"
                onClick={() => {
                  onAddToBag(settledItem);
                  setJustAdded(true);
                  window.setTimeout(() => setJustAdded(false), 1800);
                }}
                className={`flex-1 min-h-[46px] px-5 rounded-full text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                  justAdded
                    ? 'bg-[#4E632B] text-white'
                    : 'bg-[#C91852] text-white hover:bg-[#A51141]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag</span>
                  </>
                )}
              </button>
            )}
          </div>

          {settledItem && (
            <div className="flex items-center justify-between text-xs text-[#625A5C] pt-1">
              <span>
                Drawing from {eligibleItems.length} in-stock{' '}
                {eligibleItems.length === 1 ? 'dish' : 'dishes'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewDetails(settledItem);
                }}
                className="font-semibold text-[#C91852] hover:underline inline-flex items-center gap-1"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Full ingredients &amp; allergens</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
