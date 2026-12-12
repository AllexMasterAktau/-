import type { CurrencyCode, Language } from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';
import { CURRENCY_SYMBOLS } from '../constants/defaults';

interface HeaderProps {
  lang: Language;
  onLangChange: (lang: Language) => void;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onOpenSettings: () => void;
  isSettingsActive: boolean;
}

const CURRENCIES: CurrencyCode[] = ['KZT', 'RUB', 'USD'];

export function Header({
  lang,
  onLangChange,
  currency,
  onCurrencyChange,
  onOpenSettings,
  isSettingsActive,
}: HeaderProps) {
  const t = TRANSLATIONS[lang];

  return (
    <header className="border-b border-slate-800/80 bg-[#0A101C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sm:gap-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (isSettingsActive) onOpenSettings();
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-400 rounded"
        >
          {t.brandName}
        </a>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
          {/* Currency segmented switch */}
          <div
            role="group"
            aria-label="Currency"
            className="flex items-center p-0.5 rounded-lg bg-[#0F1725] border border-slate-800"
          >
            {CURRENCIES.map((code) => {
              const active = currency === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onCurrencyChange(code)}
                  className={`min-h-[38px] px-2.5 sm:px-3 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-400 ${
                    active
                      ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {code} {CURRENCY_SYMBOLS[code]}
                </button>
              );
            })}
          </div>

          {/* Language segmented switch */}
          <div
            role="group"
            aria-label="Language"
            className="flex items-center p-0.5 rounded-lg bg-[#0F1725] border border-slate-800"
          >
            {(['ru', 'en'] as Language[]).map((l) => {
              const active = lang === l;
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => onLangChange(l)}
                  className={`min-h-[38px] px-2.5 text-xs font-mono font-semibold uppercase rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-400 ${
                    active
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              );
            })}
          </div>

          {/* Desktop Settings trigger */}
          <button
            type="button"
            onClick={onOpenSettings}
            className={`hidden lg:inline-flex items-center min-h-[40px] px-3.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-400 ${
              isSettingsActive
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-[#0F1725] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            {t.tabs.settings}
          </button>
        </div>
      </div>
    </header>
  );
}
