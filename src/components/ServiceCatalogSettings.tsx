import { useState } from 'react';
import { Check, Eye, EyeOff, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CURRENCY_SYMBOLS, DEFAULT_SERVICE_CATALOG } from '../constants/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  ContractorSettings,
  CurrencyCode,
  Language,
  ServiceCatalogItem,
  ServiceCategory,
  ServiceUnit,
} from '../types/calculator';
import { sanitizePlainText } from '../utils/validation';
import { CurrencyNumericInput } from './CurrencyNumericInput';

interface ServiceCatalogSettingsProps {
  settings: ContractorSettings;
  onUpdateSettings: (updater: (prev: ContractorSettings) => ContractorSettings) => void;
  lang: Language;
  currency: CurrencyCode;
}

const CATEGORIES: ServiceCategory[] = [
  'door',
  'room_floor',
  'room_wall',
  'room_ceiling',
  'electrical_points',
  'electrical_linear',
  'plumbing',
  'heating',
];

const UNITS: ServiceUnit[] = ['sqm', 'lm', 'pcs', 'fixed'];

const DEFAULT_UNIT_BY_CATEGORY: Record<ServiceCategory, ServiceUnit> = {
  door: 'fixed',
  room_floor: 'sqm',
  room_wall: 'sqm',
  room_ceiling: 'sqm',
  electrical_points: 'pcs',
  electrical_linear: 'lm',
  plumbing: 'lm',
  heating: 'pcs',
};

function CatalogNameInput({
  value,
  onCommit,
  ariaLabel,
}: {
  value: string;
  onCommit: (next: string) => void;
  ariaLabel: string;
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(value);

  return (
    <input
      type="text"
      maxLength={120}
      aria-label={ariaLabel}
      value={focused ? draft : value}
      onFocus={() => {
        setFocused(true);
        setDraft(value);
      }}
      onChange={(e) => {
        const clean = sanitizePlainText(e.target.value, 120);
        setDraft(clean);
        if (clean.trim().length > 0) {
          onCommit(clean.trim());
        }
      }}
      onBlur={() => {
        setFocused(false);
        const trimmed = draft.trim();
        if (trimmed.length > 0) {
          onCommit(trimmed);
          setDraft(trimmed);
        } else {
          setDraft(value);
        }
      }}
      className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
    />
  );
}

export function ServiceCatalogSettings({
  settings,
  onUpdateSettings,
  lang,
  currency,
}: ServiceCatalogSettingsProps) {
  const t = TRANSLATIONS[lang];
  const sym = CURRENCY_SYMBOLS[currency];

  const [selectedCategory, setSelectedCategory] = useState<'all' | ServiceCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategory, setNewCategory] = useState<ServiceCategory>('electrical_points');
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState<ServiceUnit>('pcs');
  const [newPriceKzt, setNewPriceKzt] = useState(5000);
  const [catalogResetToast, setCatalogResetToast] = useState(false);

  const visibleItems =
    selectedCategory === 'all'
      ? settings.serviceCatalog
      : settings.serviceCatalog.filter((item) => item.category === selectedCategory);

  const updateItem = (id: string, patch: Partial<ServiceCatalogItem>) => {
    onUpdateSettings((prev) => ({
      ...prev,
      serviceCatalog: prev.serviceCatalog.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const deleteItem = (id: string) => {
    onUpdateSettings((prev) => ({
      ...prev,
      serviceCatalog: prev.serviceCatalog.filter((item) => item.id !== id),
    }));
  };

  const handleAddService = () => {
    const cleanName = sanitizePlainText(newName, 120).trim();
    if (!cleanName) return;

    const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: ServiceCatalogItem = {
      id,
      category: newCategory,
      nameRu: cleanName,
      nameEn: cleanName,
      unit: newUnit,
      priceKzt: Math.max(0, newPriceKzt),
      visible: true,
      isCustom: true,
    };

    onUpdateSettings((prev) => ({
      ...prev,
      serviceCatalog: [...prev.serviceCatalog, newItem],
    }));

    setNewName('');
    setNewPriceKzt(5000);
    setShowAddForm(false);
  };

  const handleResetCatalog = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      serviceCatalog: DEFAULT_SERVICE_CATALOG.map((item) => ({ ...item })),
    }));
    setCatalogResetToast(true);
    window.setTimeout(() => setCatalogResetToast(false), 3000);
  };

  return (
    <div className="space-y-4 pt-2 border-t border-slate-800/80">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <h3 className="font-display text-sm sm:text-base font-bold text-slate-100">
            {t.serviceCatalog.title} ({currency})
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">{t.serviceCatalog.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/50 text-teal-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{showAddForm ? t.serviceCatalog.cancelAddBtn : t.serviceCatalog.addBtn}</span>
        </button>
      </div>

      {/* Add Custom Service Form */}
      {showAddForm && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-[#0A101C] border border-teal-500/40 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                {t.serviceCatalog.categoryLabel}
              </label>
              <select
                value={newCategory}
                onChange={(e) => {
                  const cat = e.target.value as ServiceCategory;
                  setNewCategory(cat);
                  setNewUnit(DEFAULT_UNIT_BY_CATEGORY[cat]);
                }}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#131D2E] border border-slate-700 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.serviceCatalog.categories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                {t.serviceCatalog.unitLabel}
              </label>
              <select
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value as ServiceUnit)}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#131D2E] border border-slate-700 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
              >
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {t.serviceCatalog.units[unit]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-300 mb-1">
                {t.serviceCatalog.nameLabel}
              </label>
              <input
                type="text"
                maxLength={120}
                value={newName}
                placeholder={t.serviceCatalog.namePlaceholder}
                onChange={(e) => setNewName(sanitizePlainText(e.target.value, 120))}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#131D2E] border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">
                {t.serviceCatalog.priceLabelPrefix} ({sym} / {t.serviceCatalog.units[newUnit]})
              </label>
              <CurrencyNumericInput
                kztValue={newPriceKzt}
                minKzt={0}
                maxKzt={50000000}
                currency={currency}
                settings={settings}
                ariaLabel={t.serviceCatalog.priceLabelPrefix}
                onCommitKzt={setNewPriceKzt}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!newName.trim()}
              onClick={handleAddService}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-[#080D16] text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {t.serviceCatalog.saveNewBtn}
            </button>
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <select
          aria-label={t.serviceCatalog.categoryLabel}
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value as 'all' | ServiceCategory)}
          className="w-full sm:w-80 min-h-[44px] px-3 rounded-xl bg-[#131D2E] border border-slate-700 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
        >
          <option value="all">{t.serviceCatalog.filterAll}</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {t.serviceCatalog.categories[cat]}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <button
            type="button"
            onClick={handleResetCatalog}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#131D2E] hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.serviceCatalog.resetCatalogBtn}</span>
          </button>
          {catalogResetToast && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-300 font-medium">
              <Check className="w-3.5 h-3.5" />
              {t.serviceCatalog.resetCatalogDone}
            </span>
          )}
        </div>
      </div>

      {/* Services List */}
      {visibleItems.length === 0 ? (
        <div className="p-4 rounded-xl bg-[#131D2E] border border-slate-800 text-xs text-slate-400">
          {t.serviceCatalog.emptyCategory}
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const nameVal = lang === 'ru' ? item.nameRu : item.nameEn;
            const unitText = t.serviceCatalog.units[item.unit];
            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  item.visible
                    ? 'bg-[#131D2E] border-slate-800'
                    : 'bg-[#0C1320] border-slate-800/60 opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-400">
                    <span className="text-teal-300">{t.serviceCatalog.categories[item.category]}</span>
                    {item.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">{t.serviceCatalog.customTag}</span>
                      </>
                    )}
                    {!item.visible && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-rose-300">{t.serviceCatalog.hiddenTag}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { visible: !item.visible })}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#0A101C] border border-slate-700/80 hover:border-slate-600 text-[11px] font-medium text-slate-300 inline-flex items-center gap-1.5 transition-colors"
                    >
                      {item.visible ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t.serviceCatalog.hideBtn}</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 text-teal-400" />
                          <span>{t.serviceCatalog.showBtn}</span>
                        </>
                      )}
                    </button>

                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => deleteItem(item.id)}
                        aria-label={`${t.serviceCatalog.deleteBtn}: ${nameVal}`}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#0A101C] border border-rose-500/40 hover:bg-rose-500/15 text-[11px] font-medium text-rose-300 inline-flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.serviceCatalog.deleteBtn}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.serviceCatalog.nameLabel}
                    </label>
                    <CatalogNameInput
                      value={nameVal}
                      ariaLabel={`${t.serviceCatalog.nameLabel}: ${nameVal}`}
                      onCommit={(clean) =>
                        updateItem(
                          item.id,
                          lang === 'ru' ? { nameRu: clean } : { nameEn: clean }
                        )
                      }
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.serviceCatalog.unitLabel}
                    </label>
                    <select
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, { unit: e.target.value as ServiceUnit })}
                      className="w-full min-h-[44px] px-2.5 rounded-lg bg-[#0A101C] border border-slate-700 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {t.serviceCatalog.units[u]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.serviceCatalog.priceLabelPrefix} ({sym}/{unitText})
                    </label>
                    <CurrencyNumericInput
                      kztValue={item.priceKzt}
                      minKzt={0}
                      maxKzt={50000000}
                      currency={currency}
                      settings={settings}
                      ariaLabel={`${nameVal} ${t.serviceCatalog.priceLabelPrefix}`}
                      onCommitKzt={(nextKzt) => updateItem(item.id, { priceKzt: nextKzt })}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
