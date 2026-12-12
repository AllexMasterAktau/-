import { useEffect, useState } from 'react';
import { Check, Lock, RefreshCw, RotateCcw } from 'lucide-react';
import { CURRENCY_SYMBOLS } from '../constants/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  ContractorSettings,
  CurrencyCode,
  Language,
  ObjectType,
  RenovationFormat,
} from '../types/calculator';
import {
  formatMoney,
  getCurrencyDivisor,
  getDerivedRubToKzt,
  getUsdToKzt,
  getUsdToRub,
  kztToCurrency,
} from '../utils/calculator';
import { parseSafeNumber, sanitizePlainText } from '../utils/validation';
import { CurrencyNumericInput } from './CurrencyNumericInput';
import { FieldHintBox, FieldHintButton } from './FieldHint';

interface SettingsViewProps {
  settings: ContractorSettings;
  onUpdateSettings: (updater: (prev: ContractorSettings) => ContractorSettings) => void;
  onResetDefaults: () => void;
  lang: Language;
  currency: CurrencyCode;
  isRefreshingRates: boolean;
  rateRefreshStatus: 'idle' | 'updated' | 'offline';
  onRefreshRates: () => void;
  onResetToAutoRates: () => void;
}

const FORMATS: RenovationFormat[] = ['cosmetic', 'capital', 'designer'];
const OBJECT_TYPES: ObjectType[] = ['new_build', 'secondary', 'house', 'commercial'];
const ALL_CURRENCIES: CurrencyCode[] = ['KZT', 'RUB', 'USD'];
const MATERIAL_PRESETS_KZT = [
  { key: 'none' as const, kzt: 0 },
  { key: 'economy' as const, kzt: 12000 },
  { key: 'standard' as const, kzt: 17000 },
  { key: 'premium' as const, kzt: 25000 },
];

interface RateDecimalInputProps {
  value: number;
  min: number;
  max: number;
  onCommit: (next: number) => void;
  ariaLabel: string;
}

function RateDecimalInput({ value, min, max, onCommit, ariaLabel }: RateDecimalInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => String(value));

  useEffect(() => {
    if (!focused) {
      setDraft(String(Math.round(value * 100) / 100));
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={focused ? draft : String(Math.round(value * 100) / 100)}
      onFocus={() => {
        setFocused(true);
        setDraft(String(Math.round(value * 100) / 100));
      }}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^\d.,]/g, '');
        setDraft(cleaned);
        const norm = cleaned.replace(',', '.').trim();
        if (norm === '' || norm === '.' || norm.endsWith('.')) return;
        const parsed = Number(norm);
        if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
          onCommit(Math.round(parsed * 100) / 100);
        }
      }}
      onBlur={() => {
        setFocused(false);
        const safe = parseSafeNumber(draft, min, max, value);
        const rounded = Math.round(safe * 100) / 100;
        onCommit(rounded);
        setDraft(String(rounded));
      }}
      className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
    />
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetDefaults,
  lang,
  currency,
  isRefreshingRates,
  rateRefreshStatus,
  onRefreshRates,
  onResetToAutoRates,
}: SettingsViewProps) {
  const t = TRANSLATIONS[lang];
  const [resetToast, setResetToast] = useState(false);
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const toggleHint = (key: string) =>
    setOpenHints((prev) => ({ ...prev, [key]: !prev[key] }));

  const sym = CURRENCY_SYMBOLS[currency];
  const usdToKzt = getUsdToKzt(settings);
  const usdToRub = getUsdToRub(settings);
  const rubToKzt = getDerivedRubToKzt(settings);
  const otherCurrencies = ALL_CURRENCIES.filter((c) => c !== currency);

  const renderOtherEquivalents = (kztVal: number, suffix = '') => {
    const parts = otherCurrencies.map((other) => {
      const val = kztToCurrency(kztVal, other, settings);
      const digits = other === 'KZT' ? 0 : val > 0 && val < 100 ? 2 : 0;
      return `≈ ${formatMoney(val, other, lang, digits)}${suffix}`;
    });
    return (
      <div className="mt-1 font-mono text-[11px] text-teal-300/90 tabular-nums break-words">
        {parts.join(' · ')}
      </div>
    );
  };

  const formatPresetValue = (kztValue: number) => {
    if (kztValue === 0) return '0';
    const converted = kztToCurrency(kztValue, currency, settings);
    const digits = currency === 'USD' && converted < 100 ? 1 : 0;
    return formatMoney(converted, currency, lang, digits);
  };

  const handleReset = () => {
    onResetDefaults();
    setResetToast(true);
    window.setTimeout(() => setResetToast(false), 3000);
  };

  const sourceLabelMap = {
    api: t.settings.rateStatus.sourceApi,
    cache: t.settings.rateStatus.sourceCache,
    fallback: t.settings.rateStatus.sourceFallback,
    manual: t.settings.rateStatus.sourceManual,
  } as const;

  const updatedTimeStr = settings.exchangeRates.lastUpdatedAt
    ? new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      }).format(new Date(settings.exchangeRates.lastUpdatedAt))
    : null;

  return (
    <section className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6 space-y-6">
      <div className="pb-4 border-b border-slate-800/80 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-100">
            {t.settings.title}
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-teal-300 font-medium">
            <Lock className="w-3.5 h-3.5" />
            {t.settings.savedNotice}
          </span>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">{t.settings.subtitle}</p>
      </div>

      {/* 1. Base Rates per m² (in Active Currency) */}
      <div className="space-y-3">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
          {t.settings.ratesTitlePrefix} ({t.settings.inCurrencyPrefix} {currency})
        </h3>
        <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-[#131D2E]">
          {FORMATS.map((fmt) => {
            const laborHintKey = `labor_${fmt}`;
            const matHintKey = `materials_${fmt}`;
            const laborValKzt = settings.ratesByFormat[fmt].laborPerSqmKzt;
            const matValKzt = settings.ratesByFormat[fmt].materialsPerSqmKzt;
            const laborLabel = `${t.settings.laborRatePrefix} (${sym}/${t.form.areaUnit})`;
            const matLabel = `${t.settings.materialsRatePrefix} (${sym}/${t.form.areaUnit})`;
            const toleranceKzt = Math.max(50, getCurrencyDivisor(currency, settings) * 0.5);

            return (
              <div key={fmt} className="p-3.5 space-y-3">
                <div className="text-sm font-semibold text-slate-100">{t.formats[fmt].title}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <label className="text-xs text-slate-300 leading-snug">{laborLabel}</label>
                      <FieldHintButton
                        open={Boolean(openHints[laborHintKey])}
                        onToggle={() => toggleHint(laborHintKey)}
                        ariaLabel={`${t.form.hints.toggleAria}: ${laborLabel}`}
                      />
                    </div>
                    <CurrencyNumericInput
                      kztValue={laborValKzt}
                      minKzt={1000}
                      maxKzt={1200000}
                      currency={currency}
                      settings={settings}
                      ariaLabel={`${t.formats[fmt].title} ${laborLabel}`}
                      onCommitKzt={(nextKzt) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          ratesByFormat: {
                            ...prev.ratesByFormat,
                            [fmt]: { ...prev.ratesByFormat[fmt], laborPerSqmKzt: nextKzt },
                          },
                        }))
                      }
                    />
                    {renderOtherEquivalents(laborValKzt, `/${t.form.areaUnit}`)}
                    <FieldHintBox
                      open={Boolean(openHints[laborHintKey])}
                      text={t.settings.hints.laborRate}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <label className="text-xs text-slate-300 leading-snug">{matLabel}</label>
                      <FieldHintButton
                        open={Boolean(openHints[matHintKey])}
                        onToggle={() => toggleHint(matHintKey)}
                        ariaLabel={`${t.form.hints.toggleAria}: ${matLabel}`}
                      />
                    </div>
                    <CurrencyNumericInput
                      kztValue={matValKzt}
                      minKzt={0}
                      maxKzt={1200000}
                      currency={currency}
                      settings={settings}
                      ariaLabel={`${t.formats[fmt].title} ${matLabel}`}
                      onCommitKzt={(nextKzt) =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          ratesByFormat: {
                            ...prev.ratesByFormat,
                            [fmt]: { ...prev.ratesByFormat[fmt], materialsPerSqmKzt: nextKzt },
                          },
                        }))
                      }
                    />
                    {renderOtherEquivalents(matValKzt, `/${t.form.areaUnit}`)}
                    <FieldHintBox
                      open={Boolean(openHints[matHintKey])}
                      text={t.settings.hints.materialsRate}
                    />

                    {/* 4 compact quick-select buttons in active currency */}
                    <div className="grid grid-cols-2 gap-1.5 mt-2">
                      {MATERIAL_PRESETS_KZT.map((preset) => {
                        const isActive =
                          preset.kzt === 0
                            ? matValKzt === 0
                            : Math.abs(matValKzt - preset.kzt) <= toleranceKzt;
                        return (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() =>
                              onUpdateSettings((prev) => ({
                                ...prev,
                                ratesByFormat: {
                                  ...prev.ratesByFormat,
                                  [fmt]: {
                                    ...prev.ratesByFormat[fmt],
                                    materialsPerSqmKzt: preset.kzt,
                                  },
                                },
                              }))
                            }
                            className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-[11px] font-medium leading-tight text-center transition-colors focus-visible:outline-2 focus-visible:outline-teal-400 ${
                              isActive
                                ? 'bg-teal-500/20 border-teal-500/60 text-teal-200'
                                : 'bg-[#0A101C] border-slate-700/80 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {t.settings.materialPresets[preset.key]} ({formatPresetValue(preset.kzt)})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Property Type Multipliers */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
              {t.settings.multipliersTitle}
            </h3>
            <FieldHintButton
              open={Boolean(openHints.multipliers)}
              onToggle={() => toggleHint('multipliers')}
              ariaLabel={`${t.form.hints.toggleAria}: ${t.settings.multipliersTitle}`}
            />
          </div>
          <FieldHintBox open={Boolean(openHints.multipliers)} text={t.settings.hints.multipliers} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OBJECT_TYPES.map((type) => (
            <div key={type} className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
              <label className="block text-xs text-slate-300 mb-1.5">
                {t.objectTypes[type].title}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min={0.5}
                max={3.0}
                step={0.05}
                value={settings.objectMultipliers[type]}
                onChange={(e) => {
                  const val = parseSafeNumber(
                    e.target.value,
                    0.5,
                    3.0,
                    settings.objectMultipliers[type]
                  );
                  onUpdateSettings((prev) => ({
                    ...prev,
                    objectMultipliers: { ...prev.objectMultipliers, [type]: val },
                  }));
                }}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 3. Currency Exchange Rates (Auto + Manual, Base 1 USD) */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
                {t.settings.currenciesTitle}
              </h3>
              <FieldHintButton
                open={Boolean(openHints.currencies)}
                onToggle={() => toggleHint('currencies')}
                ariaLabel={`${t.form.hints.toggleAria}: ${t.settings.currenciesTitle}`}
              />
            </div>
            <span className="text-xs font-mono text-slate-400">
              {settings.exchangeRates.mode === 'manual'
                ? t.settings.rateStatus.manual
                : t.settings.rateStatus.auto}{' '}
              · {sourceLabelMap[settings.exchangeRates.source]}
              {updatedTimeStr ? ` · ${t.settings.rateStatus.updatedAtPrefix} ${updatedTimeStr}` : ''}
            </span>
          </div>
          <FieldHintBox open={Boolean(openHints.currencies)} text={t.settings.hints.currencies} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.usdToKztLabel}
            </label>
            <RateDecimalInput
              value={usdToKzt}
              min={50}
              max={10000}
              ariaLabel={t.settings.usdToKztLabel}
              onCommit={(val) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  exchangeRates: {
                    ...prev.exchangeRates,
                    mode: 'manual',
                    source: 'manual',
                    usdToKzt: val,
                  },
                }))
              }
            />
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.usdToRubLabel}
            </label>
            <RateDecimalInput
              value={usdToRub}
              min={5}
              max={2000}
              ariaLabel={t.settings.usdToRubLabel}
              onCommit={(val) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  exchangeRates: {
                    ...prev.exchangeRates,
                    mode: 'manual',
                    source: 'manual',
                    usdToRub: val,
                  },
                }))
              }
            />
          </div>
        </div>

        {/* Derived cross rate + Auto/Manual controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="font-mono text-xs text-slate-300 tabular-nums">
            {t.settings.derivedRubLabel}: <span className="text-teal-300">{rubToKzt.toFixed(2)} ₸</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isRefreshingRates}
              onClick={onRefreshRates}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#131D2E] hover:bg-[#19263C] disabled:opacity-60 border border-slate-700 text-xs font-semibold text-teal-300 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingRates ? 'animate-spin' : ''}`} />
              <span>
                {isRefreshingRates
                  ? t.settings.rateStatus.refreshing
                  : t.settings.rateStatus.refreshBtn}
              </span>
            </button>

            {settings.exchangeRates.mode === 'manual' && (
              <button
                type="button"
                onClick={onResetToAutoRates}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#131D2E] hover:bg-[#19263C] border border-amber-500/40 text-xs font-semibold text-amber-300 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.settings.rateStatus.resetAutoBtn}</span>
              </button>
            )}
          </div>
        </div>

        {rateRefreshStatus !== 'idle' && (
          <div
            role="status"
            className={`px-3 py-2 rounded-lg text-xs font-medium border ${
              rateRefreshStatus === 'updated'
                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                : 'bg-amber-500/12 border-amber-500/35 text-amber-200'
            }`}
          >
            {rateRefreshStatus === 'updated'
              ? t.settings.rateStatus.updatedNotice
              : t.settings.rateStatus.offlineNotice}
          </div>
        )}
      </div>

      {/* 4. Extra Options Rates (in Active Currency) */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
              {t.settings.extrasTitlePrefix} ({currency})
            </h3>
            <FieldHintButton
              open={Boolean(openHints.extras)}
              onToggle={() => toggleHint('extras')}
              ariaLabel={`${t.form.hints.toggleAria}: ${t.settings.extrasTitlePrefix}`}
            />
          </div>
          <FieldHintBox open={Boolean(openHints.extras)} text={t.settings.hints.extras} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.bathroomRatePrefix} ({sym})
            </label>
            <CurrencyNumericInput
              kztValue={settings.extras.bathroomBaseKzt}
              minKzt={0}
              maxKzt={5000000}
              currency={currency}
              settings={settings}
              ariaLabel={`${t.settings.bathroomRatePrefix} (${sym})`}
              onCommitKzt={(val) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, bathroomBaseKzt: val },
                }))
              }
            />
            {renderOtherEquivalents(settings.extras.bathroomBaseKzt)}
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.demolitionRatePrefix} ({sym}/{t.form.areaUnit})
            </label>
            <CurrencyNumericInput
              kztValue={settings.extras.demolitionPerSqmKzt}
              minKzt={0}
              maxKzt={100000}
              currency={currency}
              settings={settings}
              ariaLabel={`${t.settings.demolitionRatePrefix} (${sym}/${t.form.areaUnit})`}
              onCommitKzt={(val) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, demolitionPerSqmKzt: val },
                }))
              }
            />
            {renderOtherEquivalents(settings.extras.demolitionPerSqmKzt, `/${t.form.areaUnit}`)}
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.wasteFixedPrefix} ({sym})
            </label>
            <CurrencyNumericInput
              kztValue={settings.extras.wasteRemovalFixedKzt}
              minKzt={0}
              maxKzt={1000000}
              currency={currency}
              settings={settings}
              ariaLabel={`${t.settings.wasteFixedPrefix} (${sym})`}
              onCommitKzt={(val) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, wasteRemovalFixedKzt: val },
                }))
              }
            />
            {renderOtherEquivalents(settings.extras.wasteRemovalFixedKzt)}
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.wastePerSqmPrefix} ({sym}/{t.form.areaUnit})
            </label>
            <CurrencyNumericInput
              kztValue={settings.extras.wasteRemovalPerSqmKzt}
              minKzt={0}
              maxKzt={50000}
              currency={currency}
              settings={settings}
              ariaLabel={`${t.settings.wastePerSqmPrefix} (${sym}/${t.form.areaUnit})`}
              onCommitKzt={(val) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, wasteRemovalPerSqmKzt: val },
                }))
              }
            />
            {renderOtherEquivalents(settings.extras.wasteRemovalPerSqmKzt, `/${t.form.areaUnit}`)}
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800 sm:col-span-2">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.deliveryPctLabel}
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={50}
              step={1}
              value={settings.extras.deliveryPercentOfMaterials}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  0,
                  50,
                  settings.extras.deliveryPercentOfMaterials
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, deliveryPercentOfMaterials: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* 5. Contacts */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
          {t.settings.contactsTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.whatsappLabel}
            </label>
            <input
              type="tel"
              maxLength={32}
              value={settings.contacts.whatsappPhone}
              onChange={(e) => {
                const val = sanitizePlainText(e.target.value, 32);
                onUpdateSettings((prev) => ({
                  ...prev,
                  contacts: { ...prev.contacts, whatsappPhone: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.telegramLabel}
            </label>
            <input
              type="url"
              maxLength={120}
              value={settings.contacts.telegramUrl}
              onChange={(e) => {
                const val = sanitizePlainText(e.target.value, 120);
                onUpdateSettings((prev) => ({
                  ...prev,
                  contacts: { ...prev.contacts, telegramUrl: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Reset Action */}
      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleReset}
          className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#131D2E] hover:bg-rose-500/15 border border-slate-700 hover:border-rose-500/50 text-slate-200 hover:text-rose-200 text-sm font-semibold inline-flex items-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>{t.settings.resetBtn}</span>
        </button>

        {resetToast && (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300"
          >
            <Check className="w-4 h-4" />
            {t.settings.resetDone}
          </span>
        )}
      </div>
    </section>
  );
}
