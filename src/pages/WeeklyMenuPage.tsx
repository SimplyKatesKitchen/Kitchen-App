
import {NutritionPlanner} from '../components/Nutrition'
import {useCycle} from '../lib/operations'
import {track} from '../lib/traffic'
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Heart, Search, ShoppingBag, Shuffle, Sparkles, X } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { AUTHENTIC_MEDIA, DIETARY_TAGS, MENU_CATEGORIES } from '../lib/constants';
import { DEFAULT_SHOP_STARTING_QTY } from '../lib/importedShopMenu';
import {
  MACRO_QUICK_FILTERS,
  countMacroFilterMatches,
  matchesAllMacroFilters,
  type MacroQuickFilterId,
} from '../lib/menuFun';
import { formatCurrencyCents, formatPrice } from '../lib/validation';
import { resolveServiceArea } from '../lib/delivery';
import { DropCountdownBanner } from '../components/DropCountdownBanner';
import { SmartImage } from '../components/SmartImage';
import { SpinMenuModal } from '../components/SpinMenuModal';
import { TasteQuizModal } from '../components/TasteQuizModal';
import type { DietaryTag, MenuCategory, MenuItem } from '../types';

export const WeeklyMenuPage: React.FC = () => {
  const {data:cycle,upcoming,closed}=useCycle()
  const { siteConfig, menuItems, loadingPublic } = useAppData();
  const { user, profile, toggleFavoriteMenuItem } = useAuth();
  const { addItem, openCart, itemCount, subtotalCents } = useCart();
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | 'Favorites' | MenuCategory
  >('All');
  const [selectedDietaryTag, setSelectedDietaryTag] = useState<
    'All' | DietaryTag
  >('All');
  const [activeMacroFilters, setActiveMacroFilters] = useState<
    MacroQuickFilterId[]
  >([]);
  const [spinOpen, setSpinOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [addedItemId, setAddedItemId] = useState<string | null>(null);
  const [favNotice, setFavNotice] = useState<string | null>(null);

  const toggleMacroFilter = (filterId: MacroQuickFilterId) => {
    setActiveMacroFilters((prev) =>
      prev.includes(filterId)
        ? prev.filter((id) => id !== filterId)
        : [...prev, filterId]
    );
  };

  const favoriteIds = useMemo(
    () =>
      new Set(
        Array.isArray(profile?.favoriteMenuIds) ? profile.favoriteMenuIds : []
      ),
    [profile?.favoriteMenuIds]
  );

  const handleToggleFavorite = async (
    e: React.MouseEvent,
    itemId: string
  ) => {
    e.stopPropagation();
    if (!user) {
      setFavNotice('Sign in from your Account page to save favorite menu items.');
      window.setTimeout(() => setFavNotice(null), 3500);
      return;
    }
    try {
      await toggleFavoriteMenuItem(itemId);
    } catch {
      setFavNotice('Could not update favorites right now. Please try again.');
      window.setTimeout(() => setFavNotice(null), 3500);
    }
  };

  const handleAddToBag = (item: MenuItem) => {
    addItem(item, 1);
    setAddedItemId(item.id);
    window.setTimeout(() => {
      setAddedItemId((prev) => (prev === item.id ? null : prev));
    }, 1600);
  };

  const handleAddBundleToBag = (items: MenuItem[]) => {
    items.forEach((item) => addItem(item, 1));
    openCart();
  };

  const publishedItems = useMemo(
    () => menuItems.filter((item) => item.status === 'published'),
    [menuItems]
  );

  const publishedFavoriteCount = useMemo(
    () => publishedItems.filter((item) => favoriteIds.has(item.id)).length,
    [publishedItems, favoriteIds]
  );

  const availableDietaryTags = useMemo(() => {
    const set = new Set<DietaryTag>();
    publishedItems.forEach((item) => {
      item.dietaryTags?.forEach((tag) => set.add(tag));
    });
    return DIETARY_TAGS.filter((tag) => set.has(tag));
  }, [publishedItems]);

  const baseFilteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedItems.filter((item) => {
      const catMatch =
        selectedCategory === 'All'
          ? true
          : selectedCategory === 'Favorites'
          ? favoriteIds.has(item.id)
          : item.category === selectedCategory;
      const dietMatch =
        selectedDietaryTag === 'All' ||
        Boolean(item.dietaryTags?.includes(selectedDietaryTag));
      const textMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.ingredients ?? '').toLowerCase().includes(q) ||
        (item.allergens ?? '').toLowerCase().includes(q) ||
        (item.dietaryTags ?? []).some((t) => t.toLowerCase().includes(q));
      return catMatch && dietMatch && textMatch;
    });
  }, [
    publishedItems,
    selectedCategory,
    selectedDietaryTag,
    searchQuery,
    favoriteIds,
  ]);

  const macroFilterCounts = useMemo(
    () =>
      countMacroFilterMatches(
        baseFilteredItems,
        activeMacroFilters,
        cycle.stock
      ),
    [baseFilteredItems, activeMacroFilters, cycle.stock]
  );

  const filteredItems = useMemo(
    () =>
      baseFilteredItems.filter((item) =>
        matchesAllMacroFilters(item, activeMacroFilters, cycle.stock)
      ),
    [baseFilteredItems, activeMacroFilters, cycle.stock]
  );

  const categoriesWithItems = useMemo(() => {
    const set = new Set(publishedItems.map((i) => i.category));
    return MENU_CATEGORIES.filter((c) => set.has(c));
  }, [publishedItems]);

  React.useEffect(()=>{
    if(!searchQuery.trim() || loadingPublic)return
    const timer=window.setTimeout(()=>track(filteredItems.length?'search':'empty_search'),700)
    return ()=>window.clearTimeout(timer)
  },[searchQuery,loadingPublic,filteredItems.length])
  return (
    <div>
      <DropCountdownBanner variant="menu" />
      <section className="bg-hero-blush border-b border-[#EED9DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-2">
                Weekly Menu · {resolveServiceArea(siteConfig.serviceArea)}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1B1718]">
                Freshly prepared weekly selections
              </h1>
              <p className="mt-4 text-base text-[#5C5255] leading-relaxed max-w-xl">
                Browse our current published offerings, ingredients, and
                verified nutritional details.
                {siteConfig.orderingEnabled
                  ? ' Pick-up & delivery are Mondays — all orders due Fridays by 11:59 PM ($50 minimum). Delivery is $10 within 15 miles (free over $100), +$10 for 15–25 miles (25-mile max radius).'
                  : ' Online order requests are currently paused — check back for our next drop.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {publishedItems.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setQuizOpen(true)}
                      className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Find My Meals Quiz</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpinOpen(true)}
                      className="min-h-[42px] px-5 rounded-full bg-white border border-[#EBC8D3] text-[#1B1718] text-xs font-semibold hover:bg-[#FDF3F5] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-[#C91852]" />
                      <span>Spin the Menu</span>
                    </button>
                  </>
                )}
                {siteConfig.orderingEnabled && itemCount > 0 && (
                  <button
                    type="button"
                    onClick={openCart}
                    className="min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>View Order Bag ({itemCount})</span>
                  </button>
                )}
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-2xl overflow-hidden border border-white/80 photo-frame aspect-[4/3] bg-[#FDF3F5]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.loadedWaffleBowl}
                  alt="Loaded waffle and fruit bowl"
                  className="w-full h-full object-cover"
                  fallbackLabel="Waffle Bowl"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-white/80 photo-frame aspect-[4/3] bg-[#FDF3F5]">
                <SmartImage
                  src={AUTHENTIC_MEDIA.tastingBoatsCrate}
                  alt="Lemon chicken, roasted broccoli, and rice tasting boats"
                  className="w-full h-full object-cover"
                  fallbackLabel="Tasting Boats"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-paper-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">

      <NutritionPlanner />
      {/* Interactive Filter Controls */}
      {publishedItems.length > 0 && (
        <div className="space-y-3 mb-6 pb-6 border-b border-[#E8DFE0]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === 'All'
                    ? 'bg-[#1F1D1E] text-white'
                    : 'bg-[#FDF3F5] text-[#625A5C] hover:text-[#1F1D1E]'
                }`}
              >
                All Items
              </button>
              {user && publishedFavoriteCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Favorites')}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                    selectedCategory === 'Favorites'
                      ? 'bg-[#C91852] text-white'
                      : 'bg-[#FDF3F5] text-[#C91852] hover:bg-[#F9E5EB]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      selectedCategory === 'Favorites' ? 'fill-white' : 'fill-[#C91852]'
                    }`}
                  />
                  <span>My Favorites ({publishedFavoriteCount})</span>
                </button>
              )}
              {categoriesWithItems.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? 'bg-[#1F1D1E] text-white'
                      : 'bg-[#FDF3F5] text-[#625A5C] hover:text-[#1F1D1E]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <Search className="w-4 h-4 text-[#625A5C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search menu…"
                className="w-full min-h-[42px] pl-10 pr-4 rounded-full border border-[#E8DFE0] bg-white text-sm text-[#1F1D1E] placeholder:text-[#8F8588]"
                aria-label="Search menu items"
              />
            </div>
          </div>

          {/* 1-Tap Macro & Allergen Quick Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
            <span className="text-[11px] font-semibold text-[#625A5C] mr-1 whitespace-nowrap shrink-0">
              Quick Filters:
            </span>
            {MACRO_QUICK_FILTERS.map((f) => {
              const active = activeMacroFilters.includes(f.id);
              const count = macroFilterCounts[f.id] ?? 0;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleMacroFilter(f.id)}
                  aria-pressed={active}
                  title={f.description}
                  className={`min-h-[34px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 tabular-nums ${
                    active
                      ? 'bg-[#C91852] text-white'
                      : 'bg-white border border-[#E8DFE0] text-[#4E4649] hover:border-[#C91852]/50 hover:text-[#1F1D1E]'
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={
                      active ? 'text-white/85' : 'text-[#8F8588]'
                    }
                  >
                    · {count}
                  </span>
                </button>
              );
            })}
            {activeMacroFilters.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveMacroFilters([])}
                className="min-h-[34px] px-3 rounded-full text-[11px] font-semibold text-[#C91852] hover:bg-[#FDF3F5] whitespace-nowrap shrink-0 transition-colors"
              >
                Clear ({activeMacroFilters.length})
              </button>
            )}
          </div>

          {availableDietaryTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
              <span className="text-[11px] font-semibold text-[#625A5C] mr-1 whitespace-nowrap">
                Dietary:
              </span>
              <button
                type="button"
                onClick={() => setSelectedDietaryTag('All')}
                className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedDietaryTag === 'All'
                    ? 'bg-[#4E632B] text-white'
                    : 'bg-white border border-[#E8DFE0] text-[#5C5255] hover:border-[#CBD6B6]'
                }`}
              >
                Any
              </button>
              {availableDietaryTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setSelectedDietaryTag((prev) => (prev === tag ? 'All' : tag))
                  }
                  className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedDietaryTag === tag
                      ? 'bg-[#4E632B] text-white'
                      : 'bg-white border border-[#E8DFE0] text-[#5C5255] hover:border-[#CBD6B6]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {favNotice && (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-[#F0D5DC] bg-[#FDF3F5] px-4 py-3 text-xs font-medium text-[#1F1D1E] flex items-center justify-between gap-3"
        >
          <span>{favNotice}</span>
          <button
            type="button"
            onClick={() => setFavNotice(null)}
            className="text-[#625A5C] hover:text-[#1F1D1E]"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Dynamic Published Menu Grid */}
      {loadingPublic ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 mb-16">
          {filteredItems.map((item) => {
            const hasPhoto = Boolean(item.imageUrl && item.imageUrl.trim());
            const liveStock = Object.hasOwn(cycle.stock, item.id)
              ? cycle.stock[item.id]
              : item.id.startsWith('shop_')
              ? DEFAULT_SHOP_STARTING_QTY
              : null;
            const canOrder =
              siteConfig.orderingEnabled && !closed && !upcoming &&
              item.availability !== 'sold_out' &&
              liveStock !== 0;
            const justAdded = addedItemId === item.id;
            const isFav = favoriteIds.has(item.id);
            return (
              <article
                key={item.id}
                className="group relative bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden flex flex-col card-lift"
              >
                <button
                  type="button"
                  onClick={(e) => handleToggleFavorite(e, item.id)}
                  className={`absolute top-3.5 right-3.5 z-10 min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center shadow-sm transition-colors ${
                    isFav
                      ? 'bg-[#C91852] text-white'
                      : hasPhoto
                      ? 'bg-white/95 text-[#625A5C] hover:text-[#C91852]'
                      : 'bg-[#FDF3F5] border border-[#EBC8D3]/70 text-[#625A5C] hover:text-[#C91852]'
                  }`}
                  aria-label={
                    isFav
                      ? `Remove ${item.name} from favorites`
                      : `Save ${item.name} to favorites`
                  }
                  aria-pressed={isFav}
                >
                  <Heart
                    className={`w-4 h-4 ${isFav ? 'fill-white' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {track('product',item.id); if(searchQuery.trim())track('search_open',item.id);setActiveItem(item)}}
                  className="text-left flex-1 flex flex-col"
                >
                  {hasPhoto && (
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#FDF3F5]">
                      <SmartImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        fallbackLabel={item.name}
                      />
                    </div>
                  )}
                  <div className="p-6 pb-4 flex-1 flex flex-col">
                    <div
                      className={`flex flex-wrap items-center gap-2 text-xs text-[#625A5C] mb-1.5 ${
                        !hasPhoto ? 'pr-12' : ''
                      }`}
                    >
                      <span>{item.category}</span>
                      {liveStock !== null && liveStock > 0 && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums border ${
                            liveStock <= 5
                              ? 'bg-[#FDF3F5] border-[#EBC8D3] text-[#C91852]'
                              : 'bg-[#EEF2E6] border-[#CBD6B6] text-[#3C4D20]'
                          }`}
                        >
                          {liveStock} left
                        </span>
                      )}
                      {(item.availability === 'sold_out' || liveStock === 0) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#C91852] font-semibold">
                            Sold Out
                          </span>
                        </>
                      )}
                      {item.availability === 'seasonal' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#4E632B] font-medium">
                            Seasonal
                          </span>
                        </>
                      )}
                      {item.isDevelopmentSample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#8F8588] font-medium">
                            Sample Test Item
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#1F1D1E]">
                      {item.name}
                    </h2>
                    <p className="mt-2 text-sm text-[#625A5C] line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                    {item.nutrition && item.nutrition.calories != null && (
                      <p className="mt-2 text-xs font-medium text-[#4E632B] tabular-nums">
                        {item.nutrition.calories} cal
                        {item.nutrition.proteinGrams != null
                          ? ` · ${item.nutrition.proteinGrams}g P`
                          : ''}
                        {item.nutrition.carbsGrams != null
                          ? ` · ${item.nutrition.carbsGrams}g C`
                          : ''}
                        {item.nutrition.fatGrams != null
                          ? ` · ${item.nutrition.fatGrams}g F`
                          : ''}
                      </p>
                    )}
                    {item.dietaryTags && item.dietaryTags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.dietaryTags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full bg-[#EEF2E6] text-[#3C4D20] text-[10px] font-semibold"
                          >
                            {tag}
                          </span>
                        ))}
                        {item.dietaryTags.length > 3 && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FCF9F7] border border-[#E8DFE0] text-[#625A5C] text-[10px] font-medium">
                            +{item.dietaryTags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </button>

                <div className="px-6 pb-6 pt-4 border-t border-[#E8DFE0] flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#1F1D1E] tabular-nums">
                    {formatPrice(item.priceCents, item.priceLabel)}
                  </span>
                  <div className="flex items-center gap-2">
                    {canOrder ? (
                      <button
                        type="button"
                        onClick={() => handleAddToBag(item)}
                        className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                          justAdded
                            ? 'bg-[#4E632B] text-white'
                            : 'bg-[#C91852] text-white hover:bg-[#A51141]'
                        }`}
                      >
                        {justAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add to Bag</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {track('product',item.id); if(searchQuery.trim())track('search_open',item.id);setActiveItem(item)}}
                        className="text-xs font-medium text-[#C91852] hover:underline"
                      >
                        View details
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl bg-white border border-[#E8DFE0] p-8 sm:p-10 mb-14 text-center">
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E] mb-2">
            {publishedItems.length === 0
              ? 'Weekly menu coming soon'
              : 'No menu items match your filter'}
          </h2>
          <p className="text-sm text-[#625A5C] max-w-md mx-auto leading-relaxed">
            {publishedItems.length === 0
              ? 'When Kate publishes this week’s menu from the Admin Dashboard, every item will appear right here with ingredients and availability.'
              : 'Try clearing your search or selecting a different category.'}
          </p>
          {publishedItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSelectedDietaryTag('All');
                setActiveMacroFilters([]);
                setSearchQuery('');
              }}
              className="mt-5 min-h-[42px] px-5 rounded-full bg-[#FDF3F5] text-[#C91852] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Fresh from Our Kitchen — Authentic Photo Strip */}
      <section className="pt-4 pb-10">
        <div className="mb-5">
          <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-1">
            From Our Kitchen
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#1B1718]">
            Prepared fresh for weekly drops &amp; events
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          <div className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.tastingBoatsCrate}
              alt="Lemon chicken, roasted broccoli, and rice tasting boats styled on a wooden crate"
              className="w-full h-full object-cover"
              fallbackLabel="Tasting Boats"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.lemonGarnishDetail}
              alt="Fresh lemon garnish being placed onto hot tasting boats"
              className="w-full h-full object-cover"
              fallbackLabel="Fresh Garnish"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.katePlatingStation}
              alt="Kate plating dishes beside the warming station and fresh lemons"
              className="w-full h-full object-cover object-top"
              fallbackLabel="Plating Station"
            />
          </div>
          <div className="rounded-2xl overflow-hidden border border-[#E8DFE0] bg-[#FDF3F5] photo-frame aspect-[4/3]">
            <SmartImage
              src={AUTHENTIC_MEDIA.kateServingGuest}
              alt="Kate serving a tasting boat to a guest"
              className="w-full h-full object-cover object-top"
              fallbackLabel="Live Service"
            />
          </div>
        </div>
      </section>

      {/* Authentic Supplied Menu Showcase Flyer */}
      <section className="pt-8 border-t border-[#E8DFE0]">
        <div className="mb-6">
          <p className="text-xs font-semibold text-[#4E632B] mb-1">
            Brand Menu Showcase
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Signature Simply Kate&apos;s favorites
          </h2>
          <p className="mt-2 text-sm text-[#625A5C] max-w-xl">
            From our official kitchen menu graphic — current availability and
            weekly pricing are always updated by our administrators above.
          </p>
        </div>
        <div className="rounded-3xl overflow-hidden border border-[#E8DFE0] bg-white photo-frame">
          <SmartImage
            src={siteConfig.menuFlyerUrl || AUTHENTIC_MEDIA.menuFlyer}
            alt="Simply Kate's illustrated signature menu showcase"
            className="w-full h-auto object-contain"
            fallbackLabel="Simply Kate's Menu Flyer"
          />
        </div>
      </section>
        </div>
      </div>

      {/* Item Detail Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-item-detail-title"
        >
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-[#E8DFE0] max-h-[90vh] overflow-y-auto">
            {activeItem.imageUrl?.trim() ? (
              <div className="relative aspect-[4/3] w-full bg-[#FDF3F5]">
                <SmartImage
                  src={activeItem.imageUrl}
                  alt={activeItem.name}
                  className="w-full h-full object-cover"
                  fallbackLabel={activeItem.name}
                />
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleToggleFavorite(e, activeItem.id)}
                    className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full shadow-sm transition-colors ${
                      favoriteIds.has(activeItem.id)
                        ? 'bg-[#C91852] text-white'
                        : 'bg-white/95 text-[#625A5C] hover:text-[#C91852]'
                    }`}
                    aria-label={
                      favoriteIds.has(activeItem.id)
                        ? `Remove ${activeItem.name} from favorites`
                        : `Save ${activeItem.name} to favorites`
                    }
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        favoriteIds.has(activeItem.id) ? 'fill-white' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveItem(null)}
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full bg-white/95 text-[#1F1D1E] hover:bg-white shadow-sm"
                    aria-label="Close item details"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 px-6 pt-5 pb-0">
                <button
                  type="button"
                  onClick={(e) => handleToggleFavorite(e, activeItem.id)}
                  className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full border transition-colors ${
                    favoriteIds.has(activeItem.id)
                      ? 'bg-[#C91852] border-[#C91852] text-white'
                      : 'bg-[#FDF3F5] border-[#EBC8D3] text-[#625A5C] hover:text-[#C91852]'
                  }`}
                  aria-label={
                    favoriteIds.has(activeItem.id)
                      ? `Remove ${activeItem.name} from favorites`
                      : `Save ${activeItem.name} to favorites`
                  }
                >
                  <Heart
                    className={`w-4 h-4 ${
                      favoriteIds.has(activeItem.id) ? 'fill-white' : ''
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#1F1D1E] hover:bg-[#F9E5EB]"
                  aria-label="Close item details"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            <div className="p-6 sm:p-7 space-y-5">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#625A5C] mb-1">
                  <span>{activeItem.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">
                    {activeItem.availability.replace('_', ' ')}
                  </span>
                  {activeItem.isDevelopmentSample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Sample Test Item</span>
                    </>
                  )}
                </div>
                <div className="flex items-start justify-between gap-4">
                  <h2
                    id="menu-item-detail-title"
                    className="font-display text-3xl font-semibold text-[#1F1D1E]"
                  >
                    {activeItem.name}
                  </h2>
                  <p className="text-lg font-semibold text-[#1F1D1E] tabular-nums shrink-0">
                    {formatPrice(activeItem.priceCents, activeItem.priceLabel)}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#625A5C] leading-relaxed">
                {activeItem.description}
              </p>

              {activeItem.dietaryTags && activeItem.dietaryTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeItem.dietaryTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full bg-[#EEF2E6] border border-[#CBD6B6] text-[#3C4D20] text-[11px] font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {activeItem.ingredients && (
                <div className="pt-4 border-t border-[#E8DFE0]">
                  <h3 className="font-sans text-xs font-semibold text-[#1F1D1E] mb-1.5">
                    Ingredients
                  </h3>
                  <p className="text-sm text-[#625A5C] leading-relaxed">
                    {activeItem.ingredients}
                  </p>
                </div>
              )}

              {activeItem.allergens && (
                <div className="rounded-2xl border border-[#EBC8D3] bg-[#FDF3F5] px-4 py-3 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#C91852] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-sans text-xs font-semibold text-[#A51141]">
                      Allergen Notice
                    </h3>
                    <p className="text-xs text-[#5C5255] mt-0.5 leading-relaxed">
                      {activeItem.allergens}
                    </p>
                  </div>
                </div>
              )}

              {activeItem.nutrition &&
                (activeItem.nutrition.calories != null ||
                  activeItem.nutrition.proteinGrams != null ||
                  activeItem.nutrition.carbsGrams != null ||
                  activeItem.nutrition.fatGrams != null) && (
                  <div className="pt-4 border-t border-[#E8DFE0]">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-sans text-xs font-semibold text-[#1F1D1E]">
                        Nutrition Facts
                      </h3>
                      {activeItem.nutrition.verified && (
                        <span className="text-xs text-[#4E632B] font-medium">
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-3 text-center">
                      <div className="rounded-xl bg-[#FDF3F5] p-3">
                        <p className="text-base font-semibold tabular-nums text-[#1F1D1E]">
                          {activeItem.nutrition.calories ?? '—'}
                        </p>
                        <p className="text-[11px] text-[#625A5C]">Calories</p>
                      </div>
                      <div className="rounded-xl bg-[#FDF3F5] p-3">
                        <p className="text-base font-semibold tabular-nums text-[#1F1D1E]">
                          {activeItem.nutrition.proteinGrams != null
                            ? `${activeItem.nutrition.proteinGrams}g`
                            : '—'}
                        </p>
                        <p className="text-[11px] text-[#625A5C]">Protein</p>
                      </div>
                      <div className="rounded-xl bg-[#FDF3F5] p-3">
                        <p className="text-base font-semibold tabular-nums text-[#1F1D1E]">
                          {activeItem.nutrition.carbsGrams != null
                            ? `${activeItem.nutrition.carbsGrams}g`
                            : '—'}
                        </p>
                        <p className="text-[11px] text-[#625A5C]">Carbs</p>
                      </div>
                      <div className="rounded-xl bg-[#FDF3F5] p-3">
                        <p className="text-base font-semibold tabular-nums text-[#1F1D1E]">
                          {activeItem.nutrition.fatGrams != null
                            ? `${activeItem.nutrition.fatGrams}g`
                            : '—'}
                        </p>
                        <p className="text-[11px] text-[#625A5C]">Fat</p>
                      </div>
                    </div>
                  </div>
                )}

              <div className="flex flex-col sm:flex-row gap-3">
                {siteConfig.orderingEnabled && activeItem.availability !== 'sold_out' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleAddToBag(activeItem);
                      setActiveItem(null);
                      openCart();
                    }}
                    className="flex-1 min-h-[46px] rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Bag</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  className="flex-1 min-h-[46px] rounded-full bg-[#1F1D1E] text-white text-sm font-medium hover:bg-[#3A3537] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <SpinMenuModal
        isOpen={spinOpen}
        onClose={() => setSpinOpen(false)}
        publishedItems={publishedItems}
        stockMap={cycle.stock}
        orderingEnabled={siteConfig.orderingEnabled && !closed && !upcoming}
        initialFilter={
          activeMacroFilters.find((f) =>
            ['high_protein', 'under_500', 'gluten_free', 'dairy_free'].includes(f)
          ) ?? 'any'
        }
        onAddToBag={handleAddToBag}
        onViewDetails={(item) => setActiveItem(item)}
      />
      <TasteQuizModal
        isOpen={quizOpen}
        onClose={() => setQuizOpen(false)}
        publishedItems={publishedItems}
        stockMap={cycle.stock}
        orderingEnabled={siteConfig.orderingEnabled && !closed && !upcoming}
        onAddBundle={handleAddBundleToBag}
        onViewDetails={(item) => setActiveItem(item)}
      />

      {/* Sticky Mobile Quick-Bag Bar (shown only when bag has items on mobile) */}
      {siteConfig.orderingEnabled && itemCount > 0 && (
        <div className="md:hidden fixed bottom-[68px] left-3 right-3 z-30 pointer-events-none">
          <button
            type="button"
            onClick={openCart}
            className="pointer-events-auto w-full min-h-[48px] px-5 rounded-full bg-[#1B1718] text-white border border-[#EBC8D3]/30 shadow-[0_12px_32px_-8px_rgba(27,23,24,0.65)] flex items-center justify-between gap-3 text-xs font-semibold hover:bg-[#C91852] transition-colors"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <ShoppingBag className="w-4 h-4 text-[#F7B9CC]" />
              <span>View Order Bag</span>
            </span>
            <span className="tabular-nums text-[#F7C7D6] whitespace-nowrap">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
              {subtotalCents > 0 ? ` · ${formatCurrencyCents(subtotalCents)}` : ''}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
