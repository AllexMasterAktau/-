import { AlertCircle, AlertTriangle, ArrowRight, ShieldCheck } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language, RiskItem, RiskSeverity } from '../types/calculator';

interface RisksViewProps {
  risks: RiskItem[];
  lang: Language;
  onGoToQuote: () => void;
}

const SEVERITY_CONFIG: Record<
  RiskSeverity,
  { icon: typeof AlertTriangle; colorClass: string; borderClass: string }
> = {
  high: {
    icon: AlertTriangle,
    colorClass: 'text-rose-400',
    borderClass: 'border-rose-500/30',
  },
  medium: {
    icon: AlertCircle,
    colorClass: 'text-amber-400',
    borderClass: 'border-amber-500/25',
  },
  low: {
    icon: ShieldCheck,
    colorClass: 'text-teal-300',
    borderClass: 'border-slate-800',
  },
};

export function RisksView({ risks, lang, onGoToQuote }: RisksViewProps) {
  const t = TRANSLATIONS[lang];

  return (
    <div className="space-y-4">
      <div className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-100">
            {t.risks.title}
          </h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {risks.length} {lang === 'ru' ? 'фактора(ов)' : 'factors'}
          </span>
        </div>
        <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{t.risks.subtitle}</p>

        <div className="mt-5 divide-y divide-slate-800/80">
          {risks.map((risk) => {
            const cfg = SEVERITY_CONFIG[risk.severity];
            const Icon = cfg.icon;
            return (
              <article key={risk.id} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${cfg.colorClass}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.risks.severities[risk.severity]}</span>
                  </div>
                  <div className="text-xs font-mono text-slate-300 tabular-nums">
                    {risk.budgetImpact}
                  </div>
                </div>

                <h3 className="font-display text-base font-bold text-slate-100 leading-snug">
                  {risk.title}
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed">{risk.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="text-slate-400">
                    <span className="text-slate-500">{t.risks.scheduleImpactLabel}: </span>
                    <span className="text-slate-200 font-medium">{risk.scheduleImpact}</span>
                  </div>
                  <div className="text-slate-400">
                    <span className="text-slate-500">{t.risks.mitigationLabel}: </span>
                    <span className="text-teal-300">{risk.mitigation}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={onGoToQuote}
        className="w-full min-h-[50px] px-4 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#080D16] text-sm font-bold flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        <span>{t.risks.nextQuoteBtn}</span>
        <ArrowRight className="w-4 h-4 shrink-0" />
      </button>
    </div>
  );
}
