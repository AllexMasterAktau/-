import { useState } from 'react';
import { Building2, Check, Home, Layers, Minus, Plus, Store, ArrowRight } from 'lucide-react';
import { FieldHintBox, FieldHintButton } from './FieldHint';
import {
  AREA_MAX,
  AREA_MIN,
  CEILING_PRESETS,
  HEIGHT_MAX,
  HEIGHT_MIN,
} from '../constants/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  CalculatorInput,
  EstimateResult,
  Language,
  ObjectType,
  RenovationFormat,
} from '../types/calculator';
import { formatMoney } from '../utils/calculator';
import { parseSafeNumber, sanitizeArea, sanitizeHeight } from '../utils/validation';

interface CalculatorFormProps {
  input: CalculatorInput;
  onChange: (next: CalculatorInput) => void;
  estimate: EstimateResult;
  lang: Language;
  onJumpToEstimate: () => void;
}

const OBJECT_TYPE_META: Array<{ id: ObjectType; icon: typeof Building2 }> = [
  { id: 'new_build', icon: Layers },
  { id: 'secondary', icon: Building2 },
  { id: 'house', icon: Home },
  { id: 'commercial', icon: Store },
];

const FORMATS: RenovationFormat[] = ['cosmetic', 'capital', 'designer'];

export function CalculatorForm({
  input,
  onChange,
  estimate,
  lang,
  onJumpToEstimate,
}: CalculatorFormProps) {
  const t = TRANSLATIONS[lang];
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const toggleHint = (key: string) =>
    setOpenHints((prev) => ({ ...prev, [key]: !prev[key] }));

  const areaProgress = ((input.area - AREA_MIN) / (AREA_MAX - AREA_MIN)) * 100;

  const setObjectType = (objectType: ObjectType) => {
    const autoDemolition =
      objectType === 'secondary' ? true : objectType === 'new_build' ? false : input.demolition;
    onChange({
      ...input,
      objectType,
      demolition: autoDemolition,
    });
  };

  const updateArea = (raw: number) => {
    onChange({ ...input, area: sanitizeArea(raw) });
  };

  const updateHeight = (raw: number) => {
    onChange({ ...input, ceilingHeight: sanitizeHeight(raw) });
  };

  return (
    <section
      aria-label={t.form.sectionTitle}
      className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6 space-y-6"
    >
      <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-800/80">
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-100">
          {t.form.sectionTitle}
        </h2>
        <span className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap">
          {input.area} {t.form.areaUnit} · {input.ceilingHeight.toFixed(1)} {t.form.heightUnit}
        </span>
      </div>

      {/* 1. Property Type */}
      <div className="space-y-2.5">
        <div>
          <div className="flex items-center gap-1.5">
            <label className="text-sm font-medium text-slate-300">
              {t.form.objectTypeLabel}
            </label>
            <FieldHintButton
              open={Boolean(openHints.objectType)}
              onToggle={() => toggleHint('objectType')}
              ariaLabel={`${t.form.hints.toggleAria}: ${t.form.objectTypeLabel}`}
            />
          </div>
          <FieldHintBox open={Boolean(openHints.objectType)} text={t.form.hints.objectType} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {OBJECT_TYPE_META.map(({ id, icon: Icon }) => {
            const active = input.objectType === id;
            const copy = t.objectTypes[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setObjectType(id)}
                className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 focus-visible:outline-2 focus-visible:outline-teal-400 ${
                  active
                    ? 'bg-teal-500/12 border-teal-500/60 text-slate-100'
                    : 'bg-[#131D2E] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Icon
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    active ? 'text-teal-300' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-snug">{copy.title}</div>
                  <div className="text-xs text-slate-400 leading-snug mt-0.5">{copy.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Floor Area: Slider + Steppers + Exact Input */}
      <div className="space-y-2 pt-2 border-t border-slate-800/70">
        <div className="flex items-center justify-between gap-3">
          <div>
            <label htmlFor="area-number-input" className="text-sm font-medium text-slate-300">
              {t.form.areaLabel}
            </label>
            <span className="ml-2 text-xs text-slate-500">({t.form.areaRangeHint})</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease area"
              onClick={() => updateArea(input.area - 1)}
              className="w-11 h-11 rounded-xl bg-[#131D2E] border border-slate-700/80 hover:border-teal-500/50 active:scale-95 flex items-center justify-center text-slate-200 transition-transform focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="relative flex items-center">
              <input
                id="area-number-input"
                type="number"
                inputMode="numeric"
                min={AREA_MIN}
                max={AREA_MAX}
                step={1}
                value={input.area}
                onChange={(e) =>
                  updateArea(parseSafeNumber(e.target.value, AREA_MIN, AREA_MAX, input.area))
                }
                className="w-20 h-11 px-2 text-center font-mono text-base font-bold text-teal-300 bg-[#0A101C] border border-slate-700 rounded-xl focus:border-teal-400 focus:outline-none tabular-nums"
              />
            </div>
            <button
              type="button"
              aria-label="Increase area"
              onClick={() => updateArea(input.area + 1)}
              className="w-11 h-11 rounded-xl bg-[#131D2E] border border-slate-700/80 hover:border-teal-500/50 active:scale-95 flex items-center justify-center text-slate-200 transition-transform focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <input
          type="range"
          aria-label={t.form.areaLabel}
          min={AREA_MIN}
          max={AREA_MAX}
          step={1}
          value={input.area}
          onChange={(e) => updateArea(Number(e.target.value))}
          style={{ '--slider-progress': `${areaProgress}%` } as React.CSSProperties}
          className="ibs-slider"
        />

        <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums -mt-1">
          <span>{AREA_MIN} {t.form.areaUnit}</span>
          <span>120 {t.form.areaUnit}</span>
          <span>250 {t.form.areaUnit}</span>
          <span>{AREA_MAX} {t.form.areaUnit}</span>
        </div>
      </div>

      {/* 3. Ceiling Height: Quick Presets + Exact Stepper/Input */}
      <div className="space-y-3 pt-2 border-t border-slate-800/70">
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 min-w-0">
              <label htmlFor="height-number-input" className="text-sm font-medium text-slate-300">
                {t.form.heightLabel}
              </label>
              <FieldHintButton
                open={Boolean(openHints.height)}
                onToggle={() => toggleHint('height')}
                ariaLabel={`${t.form.hints.toggleAria}: ${t.form.heightLabel}`}
              />
            </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Decrease ceiling height"
              onClick={() => updateHeight(input.ceilingHeight - 0.1)}
              className="w-11 h-11 rounded-xl bg-[#131D2E] border border-slate-700/80 hover:border-teal-500/50 active:scale-95 flex items-center justify-center text-slate-200 transition-transform focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              id="height-number-input"
              type="number"
              inputMode="decimal"
              min={HEIGHT_MIN}
              max={HEIGHT_MAX}
              step={0.1}
              value={input.ceilingHeight}
              onChange={(e) =>
                updateHeight(
                  parseSafeNumber(e.target.value, HEIGHT_MIN, HEIGHT_MAX, input.ceilingHeight)
                )
              }
              className="w-20 h-11 px-2 text-center font-mono text-base font-bold text-slate-100 bg-[#0A101C] border border-slate-700 rounded-xl focus:border-teal-400 focus:outline-none tabular-nums"
            />
            <button
              type="button"
              aria-label="Increase ceiling height"
              onClick={() => updateHeight(input.ceilingHeight + 0.1)}
              className="w-11 h-11 rounded-xl bg-[#131D2E] border border-slate-700/80 hover:border-teal-500/50 active:scale-95 flex items-center justify-center text-slate-200 transition-transform focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          </div>
          <FieldHintBox open={Boolean(openHints.height)} text={t.form.hints.height} />
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {CEILING_PRESETS.map((preset) => {
            const active = Math.abs(input.ceilingHeight - preset) < 0.05;
            const label = preset >= 3.6 ? `3.6+` : preset.toFixed(1);
            return (
              <button
                key={preset}
                type="button"
                onClick={() => updateHeight(preset)}
                className={`min-h-[44px] px-1 rounded-xl font-mono text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-teal-400 ${
                  active
                    ? 'bg-teal-500/20 border-teal-500/60 text-teal-200'
                    : 'bg-[#131D2E] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {label} {t.form.heightUnit}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Renovation Format */}
      <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
        <div>
          <div className="flex items-center gap-1.5">
            <label className="text-sm font-medium text-slate-300">
              {t.form.formatLabel}
            </label>
            <FieldHintButton
              open={Boolean(openHints.format)}
              onToggle={() => toggleHint('format')}
              ariaLabel={`${t.form.hints.toggleAria}: ${t.form.formatLabel}`}
            />
          </div>
          <FieldHintBox open={Boolean(openHints.format)} text={t.form.hints.format} />
        </div>
        <div className="space-y-2">
          {FORMATS.map((fmt) => {
            const active = input.format === fmt;
            const copy = t.formats[fmt];
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => onChange({ ...input, format: fmt })}
                className={`w-full min-h-[56px] p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-teal-400 ${
                  active
                    ? 'bg-teal-500/12 border-teal-500/60 text-slate-100'
                    : 'bg-[#131D2E] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{copy.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5 leading-snug">{copy.subtitle}</div>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-teal-500 border-teal-400 text-[#080D16]'
                      : 'border-slate-700 bg-transparent'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Additional Parameters */}
      <div className="space-y-3.5 pt-2 border-t border-slate-800/70">
        <div>
          <div className="flex items-center gap-1.5">
            <label className="text-sm font-medium text-slate-300">
              {t.form.extrasLabel}
            </label>
            <FieldHintButton
              open={Boolean(openHints.extras)}
              onToggle={() => toggleHint('extras')}
              ariaLabel={`${t.form.hints.toggleAria}: ${t.form.extrasLabel}`}
            />
          </div>
          <FieldHintBox open={Boolean(openHints.extras)} text={t.form.hints.extras} />
        </div>

        {/* Bathrooms segmented selector */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-300">{t.form.bathroomsLabel}</span>
          <div className="grid grid-cols-3 gap-1.5 w-44">
            {[1, 2, 3].map((cnt) => {
              const active = input.bathrooms === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => onChange({ ...input, bathrooms: cnt })}
                  className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold border transition-colors focus-visible:outline-2 focus-visible:outline-teal-400 ${
                    active
                      ? 'bg-teal-500/20 border-teal-500/60 text-teal-200'
                      : 'bg-[#131D2E] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cnt === 3 ? '3+' : cnt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle rows (>= 44px touch targets) */}
        <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-[#131D2E]">
          {[
            {
              key: 'demolition' as const,
              label: t.form.demolitionLabel,
              hint: t.form.demolitionHint,
              checked: input.demolition,
            },
            {
              key: 'wasteRemoval' as const,
              label: t.form.wasteLabel,
              hint: t.form.wasteHint,
              checked: input.wasteRemoval,
            },
            {
              key: 'materialDelivery' as const,
              label: t.form.deliveryLabel,
              hint: t.form.deliveryHint,
              checked: input.materialDelivery,
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={item.checked}
              onClick={() => onChange({ ...input, [item.key]: !item.checked })}
              className="w-full min-h-[58px] px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/30 transition-colors first:rounded-t-xl last:rounded-b-xl focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-200">{item.label}</div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">{item.hint}</div>
              </div>
              <span
                aria-hidden="true"
                className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  item.checked ? 'bg-teal-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white shadow-sm" />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile one-tap live preview jump button */}
      <div className="lg:hidden pt-1">
        <button
          type="button"
          onClick={onJumpToEstimate}
          className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 active:scale-[0.99] text-[#080D16] font-semibold text-sm flex items-center justify-between gap-2 transition-all focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <span className="truncate font-mono tabular-nums">
            {t.form.quickJumpPrefix}: {formatMoney(estimate.minTotal, estimate.currency, lang)} –{' '}
            {formatMoney(estimate.maxTotal, estimate.currency, lang)}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 font-display font-bold">
            {t.form.quickJumpBtn}
            <ArrowRight className="w-4 h-4" />
          </span>
        </button>
      </div>
    </section>
  );
}
