import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ImageOff,
  Infinity as InfinityIcon,
  Minus,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAppData, type MenuItemDraft } from '../../context/AppDataContext';
import {
  DEFAULT_BRAND_MEDIA_LIBRARY,
  DIETARY_TAGS,
  MENU_CATEGORIES,
} from '../../lib/constants';
import { compressImageFile } from '../../lib/imageUpload';
import {
  DEFAULT_SHOP_STARTING_QTY,
  SIMPLY_KATES_SHOP_MENU,
} from '../../lib/importedShopMenu';
import { useCycle } from '../../lib/operations';
import { formatPrice, validateMenuInput } from '../../lib/validation';
import { SmartImage } from '../SmartImage';
import type {
  DietaryTag,
  MenuAvailability,
  MenuCategory,
  MenuItem,
  PublishStatus,
} from '../../types';

const EMPTY_FORM = {
  name: '',
  category: 'Meals' as MenuCategory,
  description: '',
  priceDollars: '',
  priceLabel: '',
  stockQty: String(DEFAULT_SHOP_STARTING_QTY),
  ingredients: '',
  allergens: '',
  dietaryTags: [] as DietaryTag[],
  calories: '',
  proteinGrams: '',
  carbsGrams: '',
  fatGrams: '',
  fiberGrams: '',
  nutritionVerified: false,
  imageUrl: '',
  status: 'published' as PublishStatus,
  availability: 'available' as MenuAvailability,
  featured: false,
  sortOrder: '0',
  isDevelopmentSample: false,
};

type StockStatusFilter =
  | 'all'
  | 'published'
  | 'draft'
  | 'low_or_out'
  | 'missing_photo'
  | 'has_photo';

export const AdminMenuTab: React.FC = () => {
  const {
    siteConfig,
    menuItems,
    mediaAssets,
    createMenuItem,
    updateMenuItem,
    deleteMenuItem,
    createMediaAsset,
    setMenuStockQuantity,
    setBulkMenuStockQuantities,
    importShopMenu,
  } = useAppData();
  const { data: cycle } = useCycle();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedDrop, setCopiedDrop] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  // Import & batch quantity controls
  const [importQty, setImportQty] = useState(String(DEFAULT_SHOP_STARTING_QTY));
  const [importing, setImporting] = useState(false);
  const [resettingAllQty, setResettingAllQty] = useState(false);

  // Inline quantity edit state per item
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});
  const [savingQtyId, setSavingQtyId] = useState<string | null>(null);

  // Direct photo upload state (row & modal)
  const rowPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const modalPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const photoTargetItemRef = useRef<MenuItem | null>(null);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [uploadingModalPhoto, setUploadingModalPhoto] = useState(false);

  // Filter & search state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MenuCategory>('All');
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('all');

  const importedShopCount = useMemo(() => {
    const existingIds = new Set(menuItems.map((m) => m.id));
    const existingNames = new Set(
      menuItems.map((m) => m.name.trim().toLowerCase())
    );
    return SIMPLY_KATES_SHOP_MENU.filter(
      (s) =>
        existingIds.has(s.id) ||
        existingNames.has(s.name.trim().toLowerCase())
    ).length;
  }, [menuItems]);

  const remainingShopCount = SIMPLY_KATES_SHOP_MENU.length - importedShopCount;

  const withPhotoCount = useMemo(
    () => menuItems.filter((m) => Boolean(m.imageUrl && m.imageUrl.trim())).length,
    [menuItems]
  );

  const uploadedPhotoAssets = useMemo(
    () => mediaAssets.filter((m) => !m.isVideo),
    [mediaAssets]
  );

  const getStockFor = (itemId: string): number | null =>
    Object.hasOwn(cycle.stock, itemId)
      ? cycle.stock[itemId]
      : itemId.startsWith('shop_')
      ? DEFAULT_SHOP_STARTING_QTY
      : null;

  const filteredMenuItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      const stockVal = getStockFor(item.id);
      const hasPhoto = Boolean(item.imageUrl && item.imageUrl.trim());
      if (statusFilter === 'published' && item.status !== 'published') {
        return false;
      }
      if (statusFilter === 'draft' && item.status !== 'draft') {
        return false;
      }
      if (statusFilter === 'low_or_out') {
        const isLowOrOut =
          item.availability === 'sold_out' ||
          (stockVal !== null && stockVal <= 5);
        if (!isLowOrOut) return false;
      }
      if (statusFilter === 'missing_photo' && hasPhoto) {
        return false;
      }
      if (statusFilter === 'has_photo' && !hasPhoto) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.ingredients || '').toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.dietaryTags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [menuItems, categoryFilter, statusFilter, searchQuery, cycle.stock]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setError(null);
  };

  const openNew = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sortOrder: String(menuItems.length + 1),
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    const currentStock = getStockFor(item.id);
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      description: item.description,
      priceDollars:
        typeof item.priceCents === 'number'
          ? (item.priceCents / 100).toFixed(2)
          : '',
      priceLabel: item.priceLabel || '',
      stockQty: currentStock !== null ? String(currentStock) : '',
      ingredients: item.ingredients || '',
      allergens: item.allergens || '',
      dietaryTags: Array.isArray(item.dietaryTags) ? item.dietaryTags : [],
      calories:
        item.nutrition?.calories != null ? String(item.nutrition.calories) : '',
      proteinGrams:
        item.nutrition?.proteinGrams != null
          ? String(item.nutrition.proteinGrams)
          : '',
      carbsGrams:
        item.nutrition?.carbsGrams != null
          ? String(item.nutrition.carbsGrams)
          : '',
      fatGrams:
        item.nutrition?.fatGrams != null ? String(item.nutrition.fatGrams) : '',
      fiberGrams:
        item.nutrition?.fiberGrams != null
          ? String(item.nutrition.fiberGrams)
          : '',
      nutritionVerified: Boolean(item.nutrition?.verified),
      imageUrl: item.imageUrl || '',
      status: item.status,
      availability: item.availability,
      featured: item.featured,
      sortOrder: String(item.sortOrder ?? 0),
      isDevelopmentSample: Boolean(item.isDevelopmentSample),
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const priceCents =
      form.priceDollars.trim() !== ''
        ? Math.round(Number(form.priceDollars) * 100)
        : null;

    const validationError = validateMenuInput({
      name: form.name,
      category: form.category,
      description: form.description,
      priceCents,
      priceLabel: form.priceLabel,
      imageUrl: form.imageUrl,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    const parsedQty =
      form.stockQty.trim() === ''
        ? null
        : Math.max(0, Math.min(99999, Math.round(Number(form.stockQty))));
    if (parsedQty !== null && !Number.isFinite(parsedQty)) {
      setError('Quantity must be a valid whole number (or blank for unlimited).');
      return;
    }

    const toOptNum = (val: string): number | null => {
      if (val.trim() === '') return null;
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? n : null;
    };

    const hasNutrition =
      form.calories.trim() !== '' ||
      form.proteinGrams.trim() !== '' ||
      form.carbsGrams.trim() !== '' ||
      form.fatGrams.trim() !== '' ||
      form.fiberGrams.trim() !== '';

    const draft: MenuItemDraft = {
      name: form.name,
      category: form.category,
      description: form.description,
      priceCents,
      priceLabel: form.priceLabel,
      ingredients: form.ingredients,
      allergens: form.allergens,
      dietaryTags: form.dietaryTags,
      nutrition: hasNutrition
        ? {
            calories: toOptNum(form.calories),
            proteinGrams: toOptNum(form.proteinGrams),
            carbsGrams: toOptNum(form.carbsGrams),
            fatGrams: toOptNum(form.fatGrams),
            fiberGrams: toOptNum(form.fiberGrams),
            verified: form.nutritionVerified,
          }
        : null,
      imageUrl: form.imageUrl,
      status: form.status,
      availability: form.availability,
      featured: form.featured,
      sortOrder: Number(form.sortOrder) || 0,
      isDevelopmentSample: form.isDevelopmentSample,
    };

    setSaving(true);
    try {
      let targetId = editingId;
      if (editingId) {
        await updateMenuItem(editingId, draft);
      } else {
        targetId = await createMenuItem(draft);
      }
      if (targetId) {
        await setMenuStockQuantity(targetId, parsedQty);
        setQtyDrafts((prev) => {
          const next = { ...prev };
          delete next[targetId!];
          return next;
        });
      }
      setModalOpen(false);
      showNotice(
        `Saved "${form.name.trim()}"${
          parsedQty !== null ? ` with qty ${parsedQty}.` : ' (unlimited qty).'
        }`
      );
    } catch {
      setError(
        'Could not save menu item. Please check your permissions and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleImportShopMenu = async () => {
    const qtyNum = Math.max(
      0,
      Math.min(
        99999,
        Math.round(Number(importQty) || DEFAULT_SHOP_STARTING_QTY)
      )
    );
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      const result = await importShopMenu({
        startingQty: qtyNum,
        overwriteExisting: false,
      });
      setQtyDrafts({});
      if (result.imported > 0) {
        showNotice(
          `Imported ${result.imported} menu item${
            result.imported === 1 ? '' : 's'
          } from simplykateskitchen.shop/meals starting at qty ${qtyNum} each${
            result.skipped > 0
              ? ` (${result.skipped} already existed and were kept as-is).`
              : '.'
          }`
        );
      } else {
        showNotice(
          `All ${result.total} items from simplykateskitchen.shop/meals are already in your menu. Starting quantities were initialized where missing.`
        );
      }
    } catch {
      setError(
        'Could not finish importing the shop menu. Check your admin sign-in and connection, then try again.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleResetAllQuantities = async () => {
    if (menuItems.length === 0) return;
    const qtyNum = Math.max(
      0,
      Math.min(
        99999,
        Math.round(Number(importQty) || DEFAULT_SHOP_STARTING_QTY)
      )
    );
    if (
      !window.confirm(
        `Set remaining quantity to ${qtyNum} for all ${menuItems.length} menu items?`
      )
    ) {
      return;
    }
    setResettingAllQty(true);
    setError(null);
    setNotice(null);
    try {
      const updates: Record<string, number> = {};
      menuItems
        .filter((m) => !m.isDevelopmentSample)
        .forEach((m) => {
          updates[m.id] = qtyNum;
        });
      await setBulkMenuStockQuantities(updates);
      setQtyDrafts({});
      showNotice(
        `Updated remaining quantity to ${qtyNum} for all ${Object.keys(updates).length} menu items.`
      );
    } catch {
      setError('Could not update quantities right now. Please try again.');
    } finally {
      setResettingAllQty(false);
    }
  };

  const handleInlineQtySave = async (item: MenuItem, nextQty: number | null) => {
    setSavingQtyId(item.id);
    setError(null);
    try {
      await setMenuStockQuantity(item.id, nextQty);
      setQtyDrafts((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      showNotice(
        `${item.name}: quantity set to ${
          nextQty === null ? 'Unlimited' : nextQty
        }.`
      );
    } catch {
      setError(`Could not update quantity for ${item.name}.`);
    } finally {
      setSavingQtyId(null);
    }
  };

  const uploadDishPhotoAsset = async (
    file: File,
    dishName: string
  ): Promise<string> => {
    const compressed = await compressImageFile(file);
    const cleanTitle = (dishName || 'Menu Dish Photo').trim().slice(0, 120);
    const assetId = await createMediaAsset({
      title: cleanTitle,
      url: compressed.dataUrl,
      category: 'menu',
      altText: `${cleanTitle} — Simply Kate's Kitchen`.slice(0, 240),
      caption: '',
      isVideo: false,
      featured: false,
      showInGallery: false,
    });
    return `media:${assetId}`;
  };

  const triggerRowPhotoPicker = (item: MenuItem) => {
    photoTargetItemRef.current = item;
    if (rowPhotoInputRef.current) {
      rowPhotoInputRef.current.value = '';
      rowPhotoInputRef.current.click();
    }
  };

  const handleRowPhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    const target = photoTargetItemRef.current;
    e.target.value = '';
    if (!file || !target) return;

    setUploadingPhotoId(target.id);
    setError(null);
    try {
      const mediaRef = await uploadDishPhotoAsset(file, target.name);
      await updateMenuItem(target.id, { imageUrl: mediaRef });
      showNotice(
        `Photo added to "${target.name}" — it is now live on the public menu!`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not upload photo for "${target.name}".`
      );
    } finally {
      setUploadingPhotoId(null);
      photoTargetItemRef.current = null;
    }
  };

  const handleRemoveRowPhoto = async (item: MenuItem) => {
    setUploadingPhotoId(item.id);
    setError(null);
    try {
      await updateMenuItem(item.id, { imageUrl: '' });
      showNotice(
        `Removed photo from "${item.name}" — hidden on the public menu.`
      );
    } catch {
      setError(`Could not remove photo from "${item.name}".`);
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const handleModalPhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingModalPhoto(true);
    setError(null);
    try {
      const mediaRef = await uploadDishPhotoAsset(
        file,
        form.name.trim() || 'Menu Dish Photo'
      );
      setForm((prev) => ({ ...prev, imageUrl: mediaRef }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload this photo. Please try a JPG, PNG, or WebP image.'
      );
    } finally {
      setUploadingModalPhoto(false);
    }
  };

  const handleDuplicate = async (item: MenuItem) => {
    setDuplicatingId(item.id);
    try {
      const newId = await createMenuItem({
        name: `${item.name} (Copy)`.slice(0, 120),
        category: item.category,
        description: item.description,
        priceCents: item.priceCents ?? null,
        priceLabel: item.priceLabel || '',
        ingredients: item.ingredients || '',
        allergens: item.allergens || '',
        dietaryTags: Array.isArray(item.dietaryTags) ? item.dietaryTags : [],
        nutrition: item.nutrition ?? null,
        imageUrl: item.imageUrl || '',
        status: 'draft',
        availability: item.availability,
        featured: false,
        sortOrder: menuItems.length + 1,
        isDevelopmentSample: Boolean(item.isDevelopmentSample),
      });
      const sourceQty = getStockFor(item.id);
      if (newId && sourceQty !== null) {
        await setMenuStockQuantity(newId, sourceQty);
      }
      showNotice(`Duplicated "${item.name}" as a draft.`);
    } finally {
      setDuplicatingId(null);
    }
  };

  const publishedAvailable = menuItems.filter(
    (m) => m.status === 'published' && m.availability !== 'sold_out'
  );

  const handleCopyWeeklyDropPost = async () => {
    const lines: string[] = [
      `✨ ${siteConfig.businessName} — This Week's Fresh Menu Drop ✨`,
      '',
    ];
    publishedAvailable.forEach((item) => {
      const priceText = formatPrice(item.priceCents, item.priceLabel);
      const tags =
        item.dietaryTags && item.dietaryTags.length > 0
          ? ` [${item.dietaryTags.join(' · ')}]`
          : '';
      lines.push(`• ${item.name} — ${priceText}${tags}`);
    });
    if (siteConfig.pickupWindows?.trim()) {
      const windows = siteConfig.pickupWindows
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' | ');
      if (windows) {
        lines.push('', `Pickup Windows: ${windows}`);
      }
    }
    const url =
      siteConfig.websiteUrl?.trim() ||
      (import.meta.env?.VITE_KITCHEN_URL || 'https://simplykateskitchen.github.io/Kitchen-App/');
    lines.push('', `Order online now: ${url}`);
    if (siteConfig.instagramHandle?.trim()) {
      lines.push(siteConfig.instagramHandle.trim());
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedDrop(true);
      window.setTimeout(() => setCopiedDrop(false), 2600);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const toggleDietaryTag = (tag: DietaryTag) => {
    setForm((prev) => ({
      ...prev,
      dietaryTags: prev.dietaryTags.includes(tag)
        ? prev.dietaryTags.filter((t) => t !== tag)
        : [...prev.dietaryTags, tag],
    }));
  };

  const photoChoices = DEFAULT_BRAND_MEDIA_LIBRARY.filter(
    (m) => !m.isVideo && m.category !== 'qr'
  );

  return (
    <div className="space-y-6">
      {/* Shared hidden file picker for 1-tap dish photo uploads */}
      <input
        ref={rowPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={handleRowPhotoSelected}
        className="hidden"
        aria-hidden="true"
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Weekly Menu, Photos &amp; Stock Quantities
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            All {SIMPLY_KATES_SHOP_MENU.length} shop dishes are live on the menu
            with no photos shown until you upload one. Tap{' '}
            <strong className="text-[#1B1718]">Add Photo</strong> on any dish to
            publish its photo live immediately.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {publishedAvailable.length > 0 && (
            <button
              type="button"
              onClick={handleCopyWeeklyDropPost}
              className="min-h-[42px] px-4 rounded-full border border-[#CBD6B6] bg-[#EEF2E6] text-xs font-semibold text-[#3C4D20] hover:bg-[#E2EAD5] transition-colors inline-flex items-center gap-1.5"
            >
              {copiedDrop ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Drop Post Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Weekly Drop Post</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Menu Item</span>
          </button>
        </div>
      </div>

      {/* Shop Menu Importer & Batch Starting Quantity Console */}
      <section className="admin-command-banner rounded-3xl p-5 sm:p-6 text-white border border-[#EBC8D3]/25 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Package className="w-4 h-4 text-[#F6B3C7]" />
              <h3 className="font-display text-2xl font-semibold text-white">
                Simply Kate&apos;s Live Shop Menu &amp; Batch Quantities
              </h3>
              <span className="admin-digital-digits text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#2A2023] border border-[#EBC8D3]/30 text-[#C5DF9B]">
                {importedShopCount}/{SIMPLY_KATES_SHOP_MENU.length} live
              </span>
              <span className="admin-digital-digits text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#2A2023] border border-[#EBC8D3]/30 text-[#F6B3C7]">
                {withPhotoCount}/{menuItems.length} photos live
              </span>
            </div>
            <p className="text-xs text-[#D6C5CB] max-w-2xl leading-relaxed">
              Includes all {SIMPLY_KATES_SHOP_MENU.length} dishes, wraps, bowls,
              protein drinks, bites, and bulk proteins from{' '}
              <span className="text-[#F6B3C7] font-medium">
                simplykateskitchen.shop/meals
              </span>{' '}
              starting at qty 20 each. Photos stay hidden on the menu until you
              upload one for a dish, then publish live right away.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label className="admin-digital-bezel rounded-2xl px-3 py-2 flex items-center gap-2 text-xs text-[#E6D6DA]">
              <span className="whitespace-nowrap font-medium">Start Qty:</span>
              <input
                type="number"
                min={0}
                max={99999}
                value={importQty}
                onChange={(e) => setImportQty(e.target.value)}
                aria-label="Starting quantity per menu item"
                className="w-16 rounded-lg bg-[#141011] border border-[#EBC8D3]/30 px-2 py-1 text-center admin-digital-digits font-bold text-[#F6B3C7] text-sm"
              />
            </label>

            <button
              type="button"
              disabled={importing}
              onClick={handleImportShopMenu}
              className="min-h-[42px] px-4 rounded-full bg-[#C91852] hover:bg-[#A51141] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {importing
                  ? 'Importing Menu…'
                  : remainingShopCount > 0
                  ? `Import ${
                      importedShopCount === 0
                        ? `All ${SIMPLY_KATES_SHOP_MENU.length}`
                        : `${remainingShopCount} Missing`
                    } Shop Items (Qty ${importQty || DEFAULT_SHOP_STARTING_QTY})`
                  : 'Verify Shop Menu Sync'}
              </span>
            </button>

            {menuItems.length > 0 && (
              <button
                type="button"
                disabled={resettingAllQty}
                onClick={handleResetAllQuantities}
                className="min-h-[42px] px-4 rounded-full bg-white/10 hover:bg-white/20 border border-[#EBC8D3]/30 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#C5DF9B]" />
                <span>
                  {resettingAllQty
                    ? 'Updating…'
                    : `Set All Qty to ${importQty || DEFAULT_SHOP_STARTING_QTY}`}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {notice && (
        <div className="rounded-2xl bg-[#EEF2E6] border border-[#CBD6B6] px-4 py-3 text-xs text-[#3C4D20] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-1 text-[#3C4D20]/70 hover:text-[#3C4D20]"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]"
        >
          {error}
        </div>
      )}

      {/* Search & Category Filter Controls */}
      {menuItems.length > 0 && (
        <div className="admin-digital-card rounded-3xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#625A5C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any dish, ingredient, or tag…"
                aria-label="Search admin menu items"
                className="w-full min-h-[40px] pl-10 pr-4 rounded-full border border-[#EBC8D3] bg-white text-sm text-[#1B1718] placeholder:text-[#8F8588]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StockStatusFilter)
              }
              aria-label="Filter menu items by status, stock, or photo"
              className="min-h-[40px] rounded-full border border-[#EBC8D3] bg-white px-4 text-xs font-semibold text-[#1B1718]"
            >
              <option value="all">All Items ({menuItems.length})</option>
              <option value="missing_photo">
                No Photo Yet ({menuItems.length - withPhotoCount})
              </option>
              <option value="has_photo">
                Has Live Photo ({withPhotoCount})
              </option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
              <option value="low_or_out">Low Stock (≤5) or Sold Out</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
              const count =
                cat === 'All'
                  ? menuItems.length
                  : menuItems.filter((m) => m.category === cat).length;
              if (cat !== 'All' && count === 0) return null;
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#1B1718] text-white'
                      : 'bg-[#FDF3F5] border border-[#EBC8D3]/70 text-[#5C5255] hover:text-[#1B1718]'
                  }`}
                >
                  {cat}{' '}
                  <span className="admin-digital-digits opacity-80">
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {menuItems.length === 0 ? (
        <div className="admin-digital-card rounded-3xl p-10 text-center space-y-3">
          <p className="font-display text-2xl font-semibold text-[#1F1D1E]">
            Ready to load Simply Kate&apos;s Menu
          </p>
          <p className="text-sm text-[#625A5C] max-w-md mx-auto">
            Click <strong>Import All 50 Shop Items (Qty 20)</strong> above to
            pull in the entire catalog from simplykateskitchen.shop/meals in one
            tap, or add individual items manually.
          </p>
        </div>
      ) : filteredMenuItems.length === 0 ? (
        <div className="admin-digital-card rounded-3xl p-8 text-center space-y-2">
          <p className="font-display text-2xl font-semibold text-[#1F1D1E]">
            No menu items match your filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('All');
              setStatusFilter('all');
            }}
            className="min-h-[38px] px-4 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-xs font-semibold text-[#C91852]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="admin-digital-card rounded-3xl overflow-hidden divide-y divide-[#EBC8D3]/70">
          {filteredMenuItems.map((item) => {
            const liveQty = getStockFor(item.id);
            const draftVal =
              qtyDrafts[item.id] ?? (liveQty !== null ? String(liveQty) : '');
            const draftChanged =
              qtyDrafts[item.id] !== undefined &&
              qtyDrafts[item.id] !== (liveQty !== null ? String(liveQty) : '');
            const isSavingQty = savingQtyId === item.id;
            const isZeroStock = liveQty === 0;
            const isLowStock = liveQty !== null && liveQty > 0 && liveQty <= 5;

            const hasPhoto = Boolean(item.imageUrl && item.imageUrl.trim());
            const isUploadingPhoto = uploadingPhotoId === item.id;

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 justify-between"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  {hasPhoto ? (
                    <button
                      type="button"
                      disabled={isUploadingPhoto}
                      onClick={() => triggerRowPhotoPicker(item)}
                      className="group relative w-16 h-16 rounded-2xl overflow-hidden bg-[#FDF3F5] border border-[#EBC8D3] shrink-0"
                      title={`Replace photo for ${item.name}`}
                      aria-label={`Replace photo for ${item.name}`}
                    >
                      <SmartImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 bg-[#1B1718]/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <Camera className="w-4 h-4" />
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isUploadingPhoto}
                      onClick={() => triggerRowPhotoPicker(item)}
                      className="w-16 h-16 rounded-2xl border-2 border-dashed border-[#EBC8D3] bg-[#FDF3F5] hover:border-[#C91852] hover:bg-[#FCE8EE] text-[#C91852] shrink-0 flex flex-col items-center justify-center gap-0.5 transition-colors disabled:opacity-60"
                      title={`Upload live photo for ${item.name}`}
                      aria-label={`Upload live photo for ${item.name}`}
                    >
                      <Camera className="w-4 h-4" />
                      <span className="text-[10px] font-semibold leading-tight">
                        {isUploadingPhoto ? 'Saving…' : 'Add Photo'}
                      </span>
                    </button>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#625A5C]">
                      <span className="font-medium text-[#1B1718]">
                        {item.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.status === 'published'
                            ? 'text-[#4E632B] font-semibold'
                            : 'text-[#8F8588] font-medium'
                        }
                      >
                        {item.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.availability === 'sold_out' || isZeroStock
                            ? 'text-[#C91852] font-semibold'
                            : ''
                        }
                      >
                        {isZeroStock
                          ? 'Sold out (0 qty)'
                          : item.availability.replace('_', ' ')}
                      </span>
                      {liveQty !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`admin-digital-digits px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              isZeroStock
                                ? 'bg-[#FDF3F5] text-[#C91852] border border-[#EBC8D3]'
                                : isLowStock
                                ? 'bg-[#FDF3F5] text-[#A51141] border border-[#EBC8D3]'
                                : 'bg-[#EEF2E6] text-[#3C4D20] border border-[#CBD6B6]'
                            }`}
                          >
                            {liveQty} left
                          </span>
                        </>
                      )}
                      {!hasPhoto && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[11px] text-[#8F8588]">
                            No photo yet
                          </span>
                        </>
                      )}
                    </div>
                    <p className="font-semibold text-[#1B1718] truncate mt-0.5">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#625A5C] admin-digital-digits font-semibold">
                      {formatPrice(item.priceCents, item.priceLabel)}
                      {item.nutrition?.calories != null && (
                        <span className="ml-2 font-normal text-[#7A6E72]">
                          · {item.nutrition.calories} cal
                          {item.nutrition.proteinGrams != null
                            ? ` · ${item.nutrition.proteinGrams}g P`
                            : ''}
                        </span>
                      )}
                    </p>
                    {item.dietaryTags && item.dietaryTags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.dietaryTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full bg-[#EEF2E6] text-[#3C4D20] text-[10px] font-semibold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side: Inline Live Qty Control + Quick Edit Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div
                    className="flex items-center gap-1 rounded-full bg-[#1B1718] text-white px-2 py-1 border border-[#EBC8D3]/30"
                    aria-label={`Quantity control for ${item.name}`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D6C5CB] pl-1.5 pr-0.5">
                      Qty
                    </span>
                    <button
                      type="button"
                      disabled={isSavingQty}
                      onClick={() => {
                        const base = liveQty ?? DEFAULT_SHOP_STARTING_QTY;
                        handleInlineQtySave(item, Math.max(0, base - 1));
                      }}
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-50"
                      aria-label={`Decrease quantity for ${item.name}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={99999}
                      value={draftVal}
                      placeholder="∞"
                      aria-label={`Remaining quantity for ${item.name}`}
                      onChange={(e) =>
                        setQtyDrafts((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const trimmed = draftVal.trim();
                          handleInlineQtySave(
                            item,
                            trimmed === ''
                              ? null
                              : Math.max(0, Math.round(Number(trimmed)))
                          );
                        }
                      }}
                      className="w-12 bg-transparent text-center admin-digital-digits text-xs font-bold text-[#F6B3C7] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isSavingQty}
                      onClick={() => {
                        const base = liveQty ?? 0;
                        handleInlineQtySave(item, base + 1);
                      }}
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-50"
                      aria-label={`Increase quantity for ${item.name}`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    {draftChanged ? (
                      <button
                        type="button"
                        disabled={isSavingQty}
                        onClick={() => {
                          const trimmed = draftVal.trim();
                          handleInlineQtySave(
                            item,
                            trimmed === ''
                              ? null
                              : Math.max(0, Math.round(Number(trimmed)))
                          );
                        }}
                        className="px-2.5 h-7 rounded-full bg-[#C91852] hover:bg-[#A51141] text-[11px] font-semibold text-white"
                      >
                        {isSavingQty ? '…' : 'Save'}
                      </button>
                    ) : (
                      liveQty !== null && (
                        <button
                          type="button"
                          disabled={isSavingQty}
                          onClick={() => handleInlineQtySave(item, null)}
                          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#C5DF9B] disabled:opacity-50"
                          title="Set to Unlimited quantity"
                          aria-label={`Set ${item.name} to unlimited quantity`}
                        >
                          <InfinityIcon className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={() => triggerRowPhotoPicker(item)}
                    className="min-h-[36px] px-3 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#C91852] hover:bg-[#FCE8EE] inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>
                      {isUploadingPhoto
                        ? 'Uploading…'
                        : hasPhoto
                        ? 'Swap Photo'
                        : 'Add Photo'}
                    </span>
                  </button>
                  {hasPhoto && (
                    <button
                      type="button"
                      disabled={isUploadingPhoto}
                      onClick={() => handleRemoveRowPhoto(item)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#625A5C] hover:bg-[#FDF3F5] hover:text-[#C91852] disabled:opacity-50"
                      aria-label={`Remove photo from ${item.name}`}
                      title="Remove photo (hide on menu)"
                    >
                      <ImageOff className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      updateMenuItem(item.id, {
                        status:
                          item.status === 'published' ? 'draft' : 'published',
                      })
                    }
                    className="min-h-[36px] px-3 rounded-full border border-[#EBC8D3] bg-white text-xs font-medium text-[#1F1D1E] hover:bg-[#FDF3F5]"
                  >
                    {item.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateMenuItem(item.id, {
                        availability:
                          item.availability === 'sold_out'
                            ? 'available'
                            : 'sold_out',
                      })
                    }
                    className="min-h-[36px] px-3 rounded-full border border-[#EBC8D3] bg-white text-xs font-medium text-[#1F1D1E] hover:bg-[#FDF3F5]"
                  >
                    {item.availability === 'sold_out'
                      ? 'Mark Available'
                      : 'Sold Out'}
                  </button>
                  <button
                    type="button"
                    disabled={duplicatingId === item.id}
                    onClick={() => handleDuplicate(item)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#5C5255] hover:bg-[#FDF3F5] hover:text-[#1F1D1E] disabled:opacity-50"
                    aria-label={`Duplicate ${item.name}`}
                    title="Duplicate as Draft"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#1F1D1E] hover:bg-[#FDF3F5]"
                    aria-label={`Edit ${item.name}`}
                    title="Edit item details"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete "${item.name}" from your menu?`
                        )
                      ) {
                        deleteMenuItem(item.id);
                      }
                    }}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border border-[#EBC8D3] bg-white text-[#C91852] hover:bg-[#FDF3F5]"
                    aria-label={`Delete ${item.name}`}
                    title="Delete item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#EBC8D3] max-h-[92vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h3 className="font-display text-3xl font-semibold text-[#1F1D1E]">
                {editingId ? 'Edit Menu Item' : 'New Menu Item'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full hover:bg-[#FDF3F5]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-5 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] px-4 py-3 text-xs text-[#A51141]">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as MenuCategory,
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.priceDollars}
                    onChange={(e) =>
                      setForm({ ...form, priceDollars: e.target.value })
                    }
                    placeholder="10.00"
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Remaining Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="99999"
                    value={form.stockQty}
                    onChange={(e) =>
                      setForm({ ...form, stockQty: e.target.value })
                    }
                    placeholder="Blank = ∞"
                    className="w-full min-h-[42px] rounded-xl border border-[#EBC8D3] bg-[#FDF3F5] px-3 text-sm font-semibold text-[#C91852] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Custom Price Label
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={form.priceLabel}
                    onChange={(e) =>
                      setForm({ ...form, priceLabel: e.target.value })
                    }
                    placeholder="Optional"
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm({ ...form, sortOrder: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Ingredients
                </label>
                <textarea
                  rows={2}
                  maxLength={1500}
                  value={form.ingredients}
                  onChange={(e) =>
                    setForm({ ...form, ingredients: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] p-3 text-sm"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-[#E8DFE0]">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Dietary Tags (Optional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {DIETARY_TAGS.map((tag) => {
                      const active = form.dietaryTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleDietaryTag(tag)}
                          className={`min-h-[34px] px-3 rounded-full text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-[#4E632B] text-white border-[#4E632B]'
                              : 'bg-[#FCF9F7] text-[#5C5255] border-[#E8DFE0] hover:border-[#CBD6B6]'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Allergen Notice (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={form.allergens}
                    onChange={(e) =>
                      setForm({ ...form, allergens: e.target.value })
                    }
                    placeholder="e.g. Contains dairy, tree nuts, or wheat"
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  />
                </div>
              </div>

              {/* Nutrition */}
              <div className="pt-2 border-t border-[#E8DFE0]">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#1F1D1E]">
                    Nutrition Information (Optional)
                  </p>
                  <label className="flex items-center gap-2 text-xs text-[#4E632B]">
                    <input
                      type="checkbox"
                      checked={form.nutritionVerified}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          nutritionVerified: e.target.checked,
                        })
                      }
                      className="accent-[#4E632B]"
                    />
                    Verified
                  </label>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {(
                    [
                      ['calories', 'Cal'],
                      ['proteinGrams', 'Prot (g)'],
                      ['carbsGrams', 'Carbs (g)'],
                      ['fatGrams', 'Fat (g)'],
                      ['fiberGrams', 'Fiber (g)'],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-[11px] text-[#625A5C] mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form[key]}
                        onChange={(e) =>
                          setForm({ ...form, [key]: e.target.value })
                        }
                        className="w-full min-h-[38px] rounded-lg border border-[#E8DFE0] bg-[#FCF9F7] px-2 text-xs tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Photo Upload + Live Preview + Library Picker */}
              <div className="pt-3 border-t border-[#E8DFE0] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#1B1718]">
                      Product Photo (Optional — hidden on menu if blank)
                    </label>
                    <p className="text-[11px] text-[#625A5C]">
                      Upload directly from your phone or computer to display it
                      live on the public menu.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={modalPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleModalPhotoSelected}
                      className="hidden"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      disabled={uploadingModalPhoto}
                      onClick={() => modalPhotoInputRef.current?.click()}
                      className="min-h-[36px] px-3.5 rounded-full bg-[#C91852] hover:bg-[#A51141] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingModalPhoto
                          ? 'Optimizing Photo…'
                          : form.imageUrl.trim()
                          ? 'Replace Photo'
                          : 'Upload Photo'}
                      </span>
                    </button>
                    {form.imageUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, imageUrl: '' })}
                        className="min-h-[36px] px-3 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#A51141] hover:bg-[#FCE8EE] inline-flex items-center gap-1"
                      >
                        <ImageOff className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                {form.imageUrl.trim() && (
                  <div className="flex items-center gap-3 rounded-2xl border border-[#EBC8D3] bg-[#FDF3F5] p-2.5">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-white border border-[#EBC8D3] shrink-0">
                      <SmartImage
                        src={form.imageUrl}
                        alt={form.name || 'Dish preview'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 text-xs">
                      <p className="font-semibold text-[#1B1718]">
                        Live menu photo attached
                      </p>
                      <p className="text-[11px] text-[#625A5C] truncate">
                        {form.imageUrl.startsWith('media:')
                          ? 'Uploaded directly from your device'
                          : form.imageUrl}
                      </p>
                    </div>
                  </div>
                )}

                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  placeholder="Leave blank for no photo, upload above, or paste https://..."
                  className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                />

                {(uploadedPhotoAssets.length > 0 || photoChoices.length > 0) && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-[#625A5C]">
                      Or pick from uploaded kitchen photos &amp; library:
                    </p>
                    <div className="flex gap-2 overflow-x-auto py-1">
                      {uploadedPhotoAssets.map((asset) => {
                        const refVal = `media:${asset.id}`;
                        return (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() =>
                              setForm({ ...form, imageUrl: refVal })
                            }
                            className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 ${
                              form.imageUrl === refVal
                                ? 'border-[#C91852]'
                                : 'border-[#E8DFE0]'
                            }`}
                            title={asset.title}
                          >
                            <SmartImage
                              src={refVal}
                              alt={asset.altText || asset.title}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                      {photoChoices.map((media) => (
                        <button
                          key={media.key}
                          type="button"
                          onClick={() =>
                            setForm({ ...form, imageUrl: media.rawPath })
                          }
                          className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 ${
                            form.imageUrl === media.rawPath
                              ? 'border-[#C91852]'
                              : 'border-[#E8DFE0]'
                          }`}
                          title={media.title}
                        >
                          <SmartImage
                            src={media.rawPath}
                            alt={media.title}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E8DFE0]">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Visibility
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PublishStatus,
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  >
                    <option value="draft">Draft (hidden from public)</option>
                    <option value="published">Published (visible)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Availability
                  </label>
                  <select
                    value={form.availability}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        availability: e.target.value as MenuAvailability,
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                  >
                    <option value="available">Available</option>
                    <option value="sold_out">Sold Out</option>
                    <option value="seasonal">Seasonal</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                    className="accent-[#C91852]"
                  />
                  Feature on homepage
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isDevelopmentSample}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        isDevelopmentSample: e.target.checked,
                      })
                    }
                    className="accent-[#C91852]"
                  />
                  Mark as sample test content
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-5 rounded-full border border-[#E8DFE0] text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-7 rounded-full bg-[#C91852] text-white text-sm font-semibold hover:bg-[#A51141] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Menu Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
