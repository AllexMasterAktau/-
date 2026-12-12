import { useState } from 'react';
import { ArrowRight, Clock, Layers, Ruler } from 'lucide-react';
import { FieldHintBox, FieldHintButton } from './FieldHint';
import { TRANSLATIONS } from '../i18n/translations';
import type { EstimateResult, Language } from '../types/calculator';
import { formatMoney } from '../utils/calculator';

interface EstimateViewProps {
  estimate: EstimateResult;
  lang: Language;
  onGoToRisks: () => void;
  onGoToQuote: () => void;
}

export function EstimateView({
  estimate,
  lang,
  onGoToRisks,
  onGoToQuote,
}: EstimateViewProps) {
  const t = TRANSLATIONS[lang];
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const toggleHint = (key: string) =>
    setOpenHints((prev) => ({ ...prev, [key]: !prev[key] }));

  const breakdownRows = [
    {
      id: 'labor',
      label: t.estimate.laborLabel,
      amount: estimate.laborCost,
      pct: estimate.shares.laborPct,
      barColor: 'bg-teal-400',
      textColor: 'text-teal-300',
    },
    {
      id: 'materials',
      label: t.estimate.materialsLabel,
      amount: estimate.materialsCost,
      pct: estimate.shares.materialsPct,
      barColor: 'bg-emerald-400',
      textColor: 'text-emerald-300',
    },
    {
      id: 'options',
      label: t.estimate.optionsLabel,
      amount: estimate.optionsAndLogisticsCost,
      pct: estimate.shares.optionsPct,
      barColor: 'bg-amber-400',
      textColor: 'text-amber-300',
    },
  ];

  const volumeRows = [
    { label: t.estimate.floorLabel, value: `${estimate.volumes.floorArea} ${t.form.areaUnit}` },
    { label: t.estimate.ceilingLabel, value: `${estimate.volumes.ceilingArea} ${t.form.areaUnit}` },
    { label: t.estimate.wallsLabel, value: `~${estimate.volumes.wallArea} ${t.form.areaUnit}` },
    { label: t.estimate.wetZoneLabel, value: `~${estimate.volumes.wetZoneArea} ${t.form.areaUnit}` },
  ];

  return (
    <div className="space-y-5">
      {/* Primary Budget Summary Card */}
      <section className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6">
        <div className="text-xs font-medium text-slate-400">{t.estimate.rangeLabel}</div>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono tabular-nums">
          <span className="text-2xl sm:text-3xl font-bold text-teal-300">
            {formatMoney(estimate.minTotal, estimate.currency, lang)}
          </span>
          <span className="text-slate-500 font-semibold">—</span>
          <span className="text-2xl sm:text-3xl font-bold text-slate-100">
            {formatMoney(estimate.maxTotal, estimate.currency, lang)}
          </span>
        </div>

        {/* Key Analytical Ratios Row */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{t.estimate.durationLabel}</span>
            </div>
            <div className="mt-1 font-mono text-base sm:text-lg font-bold text-slate-100 tabular-nums">
              {estimate.daysMin}–{estimate.daysMax}{' '}
              <span className="text-xs font-normal text-slate-400">{t.estimate.workingDays}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <Layers className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>{t.estimate.effectiveAreaLabel}</span>
              <FieldHintButton
                open={Boolean(openHints.effectiveArea)}
                onToggle={() => toggleHint('effectiveArea')}
                ariaLabel={`${t.form.hints.toggleAria}: ${t.estimate.effectiveAreaLabel}`}
              />
            </div>
            <div className="mt-1 font-mono text-base sm:text-lg font-bold text-slate-100 tabular-nums">
              {estimate.volumes.effectiveArea}{' '}
              <span className="text-xs font-normal text-slate-400">{t.form.areaUnit}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Ruler className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{t.estimate.avgPerSqm}</span>
            </div>
            <div className="mt-1 font-mono text-base sm:text-lg font-bold text-slate-100 tabular-nums">
              {formatMoney(estimate.pricePerSqmAvg, estimate.currency, lang)}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <span>{t.estimate.heightCoeffLabel}</span>
              <FieldHintButton
                open={Boolean(openHints.coefficients)}
                onToggle={() => toggleHint('coefficients')}
                ariaLabel={`${t.form.hints.toggleAria}: ${t.estimate.heightCoeffLabel}`}
              />
            </div>
            <div className="mt-1 font-mono text-base sm:text-lg font-bold text-slate-200 tabular-nums">
              ×{estimate.volumes.heightFactor.toFixed(2)}{' '}
              <span className="text-xs font-normal text-slate-400">
                / ×{estimate.volumes.objectFactor.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {(openHints.effectiveArea || openHints.coefficients) && (
          <div className="mt-3 space-y-2">
            <FieldHintBox
              open={Boolean(openHints.effectiveArea)}
              text={t.estimate.hints.effectiveArea}
            />
            <FieldHintBox
              open={Boolean(openHints.coefficients)}
              text={t.estimate.hints.coefficients}
            />
          </div>
        )}
      </section>

      {/* Cost Distribution Visual Chart & Line Breakdown */}
      <section className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base sm:text-lg font-bold text-slate-100">
            {t.estimate.chartTitle}
          </h3>
          <span className="font-mono text-xs text-slate-400 tabular-nums">100%</span>
        </div>

        {/* Responsive Stacked Bar Chart (safe down to 360px, zero horizontal scroll) */}
        <div
          role="img"
          aria-label={t.estimate.chartTitle}
          className="w-full h-5 rounded-lg overflow-hidden flex bg-slate-900 border border-slate-800"
        >
          <div
            style={{ width: `${estimate.shares.laborPct}%` }}
            className="bg-teal-400 h-full transition-all duration-200"
            title={`${t.estimate.laborLabel}: ${estimate.shares.laborPct}%`}
          />
          <div
            style={{ width: `${estimate.shares.materialsPct}%` }}
            className="bg-emerald-400 h-full transition-all duration-200"
            title={`${t.estimate.materialsLabel}: ${estimate.shares.materialsPct}%`}
          />
          <div
            style={{ width: `${estimate.shares.optionsPct}%` }}
            className="bg-amber-400 h-full transition-all duration-200"
            title={`${t.estimate.optionsLabel}: ${estimate.shares.optionsPct}%`}
          />
        </div>

        {/* Clean Cost Breakdown Rows */}
        <div className="divide-y divide-slate-800/80">
          {breakdownRows.map((row) => (
            <div key={row.id} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${row.barColor}`} />
                  <span className="text-sm text-slate-200 leading-snug">{row.label}</span>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm sm:text-base font-bold text-slate-100 tabular-nums">
                    {formatMoney(row.amount, estimate.currency, lang)}
                  </div>
                  <div className={`font-mono text-xs tabular-nums ${row.textColor}`}>
                    {row.pct}%
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Surface Work Volumes */}
      <section className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <h3 className="font-display text-base sm:text-lg font-bold text-slate-100">
            {t.estimate.volumesTitle}
          </h3>
          <span className="font-mono text-xs sm:text-sm font-semibold text-teal-300 tabular-nums">
            {t.estimate.totalVolumeLabel}: ~{estimate.volumes.totalSurfaceVolume} {t.form.areaUnit}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4">
          {volumeRows.map((item) => (
            <div key={item.label}>
              <div className="text-xs text-slate-400 leading-snug">{item.label}</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-100 tabular-nums">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Action Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onGoToRisks}
          className="min-h-[48px] px-4 py-3 rounded-xl bg-[#131D2E] hover:bg-[#19263C] border border-slate-700/90 text-slate-100 text-sm font-semibold flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
        >
          <span className="truncate">{t.estimate.nextRisksBtn}</span>
          <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onGoToQuote}
          className="min-h-[48px] px-4 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#080D16] text-sm font-bold flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <span className="truncate">{t.estimate.nextQuoteBtn}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}
