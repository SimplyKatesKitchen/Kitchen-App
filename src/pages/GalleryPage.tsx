import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Instagram,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { DEFAULT_BRAND_MEDIA_LIBRARY, resolveAssetPath } from '../lib/constants';
import { SmartImage } from '../components/SmartImage';
import type { MediaCategory, RoutePath } from '../types';

interface GalleryPageProps {
  navigate: (route: RoutePath) => void;
}

type GalleryFilter = 'all' | 'catering' | 'popup' | 'menu' | 'video';

interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  altText: string;
  src: string;
  category: MediaCategory;
  filterBucket: Exclude<GalleryFilter, 'all'>;
  categoryLabel: string;
  isVideo: boolean;
  featured: boolean;
  source: 'uploaded' | 'builtin';
  objectPositionClass?: string;
}

const EXCLUDED_BUILTIN_UTILITY_KEYS = new Set([
  'logo-pink-brush',
  'logo-ivory-banner',
  'pink-qr-card',
  'botanical-qr',
]);

const BUILTIN_OBJECT_POSITION: Record<string, string> = {
  'kate-founder-portrait': 'object-[50%_68%]',
  'kate-serving-guest': 'object-top',
  'kate-chalkboard-table': 'object-top',
  'kate-plating-station': 'object-top',
  'kate-plating-alt': 'object-top',
  'kate-chalkboard-alt': 'object-top',
};

const FILTER_TABS: Array<{ id: GalleryFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'catering', label: 'Catering & Events' },
  { id: 'popup', label: 'Pop-Ups' },
  { id: 'menu', label: 'Menu & Bowls' },
  { id: 'video', label: 'Videos' },
];

function mapCategoryToBucket(
  category: MediaCategory,
  isVideo: boolean
): Exclude<GalleryFilter, 'all'> {
  if (isVideo || category === 'video') return 'video';
  if (category === 'catering' || category === 'branding') return 'catering';
  if (category === 'popup') return 'popup';
  return 'menu';
}

function getCategoryLabel(category: MediaCategory, isVideo: boolean): string {
  if (isVideo || category === 'video') return 'Kitchen Reel';
  switch (category) {
    case 'catering':
      return 'Catering';
    case 'popup':
      return 'Pop-Up Event';
    case 'hero':
      return 'Featured';
    case 'menu':
      return 'Menu & Bowls';
    case 'branding':
      return 'Behind the Kitchen';
    case 'qr':
      return 'Kitchen Info';
    default:
      return 'Gallery';
  }
}

export const GalleryPage: React.FC<GalleryPageProps> = ({ navigate }) => {
  const { isAdmin } = useAuth();
  const { siteConfig, mediaAssets, loadingPublic } = useAppData();
  const [activeFilter, setActiveFilter] = useState<GalleryFilter>('all');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hiddenSet = useMemo(
    () => new Set(siteConfig.hiddenMediaKeys ?? []),
    [siteConfig.hiddenMediaKeys]
  );

  const galleryItems = useMemo<GalleryItem[]>(() => {
    const uploadedItems: GalleryItem[] = mediaAssets
      .filter((asset) => asset.showInGallery !== false)
      .map((asset) => ({
        id: `uploaded_${asset.id}`,
        title: asset.title,
        caption: asset.caption || '',
        altText: asset.altText || asset.title,
        src: asset.url,
        category: asset.category,
        filterBucket: mapCategoryToBucket(asset.category, asset.isVideo),
        categoryLabel: getCategoryLabel(asset.category, asset.isVideo),
        isVideo: Boolean(asset.isVideo),
        featured: Boolean(asset.featured),
        source: 'uploaded' as const,
      }));

    const builtInItems: GalleryItem[] = DEFAULT_BRAND_MEDIA_LIBRARY.filter(
      (item) =>
        !EXCLUDED_BUILTIN_UTILITY_KEYS.has(item.key) &&
        !hiddenSet.has(item.key)
    ).map((item) => ({
      id: `builtin_${item.key}`,
      title: item.title,
      caption: item.altText,
      altText: item.altText,
      src: item.rawPath,
      category: item.category,
      filterBucket: mapCategoryToBucket(item.category, item.isVideo),
      categoryLabel: getCategoryLabel(item.category, item.isVideo),
      isVideo: Boolean(item.isVideo),
      featured: item.key === 'kate-founder-portrait' || item.key === 'hero-fruit-cup',
      source: 'builtin' as const,
      objectPositionClass: BUILTIN_OBJECT_POSITION[item.key],
    }));

    // Uploaded featured items first, then other uploaded items, then built-in photography
    const sortedUploaded = [...uploadedItems].sort((a, b) =>
      a.featured === b.featured ? 0 : a.featured ? -1 : 1
    );

    return [...sortedUploaded, ...builtInItems];
  }, [mediaAssets, hiddenSet]);

  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return galleryItems;
    return galleryItems.filter((item) => item.filterBucket === activeFilter);
  }, [galleryItems, activeFilter]);

  const photoCount = useMemo(
    () => galleryItems.filter((i) => !i.isVideo).length,
    [galleryItems]
  );
  const videoCount = useMemo(
    () => galleryItems.filter((i) => i.isVideo).length,
    [galleryItems]
  );

  // Close lightbox if filtered items change out from under it
  useEffect(() => {
    if (lightboxIndex !== null && lightboxIndex >= filteredItems.length) {
      setLightboxIndex(null);
    }
  }, [filteredItems.length, lightboxIndex]);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filteredItems.length]);

  const activeLightboxItem =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;

  return (
    <div>
      {/* Editorial Header */}
      <section className="bg-hero-blush border-b border-[#EED9DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 md:pt-16 md:pb-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="rule-hairline text-xs font-semibold text-[#C91852] mb-3">
                Simply Kate&apos;s Gallery
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#1B1718] leading-[1.03]">
                From our kitchen to your table
              </h1>
              <p className="mt-4 text-base text-[#5C5255] leading-relaxed">
                Explore fresh weekly bowls, live tasting tables, community
                pop-ups, and custom catering spreads prepared by hand.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#5C5255] tabular-nums">
                <span>
                  {photoCount} {photoCount === 1 ? 'Photo' : 'Photos'}
                </span>
                {videoCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {videoCount} {videoCount === 1 ? 'Video Reel' : 'Video Reels'}
                    </span>
                  </>
                )}
                {siteConfig.instagramUrl && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={siteConfig.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#C91852] hover:underline"
                    >
                      <Instagram className="w-3.5 h-3.5" />
                      <span>{siteConfig.instagramHandle || '@simplykates_'}</span>
                    </a>
                  </>
                )}
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="min-h-[44px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30] transition-colors inline-flex items-center gap-2 self-start lg:self-auto whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Upload or Manage Photos</span>
              </button>
            )}
          </div>

          {/* Category Filter Strip */}
          <div
            role="tablist"
            aria-label="Filter gallery by category"
            className="mt-8 pt-6 border-t border-[#E8D5DA] flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto pb-1"
          >
            {FILTER_TABS.map((tab) => {
              const count =
                tab.id === 'all'
                  ? galleryItems.length
                  : galleryItems.filter((item) => item.filterBucket === tab.id)
                      .length;
              const selected = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveFilter(tab.id);
                    setLightboxIndex(null);
                  }}
                  className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    selected
                      ? 'bg-[#1B1718] text-white'
                      : 'bg-white/85 border border-[#E8D5DA] text-[#5C5255] hover:border-[#C91852] hover:text-[#1B1718]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      selected ? 'text-[#F7C7D6]' : 'text-[#8F8588]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Media-First Editorial Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {loadingPublic && galleryItems.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[4/3] rounded-3xl bg-[#FDF3F5] border border-[#E8DFE0] animate-pulse"
              />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#E8DFE0] p-12 text-center max-w-xl mx-auto space-y-4">
            <ImageIcon className="w-9 h-9 text-[#C91852]/70 mx-auto stroke-[1.5]" />
            <h2 className="font-display text-2xl font-semibold text-[#1B1718]">
              No media in this category yet
            </h2>
            <p className="text-sm text-[#625A5C]">
              Check another category above or follow{' '}
              {siteConfig.instagramHandle || '@simplykates_'} for the latest
              kitchen moments.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#342E30]"
            >
              Show all gallery media
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredItems.map((item, idx) => {
              const isHeroTile =
                activeFilter === 'all' &&
                idx === 0 &&
                !item.isVideo &&
                filteredItems.length >= 5;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`group relative text-left rounded-3xl overflow-hidden border border-[#E8DCE0] bg-[#FDF3F5] photo-frame focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C91852] ${
                    isHeroTile
                      ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 aspect-[4/3] lg:aspect-auto lg:min-h-[520px]'
                      : 'aspect-[4/3]'
                  }`}
                >
                  {item.isVideo ? (
                    <div className="relative w-full h-full bg-[#1B1718]">
                      <video
                        src={resolveAssetPath(item.src)}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-500"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                        <span className="w-14 h-14 rounded-full bg-white/95 text-[#1B1718] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                          <Play className="w-6 h-6 ml-0.5 fill-[#1B1718]" />
                        </span>
                      </div>
                    </div>
                  ) : (
                    <SmartImage
                      src={item.src}
                      alt={item.altText}
                      className={`w-full h-full object-cover ${
                        item.objectPositionClass || 'object-center'
                      } group-hover:scale-[1.03] transition-transform duration-500`}
                      fallbackLabel={item.title}
                      eager={idx < 4}
                    />
                  )}

                  {/* Subtle bottom editorial caption overlay */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B1718]/85 via-[#1B1718]/40 to-transparent px-5 pt-12 pb-4 text-white">
                    <div className="flex items-center gap-2 text-[11px] font-medium text-[#F7C7D6]">
                      {item.isVideo && <Film className="w-3.5 h-3.5 shrink-0" />}
                      <span>{item.categoryLabel}</span>
                    </div>
                    <p
                      className={`mt-0.5 font-display font-semibold leading-snug text-white ${
                        isHeroTile ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                      }`}
                    >
                      {item.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Editorial Footer CTA Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-[32px] bg-charcoal-editorial text-[#FAF5F3] p-8 md:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="rule-hairline text-xs font-semibold text-[#F7B9CC]">
              Bring Simply Kate&apos;s to Your Next Event
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
              Custom spreads &amp; fresh weekly meals
            </h2>
            <p className="text-sm text-[#D7CACF] leading-relaxed">
              See something you love? Explore this week&apos;s menu lineup or
              share your upcoming event details for a custom catering proposal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('catering')}
              className="min-h-[46px] px-6 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Request Catering</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('menu')}
              className="min-h-[46px] px-6 rounded-full border border-white/30 text-white text-sm font-semibold hover:bg-white hover:text-[#1B1718] transition-colors whitespace-nowrap"
            >
              Explore Weekly Menu
            </button>
          </div>
        </div>
      </section>

      {/* Fullscreen High-Contrast Lightbox Modal */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#050505]/95 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-3 text-xs text-[#D6C9CD] tabular-nums">
              <span>
                {lightboxIndex + 1} / {filteredItems.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#F7C7D6] font-medium">
                {activeLightboxItem.categoryLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="min-h-[44px] min-w-[44px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Center Media Stage */}
          <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredItems.length) %
                      filteredItems.length
                  )
                }
                className="absolute left-0 sm:left-2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-white/12 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                aria-label="Previous item"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <div className="max-w-5xl max-h-full w-full flex items-center justify-center px-12 sm:px-16">
              {activeLightboxItem.isVideo ? (
                <video
                  key={activeLightboxItem.id}
                  src={resolveAssetPath(activeLightboxItem.src)}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[72vh] max-w-full rounded-2xl bg-black shadow-2xl"
                />
              ) : (
                <SmartImage
                  src={activeLightboxItem.src}
                  alt={activeLightboxItem.altText}
                  className="max-h-[72vh] max-w-full w-auto h-auto object-contain rounded-2xl shadow-2xl"
                  fallbackLabel={activeLightboxItem.title}
                  eager
                />
              )}
            </div>

            {filteredItems.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                }
                className="absolute right-0 sm:right-2 z-10 min-h-[44px] min-w-[44px] rounded-full bg-white/12 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                aria-label="Next item"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Caption Footer */}
          <div className="max-w-3xl mx-auto text-center space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
              {activeLightboxItem.title}
            </h2>
            {activeLightboxItem.caption &&
              activeLightboxItem.caption !== activeLightboxItem.title && (
                <p className="text-xs sm:text-sm text-[#D6C9CD] leading-relaxed">
                  {activeLightboxItem.caption}
                </p>
              )}
          </div>
        </div>
      )}
    </div>
  );
};
