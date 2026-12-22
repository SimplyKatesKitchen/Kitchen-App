import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { DEFAULT_BRAND_MEDIA_LIBRARY, resolveAssetPath } from '../../lib/constants';
import {
  compressImageFile,
  deriveTitleFromFilename,
  type CompressedImageResult,
} from '../../lib/imageUpload';
import { isSafeUrl } from '../../lib/validation';
import { SmartImage } from '../SmartImage';
import type { MediaAsset, MediaCategory, RoutePath, SiteConfig } from '../../types';

interface AdminMediaTabProps {
  navigate?: (route: RoutePath) => void;
}

interface QueuedPhoto {
  localId: string;
  fileName: string;
  title: string;
  caption: string;
  compressed: CompressedImageResult;
}

const SLOT_OPTIONS: Array<{ key: keyof SiteConfig; label: string }> = [
  { key: 'heroImageUrl', label: 'Hero Photo' },
  { key: 'featuredMealImageUrl', label: 'Featured Meal' },
  { key: 'cateringImageUrl', label: 'Catering Photo' },
  { key: 'popUpImageUrl', label: 'Pop-Up Photo' },
  { key: 'menuFlyerUrl', label: 'Menu Flyer' },
];

const CATEGORY_OPTIONS: Array<{ value: MediaCategory; label: string }> = [
  { value: 'catering', label: 'Catering & Events' },
  { value: 'popup', label: 'Pop-Up Event' },
  { value: 'menu', label: 'Menu & Bowls' },
  { value: 'hero', label: 'Featured / Hero' },
  { value: 'branding', label: 'Behind the Scenes / Branding' },
  { value: 'video', label: 'Video Reel' },
  { value: 'qr', label: 'QR / Utility' },
];

function getSlotReferenceForAsset(asset: MediaAsset): string {
  if (asset.url.startsWith('data:image/')) {
    return `media:${asset.id}`;
  }
  return asset.url;
}

export const AdminMediaTab: React.FC<AdminMediaTabProps> = ({ navigate }) => {
  const {
    siteConfig,
    mediaAssets,
    saveSiteConfig,
    createMediaAsset,
    updateMediaAsset,
    deleteMediaAsset,
    hideBuiltInMedia,
    restoreBuiltInMedia,
  } = useAppData();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadMode, setUploadMode] = useState<'device' | 'url'>('device');
  const [dragActive, setDragActive] = useState(false);

  // Device upload queue state
  const [queuedPhotos, setQueuedPhotos] = useState<QueuedPhoto[]>([]);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('catering');
  const [uploadShowInGallery, setUploadShowInGallery] = useState(true);
  const [uploadFeatured, setUploadFeatured] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  // URL reference form state
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCategory, setLinkCategory] = useState<MediaCategory>('menu');
  const [linkCaption, setLinkCaption] = useState('');
  const [linkAltText, setLinkAltText] = useState('');
  const [linkIsVideo, setLinkIsVideo] = useState(false);
  const [linkShowInGallery, setLinkShowInGallery] = useState(true);

  // Deletion confirmation & recovery state
  const [confirmDeleteUploadedId, setConfirmDeleteUploadedId] = useState<string | null>(null);
  const [confirmDeleteBuiltInKey, setConfirmDeleteBuiltInKey] = useState<string | null>(null);
  const [showRemovedBuiltIn, setShowRemovedBuiltIn] = useState(false);

  // Feedback banners
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hiddenSet = useMemo(
    () => new Set(siteConfig.hiddenMediaKeys ?? []),
    [siteConfig.hiddenMediaKeys]
  );

  const activeBuiltInMedia = useMemo(
    () => DEFAULT_BRAND_MEDIA_LIBRARY.filter((item) => !hiddenSet.has(item.key)),
    [hiddenSet]
  );

  const removedBuiltInMedia = useMemo(
    () => DEFAULT_BRAND_MEDIA_LIBRARY.filter((item) => hiddenSet.has(item.key)),
    [hiddenSet]
  );

  const assignToSlot = async (slotKey: keyof SiteConfig, slotRef: string) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await saveSiteConfig({ [slotKey]: slotRef });
      const label = SLOT_OPTIONS.find((s) => s.key === slotKey)?.label || slotKey;
      setStatusMsg(`Updated ${label} slot.`);
    } catch {
      setErrorMsg('Could not update storefront image slot.');
    } finally {
      setBusy(false);
    }
  };

  const processSelectedFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).slice(0, 10);
    if (files.length === 0) return;

    setProcessingFiles(true);
    setErrorMsg(null);
    setStatusMsg(null);

    const added: QueuedPhoto[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const compressed = await compressImageFile(file);
        added.push({
          localId: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          fileName: file.name,
          title: deriveTitleFromFilename(file.name),
          caption: '',
          compressed,
        });
      } catch (err) {
        errors.push(
          `${file.name}: ${err instanceof Error ? err.message : 'Could not optimize photo.'}`
        );
      }
    }

    if (added.length > 0) {
      setQueuedPhotos((prev) => [...prev, ...added].slice(0, 12));
    }
    if (errors.length > 0) {
      setErrorMsg(errors.join(' '));
    }
    setProcessingFiles(false);
  };

  const handleUploadQueuedPhotos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queuedPhotos.length === 0) {
      setErrorMsg('Choose at least one photo from your device first.');
      return;
    }

    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    let uploadedCount = 0;

    try {
      for (let i = 0; i < queuedPhotos.length; i += 1) {
        const item = queuedPhotos[i];
        setUploadProgress(`Uploading ${i + 1} of ${queuedPhotos.length}...`);
        const finalTitle = item.title.trim() || deriveTitleFromFilename(item.fileName);
        await createMediaAsset({
          title: finalTitle,
          url: item.compressed.dataUrl,
          category: uploadCategory,
          altText: item.caption.trim() || finalTitle,
          caption: item.caption.trim(),
          isVideo: false,
          featured: uploadFeatured && i === 0,
          showInGallery: uploadShowInGallery,
        });
        uploadedCount += 1;
      }

      setQueuedPhotos([]);
      setUploadFeatured(false);
      setStatusMsg(
        uploadedCount === 1
          ? 'Photo uploaded and published to your gallery.'
          : `${uploadedCount} photos uploaded and published to your gallery.`
      );
    } catch {
      setErrorMsg(
        uploadedCount > 0
          ? `Uploaded ${uploadedCount} photo(s), then hit a save error. Please try the remaining photos again.`
          : 'Could not upload photo. Please make sure you are signed in as an admin.'
      );
    } finally {
      setUploadProgress(null);
      setBusy(false);
    }
  };

  const handleAddMediaLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    const trimmedUrl = linkUrl.trim();
    if (!linkTitle.trim() || !trimmedUrl || !isSafeUrl(trimmedUrl)) {
      setErrorMsg('Please provide a title and a valid https:// or / URL.');
      return;
    }

    const detectedVideo =
      linkIsVideo ||
      linkCategory === 'video' ||
      /\.(mp4|mov|webm)(\?.*)?$/i.test(trimmedUrl);

    setBusy(true);
    try {
      await createMediaAsset({
        title: linkTitle.trim(),
        url: trimmedUrl,
        category: detectedVideo ? 'video' : linkCategory,
        altText: linkAltText.trim() || linkCaption.trim() || linkTitle.trim(),
        caption: linkCaption.trim(),
        isVideo: detectedVideo,
        featured: false,
        showInGallery: linkShowInGallery,
      });
      setLinkTitle('');
      setLinkUrl('');
      setLinkCaption('');
      setLinkAltText('');
      setLinkIsVideo(false);
      setStatusMsg('Added media link to your library.');
    } catch {
      setErrorMsg('Could not add media link.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleGalleryVisibility = async (asset: MediaAsset) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    const currentlyShown = asset.showInGallery !== false;
    try {
      await updateMediaAsset(asset.id, { showInGallery: !currentlyShown });
      setStatusMsg(
        currentlyShown
          ? `"${asset.title}" hidden from the public gallery.`
          : `"${asset.title}" is now visible in the public gallery.`
      );
    } catch {
      setErrorMsg('Could not update gallery visibility.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleFeatured = async (asset: MediaAsset) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateMediaAsset(asset.id, { featured: !asset.featured });
      setStatusMsg(
        asset.featured
          ? `Removed featured highlight from "${asset.title}".`
          : `Featured "${asset.title}" at the top of the gallery.`
      );
    } catch {
      setErrorMsg('Could not update featured status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUploaded = async (asset: MediaAsset) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await deleteMediaAsset(asset.id);
      setConfirmDeleteUploadedId(null);
      setStatusMsg(`Deleted "${asset.title}".`);
    } catch {
      setErrorMsg('Could not delete media item.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveBuiltIn = async (key: string, title: string) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await hideBuiltInMedia(key);
      setConfirmDeleteBuiltInKey(null);
      setStatusMsg(
        `Removed "${title}" from the public gallery and active library.`
      );
    } catch {
      setErrorMsg('Could not remove built-in media item.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBuiltIn = async (key: string, title: string) => {
    setBusy(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await restoreBuiltInMedia(key);
      setStatusMsg(`Restored "${title}" to your library and public gallery.`);
    } catch {
      setErrorMsg('Could not restore media item.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Photos &amp; Gallery Manager
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Upload photos from your phone or computer, add video links, assign
            storefront slots, or delete any media from the public gallery.
          </p>
        </div>

        {navigate && (
          <button
            type="button"
            onClick={() => navigate('gallery')}
            className="min-h-[42px] px-5 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] text-xs font-semibold hover:bg-[#F9E5EB] transition-colors inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
          >
            <span>View Public Gallery</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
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

      {/* Upload / Add Media Studio Card */}
      <div className="bg-white border border-[#E8DFE0] rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Add New Photos or Media
            </h3>
            <p className="text-xs text-[#625A5C] mt-0.5">
              Photos uploaded from your device are automatically optimized for
              fast mobile loading.
            </p>
          </div>
          <div className="inline-flex rounded-full bg-[#FCF7F6] border border-[#E8DFE0] p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setUploadMode('device')}
              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                uploadMode === 'device'
                  ? 'bg-[#1B1718] text-white'
                  : 'text-[#625A5C] hover:text-[#1B1718]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
            </button>
            <button
              type="button"
              onClick={() => setUploadMode('url')}
              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                uploadMode === 'url'
                  ? 'bg-[#1B1718] text-white'
                  : 'text-[#625A5C] hover:text-[#1B1718]'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Photo / Video Link</span>
            </button>
          </div>
        </div>

        {uploadMode === 'device' ? (
          <form onSubmit={handleUploadQueuedPhotos} className="space-y-5">
            {/* Drag & Drop / File Picker Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.length) {
                  processSelectedFiles(e.dataTransfer.files);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-[#C91852] bg-[#FDF3F5]'
                  : 'border-[#E2CFD5] bg-[#FCF9F7] hover:border-[#C91852]/70 hover:bg-[#FDF3F5]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) {
                    processSelectedFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              {processingFiles ? (
                <div className="flex flex-col items-center gap-2 text-[#C91852]">
                  <Loader2 className="w-7 h-7 animate-spin" />
                  <p className="text-sm font-semibold">
                    Optimizing photo(s) for fast loading...
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-11 h-11 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] flex items-center justify-center text-[#C91852]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[#1B1718]">
                    Tap to choose photos or drag &amp; drop here
                  </p>
                  <p className="text-xs text-[#625A5C]">
                    JPG, PNG, or WebP · Select up to 10 photos at once
                  </p>
                </div>
              )}
            </div>

            {/* Queued Photo Previews */}
            {queuedPhotos.length > 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {queuedPhotos.map((item) => (
                    <div
                      key={item.localId}
                      className="rounded-2xl border border-[#E8DFE0] bg-[#FCF9F7] p-3.5 flex gap-3.5 items-start"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border border-[#E8DFE0] shrink-0">
                        <img
                          src={item.compressed.dataUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#4E632B] tabular-nums">
                            {item.compressed.width}×{item.compressed.height} ·{' '}
                            {item.compressed.sizeKB} KB ({item.compressed.format.toUpperCase()})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQueuedPhotos((prev) =>
                                prev.filter((q) => q.localId !== item.localId)
                              )
                            }
                            className="p-1 rounded-full text-[#625A5C] hover:text-[#C91852] hover:bg-[#FDF3F5]"
                            aria-label={`Remove ${item.title} from upload queue`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={item.title}
                          maxLength={120}
                          placeholder="Photo title *"
                          onChange={(e) =>
                            setQueuedPhotos((prev) =>
                              prev.map((q) =>
                                q.localId === item.localId
                                  ? { ...q, title: e.target.value }
                                  : q
                              )
                            )
                          }
                          className="w-full min-h-[36px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs font-medium text-[#1B1718]"
                        />
                        <input
                          type="text"
                          value={item.caption}
                          maxLength={300}
                          placeholder="Optional caption for gallery lightbox"
                          onChange={(e) =>
                            setQueuedPhotos((prev) =>
                              prev.map((q) =>
                                q.localId === item.localId
                                  ? { ...q, caption: e.target.value }
                                  : q
                              )
                            )
                          }
                          className="w-full min-h-[34px] rounded-xl border border-[#E8DFE0] bg-white px-3 text-xs text-[#5C5255]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#E8DFE0]">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-xs font-medium text-[#1B1718]">
                      <span>Category:</span>
                      <select
                        value={uploadCategory}
                        onChange={(e) =>
                          setUploadCategory(e.target.value as MediaCategory)
                        }
                        className="min-h-[38px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-xs font-medium"
                      >
                        {CATEGORY_OPTIONS.filter((c) => c.value !== 'video').map(
                          (opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          )
                        )}
                      </select>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs text-[#5C5255] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={uploadShowInGallery}
                        onChange={(e) => setUploadShowInGallery(e.target.checked)}
                        className="rounded accent-[#C91852]"
                      />
                      <span>Show in Public Gallery</span>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs text-[#5C5255] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={uploadFeatured}
                        onChange={(e) => setUploadFeatured(e.target.checked)}
                        className="rounded accent-[#C91852]"
                      />
                      <span>Feature at top</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={busy || processingFiles}
                    className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{uploadProgress || 'Uploading...'}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>
                          Upload {queuedPhotos.length}{' '}
                          {queuedPhotos.length === 1 ? 'Photo' : 'Photos'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleAddMediaLink} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Title *"
                maxLength={120}
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Photo or .mp4 Video URL (https:// or /) *"
                maxLength={500}
                value={linkUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setLinkUrl(val);
                  if (/\.(mp4|mov|webm)(\?.*)?$/i.test(val.trim())) {
                    setLinkIsVideo(true);
                    setLinkCategory('video');
                  }
                }}
                className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
              />
              <select
                value={linkCategory}
                onChange={(e) => {
                  const cat = e.target.value as MediaCategory;
                  setLinkCategory(cat);
                  if (cat === 'video') setLinkIsVideo(true);
                }}
                className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#3A3537] disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Media Link</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Optional gallery caption"
                maxLength={300}
                value={linkCaption}
                onChange={(e) => setLinkCaption(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
              />
              <input
                type="text"
                placeholder="Accessible alt text (optional)"
                maxLength={240}
                value={linkAltText}
                onChange={(e) => setLinkAltText(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#5C5255]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkShowInGallery}
                  onChange={(e) => setLinkShowInGallery(e.target.checked)}
                  className="rounded accent-[#C91852]"
                />
                <span>Show in Public Gallery</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkIsVideo}
                  onChange={(e) => setLinkIsVideo(e.target.checked)}
                  className="rounded accent-[#C91852]"
                />
                <span>Treat as Video Reel (.mp4)</span>
              </label>
            </div>
          </form>
        )}
      </div>

      {/* Uploaded Media Library */}
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
              Uploaded Photos &amp; Media ({mediaAssets.length})
            </h3>
            <p className="text-xs text-[#625A5C]">
              Photos uploaded from your device or added via link. Toggle gallery
              visibility, assign to storefront slots, or delete permanently.
            </p>
          </div>
        </div>

        {mediaAssets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E8DFE0] bg-[#FCF9F7] p-8 text-center text-sm text-[#625A5C]">
            No custom photos uploaded yet. Use the upload box above to add fresh
            photos directly from your phone or computer.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {mediaAssets.map((asset) => {
              const inGallery = asset.showInGallery !== false;
              const slotRef = getSlotReferenceForAsset(asset);
              const confirmingDelete = confirmDeleteUploadedId === asset.id;

              return (
                <div
                  key={asset.id}
                  className="bg-white border border-[#E8DFE0] rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#FDF3F5] overflow-hidden relative">
                    {asset.isVideo ? (
                      <video
                        src={resolveAssetPath(asset.url)}
                        controls
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <SmartImage
                        src={asset.url}
                        alt={asset.altText || asset.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#625A5C]">
                        <span className="capitalize">
                          {asset.category}
                          {asset.isVideo ? ' · Video' : ''}
                          {asset.url.startsWith('data:image/') ? ' · Uploaded' : ''}
                        </span>
                        <span
                          className={`font-semibold ${
                            inGallery ? 'text-[#4E632B]' : 'text-[#8F8588]'
                          }`}
                        >
                          {inGallery ? 'In Gallery' : 'Hidden'}
                        </span>
                      </div>
                      <p className="font-semibold text-sm text-[#1F1D1E] mt-0.5">
                        {asset.title}
                      </p>
                      {asset.caption && (
                        <p className="text-xs text-[#625A5C] mt-1 line-clamp-2">
                          {asset.caption}
                        </p>
                      )}
                    </div>

                    {!asset.isVideo &&
                      asset.category !== 'branding' &&
                      asset.category !== 'qr' && (
                        <div className="flex flex-wrap gap-1.5">
                          {SLOT_OPTIONS.map((slot) => {
                            const active = siteConfig[slot.key] === slotRef;
                            return (
                              <button
                                key={slot.key}
                                type="button"
                                disabled={busy}
                                onClick={() => assignToSlot(slot.key, slotRef)}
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

                    {/* Action Row: Gallery toggle, Feature toggle, Delete */}
                    <div className="pt-3 border-t border-[#E8DFE0] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleGalleryVisibility(asset)}
                          className="min-h-[34px] px-2.5 rounded-full border border-[#E8DFE0] text-[11px] font-medium text-[#5C5255] hover:border-[#1B1718] hover:text-[#1B1718] inline-flex items-center gap-1"
                        >
                          {inGallery ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Show</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleFeatured(asset)}
                          className={`min-h-[34px] px-2.5 rounded-full border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                            asset.featured
                              ? 'bg-[#FDF3F5] border-[#C91852] text-[#C91852]'
                              : 'border-[#E8DFE0] text-[#5C5255] hover:border-[#C91852] hover:text-[#C91852]'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              asset.featured ? 'fill-[#C91852]' : ''
                            }`}
                          />
                          <span>{asset.featured ? 'Featured' : 'Feature'}</span>
                        </button>
                      </div>

                      {confirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteUploaded(asset)}
                            className="min-h-[34px] px-3 rounded-full bg-[#C91852] text-white text-[11px] font-semibold hover:bg-[#A51141]"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteUploadedId(null)}
                            className="min-h-[34px] px-2.5 rounded-full border border-[#E8DFE0] text-[11px] font-medium text-[#625A5C]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteUploadedId(asset.id)}
                          className="min-h-[34px] px-3 rounded-full border border-[#EBC8D3] text-[#C91852] text-[11px] font-semibold hover:bg-[#FDF3F5] inline-flex items-center gap-1"
                          aria-label={`Delete ${asset.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Authentic Supplied Brand Media (now deletable/removable!) */}
      <div>
        <div className="mb-4">
          <h3 className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Built-In Brand Photography &amp; Reels ({activeBuiltInMedia.length})
          </h3>
          <p className="text-xs text-[#625A5C]">
            Assign any photo to a storefront slot or delete it to remove it from
            the public gallery and showcase.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeBuiltInMedia.map((item) => {
            const confirmingRemove = confirmDeleteBuiltInKey === item.key;

            return (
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

                  {!item.isVideo &&
                    item.category !== 'branding' &&
                    item.category !== 'qr' && (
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

                  <div className="pt-3 border-t border-[#E8DFE0] flex items-center justify-end gap-2">
                    {confirmingRemove ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveBuiltIn(item.key, item.title)}
                          className="min-h-[34px] px-3 rounded-full bg-[#C91852] text-white text-[11px] font-semibold hover:bg-[#A51141]"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteBuiltInKey(null)}
                          className="min-h-[34px] px-2.5 rounded-full border border-[#E8DFE0] text-[11px] font-medium text-[#625A5C]"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteBuiltInKey(item.key)}
                        className="min-h-[34px] px-3 rounded-full border border-[#EBC8D3] text-[#C91852] text-[11px] font-semibold hover:bg-[#FDF3F5] inline-flex items-center gap-1"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Removed Built-In Media Recovery Drawer */}
      {removedBuiltInMedia.length > 0 && (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden">
          <button
            type="button"
            onClick={() => setShowRemovedBuiltIn((prev) => !prev)}
            className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#FCF9F7] transition-colors"
          >
            <div>
              <p className="text-sm font-semibold text-[#1F1D1E]">
                Removed Built-In Media ({removedBuiltInMedia.length})
              </p>
              <p className="text-xs text-[#625A5C]">
                Hidden from the public gallery and storefront. Restore any item
                with one click.
              </p>
            </div>
            {showRemovedBuiltIn ? (
              <ChevronUp className="w-4 h-4 text-[#625A5C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#625A5C]" />
            )}
          </button>

          {showRemovedBuiltIn && (
            <div className="px-6 pb-6 pt-2 border-t border-[#E8DFE0] divide-y divide-[#E8DFE0]">
              {removedBuiltInMedia.map((item) => (
                <div
                  key={item.key}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#FDF3F5] shrink-0">
                      {item.isVideo ? (
                        <video
                          src={item.url}
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <SmartImage
                          src={item.rawPath}
                          alt={item.altText}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1F1D1E] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#625A5C] capitalize">
                        {item.category}
                        {item.isVideo ? ' · Video' : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRestoreBuiltIn(item.key, item.title)}
                    className="min-h-[36px] px-3.5 rounded-full border border-[#CBD6B6] bg-[#EEF2E6] text-[#3C4D20] text-xs font-semibold hover:bg-[#E1EBD0] inline-flex items-center gap-1.5 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
