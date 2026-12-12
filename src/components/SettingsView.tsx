import { useState } from 'react';
import { Check, Lock, RotateCcw } from 'lucide-react';
import { FieldHintBox, FieldHintButton } from './FieldHint';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  ContractorSettings,
  CurrencyCode,
  Language,
  ObjectType,
  RenovationFormat,
} from '../types/calculator';
import { formatMoney, getCurrencyDivisor } from '../utils/calculator';
import { parseSafeNumber, sanitizePlainText } from '../utils/validation';

interface SettingsViewProps {
  settings: ContractorSettings;
  onUpdateSettings: (updater: (prev: ContractorSettings) => ContractorSettings) => void;
  onResetDefaults: () => void;
  lang: Language;
  currency: CurrencyCode;
}

const FORMATS: RenovationFormat[] = ['cosmetic', 'capital', 'designer'];
const OBJECT_TYPES: ObjectType[] = ['new_build', 'secondary', 'house', 'commercial'];
const MATERIAL_PRESETS_KZT = [
  { key: 'none' as const, kzt: 0 },
  { key: 'economy' as const, kzt: 12000 },
  { key: 'standard' as const, kzt: 17000 },
  { key: 'premium' as const, kzt: 25000 },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetDefaults,
  lang,
  currency,
}: SettingsViewProps) {
  const t = TRANSLATIONS[lang];
  const [resetToast, setResetToast] = useState(false);
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const toggleHint = (key: string) =>
    setOpenHints((prev) => ({ ...prev, [key]: !prev[key] }));

  const divisor = getCurrencyDivisor(currency, settings);

  const formatPresetValue = (kztValue: number) => {
    if (kztValue === 0) return '0';
    const converted = currency === 'KZT' ? kztValue : Math.round(kztValue / divisor);
    return formatMoney(converted, currency, lang);
  };

  const handleReset = () => {
    onResetDefaults();
    setResetToast(true);
    window.setTimeout(() => setResetToast(false), 3000);
  };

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

      {/* 1. Base Rates per m² (KZT) */}
      <div className="space-y-3">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
          {t.settings.ratesTitle}
        </h3>
        <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-[#131D2E]">
          {FORMATS.map((fmt) => {
            const laborHintKey = `labor_${fmt}`;
            const matHintKey = `materials_${fmt}`;
            const laborVal = settings.ratesByFormat[fmt].laborPerSqmKzt;
            const matVal = settings.ratesByFormat[fmt].materialsPerSqmKzt;

            return (
              <div key={fmt} className="p-3.5 space-y-3">
                <div className="text-sm font-semibold text-slate-100">{t.formats[fmt].title}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <label className="text-xs text-slate-300 leading-snug">
                        {t.settings.laborRateLabel}
                      </label>
                      <FieldHintButton
                        open={Boolean(openHints[laborHintKey])}
                        onToggle={() => toggleHint(laborHintKey)}
                        ariaLabel={`${t.form.hints.toggleAria}: ${t.settings.laborRateLabel}`}
                      />
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1000}
                      max={1200000}
                      step={500}
                      value={laborVal}
                      onChange={(e) => {
                        const val = parseSafeNumber(e.target.value, 1000, 1200000, laborVal);
                        onUpdateSettings((prev) => ({
                          ...prev,
                          ratesByFormat: {
                            ...prev.ratesByFormat,
                            [fmt]: { ...prev.ratesByFormat[fmt], laborPerSqmKzt: val },
                          },
                        }));
                      }}
                      className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
                    />
                    {currency !== 'KZT' && (
                      <div className="mt-1 font-mono text-[11px] text-teal-300/90 tabular-nums">
                        ≈ {formatMoney(Math.round(laborVal / divisor), currency, lang)}/{t.form.areaUnit}
                      </div>
                    )}
                    <FieldHintBox open={Boolean(openHints[laborHintKey])} text={t.settings.hints.laborRate} />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <label className="text-xs text-slate-300 leading-snug">
                        {t.settings.materialsRateLabel}
                      </label>
                      <FieldHintButton
                        open={Boolean(openHints[matHintKey])}
                        onToggle={() => toggleHint(matHintKey)}
                        ariaLabel={`${t.form.hints.toggleAria}: ${t.settings.materialsRateLabel}`}
                      />
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={1200000}
                      step={500}
                      value={matVal}
                      onChange={(e) => {
                        const val = parseSafeNumber(e.target.value, 0, 1200000, matVal);
                        onUpdateSettings((prev) => ({
                          ...prev,
                          ratesByFormat: {
                            ...prev.ratesByFormat,
                            [fmt]: { ...prev.ratesByFormat[fmt], materialsPerSqmKzt: val },
                          },
                        }));
                      }}
                      className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
                    />
                    {currency !== 'KZT' && (
                      <div className="mt-1 font-mono text-[11px] text-teal-300/90 tabular-nums">
                        ≈ {formatMoney(Math.round(matVal / divisor), currency, lang)}/{t.form.areaUnit}
                      </div>
                    )}
                    <FieldHintBox
                      open={Boolean(openHints[matHintKey])}
                      text={t.settings.hints.materialsRate}
                    />

                    {/* 4 compact quick-select buttons in active currency equivalent */}
                    <div className="grid grid-cols-2 gap-1.5 mt-2">
                      {MATERIAL_PRESETS_KZT.map((preset) => {
                        const isActive = matVal === preset.kzt;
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

      {/* 3. Currency Exchange Rates */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div>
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
          <FieldHintBox open={Boolean(openHints.currencies)} text={t.settings.hints.currencies} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.rubRateLabel}
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0.1}
              max={1000}
              step={0.1}
              value={settings.currencyRatesKzt.RUB}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  0.1,
                  1000,
                  settings.currencyRatesKzt.RUB
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  currencyRatesKzt: { ...prev.currencyRatesKzt, RUB: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.usdRateLabel}
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={10}
              max={10000}
              step={1}
              value={settings.currencyRatesKzt.USD}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  10,
                  10000,
                  settings.currencyRatesKzt.USD
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  currencyRatesKzt: { ...prev.currencyRatesKzt, USD: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* 4. Extra Options Rates */}
      <div className="space-y-3 pt-2 border-t border-slate-800/80">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-200">
              {t.settings.extrasTitle}
            </h3>
            <FieldHintButton
              open={Boolean(openHints.extras)}
              onToggle={() => toggleHint('extras')}
              ariaLabel={`${t.form.hints.toggleAria}: ${t.settings.extrasTitle}`}
            />
          </div>
          <FieldHintBox open={Boolean(openHints.extras)} text={t.settings.hints.extras} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.bathroomRateLabel}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={5000000}
              step={10000}
              value={settings.extras.bathroomBaseKzt}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  0,
                  5000000,
                  settings.extras.bathroomBaseKzt
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, bathroomBaseKzt: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.demolitionRateLabel}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={100000}
              step={500}
              value={settings.extras.demolitionPerSqmKzt}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  0,
                  100000,
                  settings.extras.demolitionPerSqmKzt
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, demolitionPerSqmKzt: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.wasteFixedLabel}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={1000000}
              step={5000}
              value={settings.extras.wasteRemovalFixedKzt}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  0,
                  1000000,
                  settings.extras.wasteRemovalFixedKzt
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, wasteRemovalFixedKzt: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
          </div>

          <div className="p-3 rounded-xl bg-[#131D2E] border border-slate-800">
            <label className="block text-xs text-slate-300 mb-1.5">
              {t.settings.wastePerSqmLabel}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={50000}
              step={100}
              value={settings.extras.wasteRemovalPerSqmKzt}
              onChange={(e) => {
                const val = parseSafeNumber(
                  e.target.value,
                  0,
                  50000,
                  settings.extras.wasteRemovalPerSqmKzt
                );
                onUpdateSettings((prev) => ({
                  ...prev,
                  extras: { ...prev.extras, wasteRemovalPerSqmKzt: val },
                }));
              }}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
            />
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
