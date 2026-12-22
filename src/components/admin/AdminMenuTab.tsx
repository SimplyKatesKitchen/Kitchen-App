import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAppData, type MenuItemDraft } from '../../context/AppDataContext';
import {
  DEFAULT_BRAND_MEDIA_LIBRARY,
  MENU_CATEGORIES,
} from '../../lib/constants';
import { formatPrice, validateMenuInput } from '../../lib/validation';
import { SmartImage } from '../SmartImage';
import type {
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
  ingredients: '',
  calories: '',
  proteinGrams: '',
  carbsGrams: '',
  fatGrams: '',
  fiberGrams: '',
  nutritionVerified: false,
  imageUrl: '',
  status: 'draft' as PublishStatus,
  availability: 'available' as MenuAvailability,
  featured: false,
  sortOrder: '0',
  isDevelopmentSample: false,
};

export const AdminMenuTab: React.FC = () => {
  const { menuItems, createMenuItem, updateMenuItem, deleteMenuItem } =
    useAppData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (item: MenuItem) => {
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
      ingredients: item.ingredients || '',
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
      if (editingId) {
        await updateMenuItem(editingId, draft);
      } else {
        await createMenuItem(draft);
      }
      setModalOpen(false);
    } catch {
      setError('Could not save menu item. Please check your permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickSampleDraft = async () => {
    setSaving(true);
    try {
      await createMenuItem({
        name: 'Sample Test Item (Replace Before Publishing)',
        category: 'Bowls & Fruit',
        description:
          'Clearly marked development test entry for verifying weekly menu editing, publishing, and display.',
        priceCents: null,
        priceLabel: 'Price TBD',
        ingredients: 'Edit this item to add verified ingredients.',
        nutrition: null,
        imageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_00_PM_00de3c70.webp',
        status: 'draft',
        availability: 'available',
        featured: false,
        sortOrder: menuItems.length,
        isDevelopmentSample: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const photoChoices = DEFAULT_BRAND_MEDIA_LIBRARY.filter(
    (m) => !m.isVideo && m.category !== 'qr'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold text-[#1F1D1E]">
            Weekly Menu &amp; Products
          </h2>
          <p className="mt-1 text-sm text-[#625A5C]">
            Create, edit, publish, unpublish, and mark items as sold out.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {menuItems.length === 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={handleQuickSampleDraft}
              className="min-h-[42px] px-4 rounded-full border border-[#E8DFE0] bg-white text-xs font-semibold text-[#625A5C] hover:text-[#1F1D1E]"
            >
              Add Sample Test Draft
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

      {menuItems.length === 0 ? (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl p-10 text-center">
          <p className="font-display text-2xl font-semibold text-[#1F1D1E] mb-2">
            No menu items yet
          </p>
          <p className="text-sm text-[#625A5C] max-w-md mx-auto">
            Click &ldquo;New Menu Item&rdquo; to add your first real product
            with verified pricing and details.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E8DFE0] rounded-3xl overflow-hidden divide-y divide-[#E8DFE0]">
          {menuItems.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 justify-between"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#FDF3F5] border border-[#E8DFE0] shrink-0">
                  <SmartImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#625A5C]">
                    <span>{item.category}</span>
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
                        item.availability === 'sold_out'
                          ? 'text-[#C91852] font-semibold'
                          : ''
                      }
                    >
                      {item.availability.replace('_', ' ')}
                    </span>
                    {item.isDevelopmentSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8F8588]">Sample</span>
                      </>
                    )}
                  </div>
                  <p className="font-semibold text-[#1F1D1E] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#625A5C] tabular-nums">
                    {formatPrice(item.priceCents, item.priceLabel)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    updateMenuItem(item.id, {
                      status: item.status === 'published' ? 'draft' : 'published',
                    })
                  }
                  className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] text-xs font-medium text-[#1F1D1E] hover:bg-[#FDF3F5]"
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
                  className="min-h-[38px] px-3.5 rounded-full border border-[#E8DFE0] text-xs font-medium text-[#1F1D1E] hover:bg-[#FDF3F5]"
                >
                  {item.availability === 'sold_out' ? 'Mark Available' : 'Sold Out'}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full border border-[#E8DFE0] text-[#1F1D1E] hover:bg-[#FDF3F5]"
                  aria-label={`Edit ${item.name}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMenuItem(item.id)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full border border-[#E8DFE0] text-[#C91852] hover:bg-[#FDF3F5]"
                  aria-label={`Delete ${item.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl border border-[#E8DFE0] max-h-[92vh] overflow-y-auto p-6 sm:p-8">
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
                      setForm({ ...form, category: e.target.value as MenuCategory })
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    placeholder="Optional"
                    className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm tabular-nums"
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
                    placeholder="e.g. $11–13 or TBD"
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
                        setForm({ ...form, nutritionVerified: e.target.checked })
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

              {/* Photo URL + Authentic Library Picker */}
              <div className="pt-2 border-t border-[#E8DFE0] space-y-2">
                <label className="block text-xs font-semibold">
                  Product Photo URL
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  placeholder="/assets/aistudio/... or https://..."
                  className="w-full min-h-[42px] rounded-xl border border-[#E8DFE0] bg-[#FCF9F7] px-3 text-sm"
                />
                <div className="flex gap-2 overflow-x-auto py-1">
                  {photoChoices.map((media) => (
                    <button
                      key={media.key}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: media.rawPath })}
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
