import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEFAULT_BRAND_MEDIA_LIBRARY } from '../../lib/constants';
import { isSafeUrl } from '../../lib/validation';
import { SmartImage } from '../SmartImage';
import type { MediaCategory, SiteConfig } from '../../types';

const SLOT_OPTIONS: Array<{ key: keyof SiteConfig; label: string }> = [
  { key: 'heroImageUrl', label: 'Hero Photo' },
  { key: 'featuredMealImageUrl', label: 'Featured Meal Photo' },
  { key: 'cateringImageUrl', label: 'Catering Photo' },
  { key: 'popUpImageUrl', label: 'Pop-Up Photo' },
  { key: 'menuFlyerUrl', label: 'Menu Flyer' },
];

export const AdminMediaTab: React.FC = () => {
  const {
    siteConfig,
    mediaAssets,
    saveSiteConfig,
    createMediaAsset,
    deleteMediaAsset,
  } = useAppData();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState<MediaCategory>('menu');
  const [altText, setAltText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const assignToSlot = async (slotKey: keyof SiteConfig, rawUrl: string) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await saveSiteConfig({ [slotKey]: rawUrl });
      const label = SLOT_OPTIONS.find((s) => s.key === slotKey)?.label || slotKey;
      setStatusMsg(`Updated ${label}.`);
    } catch {
      setErrorMsg('Could not update branding slot.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    if (!title.trim() || !url.trim() || !isSafeUrl(url)) {
      setErrorMsg('Please provide a title and a valid https:// or / URL.');
      return;
    }
    setBusy(true);
    try {
      await createMediaAsset({
        title,
        url,
        category,
        altText: altText || title,
        isVideo: url.toLowerCase().endsWith('.mp4'),
        featured: false,
      });
      setTitle('');
      setUrl('');
      setAltText('');
      setStatusMsg('Added media reference to your library.');
    } catch {
      setErrorMsg('Could not add media reference.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
          Branding &amp; Photos
        </h2>
        <p className="mt-1 text-sm text-[#625A5C]">
          Manage your authentic Simply Kate&apos;s photography, logos, videos,
          and storefront image slots.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-sm text-[#3C4D20] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-sm text-[#A51141]">
          {errorMsg}
        </div>
      )}

      {/* Authentic Supplied Library */}
      <div>
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E] mb-4">
          Authentic Supplied Brand Media
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {DEFAULT_BRAND_MEDIA_LIBRARY.map((item) => (
            <div
              key={item.key}
              className="bg-white border border-[#E8DFE0] rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#FDF3F5] overflow-hidden">
                {item.isVideo ? (
                  <video
                    src={item.url}
                    controls
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <SmartImage
                    src={item.rawPath}
                    alt={item.altText}
                    className={`w-full h-full ${
                      item.category === 'branding' || item.category === 'qr'
                        ? 'object-contain p-4 bg-white'
                        : 'object-cover'
                    }`}
                  />
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-[#625A5C] capitalize">
                    {item.category}
                    {item.isVideo ? ' · Video' : ''}
                  </p>
                  <p className="font-semibold text-sm text-[#1F1D1E]">
                    {item.title}
                  </p>
                </div>

                {!item.isVideo && item.category !== 'branding' && item.category !== 'qr' && (
                  <div className="flex flex-wrap gap-1.5">
                    {SLOT_OPTIONS.map((slot) => {
                      const active = siteConfig[slot.key] === item.rawPath;
                      return (
                        <button
                          key={slot.key}
                          type="button"
                          disabled={busy}
                          onClick={() => assignToSlot(slot.key, item.rawPath)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                            active
                              ? 'bg-[#C91852] border-[#C91852] text-white'
                              : 'border-[#E8DFE0] text-[#625A5C] hover:border-[#C91852] hover:text-[#C91852]'
                          }`}
                        >
                          {active ? `Active: ${slot.label}` : `Set ${slot.label}`}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add External Media Reference */}
      <form
        onSubmit={handleAddMedia}
        className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-4"
      >
        <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
          Add Additional Photo Reference
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Title *"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Image URL (https:// or /) *"
            maxLength={500}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MediaCategory)}
            className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
          >
            <option value="menu">Menu</option>
            <option value="hero">Hero</option>
            <option value="catering">Catering</option>
            <option value="popup">Pop-Up</option>
            <option value="branding">Branding</option>
            <option value="qr">QR</option>
            <option value="video">Video</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="min-h-[42px] px-5 rounded-full bg-[#1F1D1E] text-white text-xs font-semibold hover:bg-[#3A3537] inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Reference</span>
          </button>
        </div>
        <input
          type="text"
          placeholder="Accessible alt text description (optional)"
          maxLength={240}
          value={altText}
          onChange={(e) => setAltText(e.target.value)}
          className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
        />
      </form>

      {mediaAssets.length > 0 && (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl divide-y divide-[#E8DFE0]">
          {mediaAssets.map((asset) => (
            <div
              key={asset.id}
              className="p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#FDF3F5] shrink-0">
                  <SmartImage
                    src={asset.url}
                    alt={asset.altText}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{asset.title}</p>
                  <p className="text-xs text-[#625A5C] truncate">{asset.url}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteMediaAsset(asset.id)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full border border-[#E8DFE0] text-[#C91852] hover:bg-[#FDF3F5]"
                aria-label={`Remove ${asset.title}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
