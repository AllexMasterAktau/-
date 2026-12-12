import { useMemo, useState } from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { CalculatorForm } from './components/CalculatorForm';
import { EstimateView } from './components/EstimateView';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { QuoteExportView } from './components/QuoteExportView';
import { RisksView } from './components/RisksView';
import { SettingsView } from './components/SettingsView';
import { useLocalCalculatorState } from './hooks/useLocalSettings';
import { TRANSLATIONS } from './i18n/translations';
import type { ActiveTab, CurrencyCode, Language, QuoteForm } from './types/calculator';
import { calculateEstimate, generateRisks } from './utils/calculator';

export default function App() {
  const [lang, setLang] = useState<Language>('ru');
  const [currency, setCurrency] = useState<CurrencyCode>('KZT');
  const [activeTab, setActiveTab] = useState<ActiveTab>('params');
  const [desktopContour, setDesktopContour] = useState<'estimate' | 'risks' | 'quote'>('estimate');

  const { settings, updateSettings, resetSettings, input, setInput } =
    useLocalCalculatorState();

  const [quoteForm, setQuoteForm] = useState<QuoteForm>({
    name: '',
    city: 'Актау',
    comment: '',
  });

  const t = TRANSLATIONS[lang];

  const handleLanguageChange = (nextLang: Language) => {
    setLang(nextLang);
    setQuoteForm((prev) => {
      if (prev.city === 'Актау' && nextLang === 'en') {
        return { ...prev, city: 'Aktau' };
      }
      if (prev.city === 'Aktau' && nextLang === 'ru') {
        return { ...prev, city: 'Актау' };
      }
      return prev;
    });
  };

  const estimate = useMemo(
    () => calculateEstimate(input, settings, currency),
    [input, settings, currency]
  );

  const risks = useMemo(
    () => generateRisks(input, estimate, lang),
    [input, estimate, lang]
  );

  const handleSelectMobileTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab === 'estimate' || tab === 'risks' || tab === 'quote') {
      setDesktopContour(tab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleDesktopSettings = () => {
    setActiveTab((prev) => (prev === 'settings' ? 'params' : 'settings'));
  };

  const handleJumpToContour = (contour: 'estimate' | 'risks' | 'quote') => {
    setDesktopContour(contour);
    setActiveTab(contour);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#080D16] text-slate-100">
      <Header
        lang={lang}
        onLangChange={handleLanguageChange}
        currency={currency}
        onCurrencyChange={setCurrency}
        onOpenSettings={handleToggleDesktopSettings}
        isSettingsActive={activeTab === 'settings'}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
        {/* Compact Brand Masthead */}
        <div className="mb-6 pb-5 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-xs sm:text-sm font-semibold text-teal-400 tracking-wide">
              {t.brandSubtitle}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-50 [text-wrap:balance]">
              {t.appTitle}
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">{t.appLead}</p>
          </div>

          <div className="inline-flex items-center gap-2 text-xs text-slate-400 shrink-0">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t.localFirstBadge}</span>
          </div>
        </div>

        {/* Settings Mode (Desktop or Mobile) */}
        {activeTab === 'settings' ? (
          <div className="max-w-4xl mx-auto space-y-4">
            <button
              type="button"
              onClick={() => setActiveTab('params')}
              className="hidden lg:inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-xl bg-[#0F1725] border border-slate-800 hover:border-slate-700 text-sm text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>{t.tabs.params}</span>
            </button>
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetDefaults={resetSettings}
              lang={lang}
              currency={currency}
            />
          </div>
        ) : (
          <>
            {/* Mobile Single-Active-Tab View (< lg) */}
            <div className="lg:hidden">
              {activeTab === 'params' && (
                <CalculatorForm
                  input={input}
                  onChange={setInput}
                  estimate={estimate}
                  lang={lang}
                  onJumpToEstimate={() => handleJumpToContour('estimate')}
                />
              )}
              {activeTab === 'estimate' && (
                <EstimateView
                  estimate={estimate}
                  lang={lang}
                  onGoToRisks={() => handleJumpToContour('risks')}
                  onGoToQuote={() => handleJumpToContour('quote')}
                />
              )}
              {activeTab === 'risks' && (
                <RisksView
                  risks={risks}
                  lang={lang}
                  onGoToQuote={() => handleJumpToContour('quote')}
                />
              )}
              {activeTab === 'quote' && (
                <QuoteExportView
                  input={input}
                  estimate={estimate}
                  risks={risks}
                  settings={settings}
                  quoteForm={quoteForm}
                  onQuoteFormChange={setQuoteForm}
                  lang={lang}
                />
              )}
            </div>

            {/* Desktop 2-Column Analytical Terminal (>= lg) */}
            <div className="hidden lg:grid lg:grid-cols-12 lg:gap-6 items-start">
              <div className="lg:col-span-5">
                <CalculatorForm
                  input={input}
                  onChange={setInput}
                  estimate={estimate}
                  lang={lang}
                  onJumpToEstimate={() => handleJumpToContour('estimate')}
                />
              </div>

              <div className="lg:col-span-7 space-y-5">
                {/* Three-Contour Segmented Switcher */}
                <div
                  role="tablist"
                  aria-label="Calculation Contours"
                  className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0F1725] border border-slate-800"
                >
                  {(
                    [
                      { id: 'estimate', label: t.tabs.estimate },
                      { id: 'risks', label: `${t.tabs.risks} (${risks.length})` },
                      { id: 'quote', label: t.tabs.quote },
                    ] as const
                  ).map((tab) => {
                    const active = desktopContour === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setDesktopContour(tab.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-lg text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-teal-400 ${
                          active
                            ? 'bg-teal-500/20 text-teal-200 border border-teal-500/40'
                            : 'text-slate-400 hover:text-slate-200 border border-transparent'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {desktopContour === 'estimate' && (
                  <EstimateView
                    estimate={estimate}
                    lang={lang}
                    onGoToRisks={() => handleJumpToContour('risks')}
                    onGoToQuote={() => handleJumpToContour('quote')}
                  />
                )}

                {desktopContour === 'risks' && (
                  <RisksView
                    risks={risks}
                    lang={lang}
                    onGoToQuote={() => handleJumpToContour('quote')}
                  />
                )}

                {desktopContour === 'quote' && (
                  <QuoteExportView
                    input={input}
                    estimate={estimate}
                    risks={risks}
                    settings={settings}
                    quoteForm={quoteForm}
                    onQuoteFormChange={setQuoteForm}
                    lang={lang}
                  />
                )}
              </div>
            </div>
          </>
        )}

        {/* Preliminary Estimate Disclaimer */}
        <aside className="mt-8 pt-5 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
          {t.disclaimer}
        </aside>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#0A101C] pb-20 lg:pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-400">
          <span className="font-semibold text-slate-200">{t.brandName}</span>
          <span>{t.brandSubtitle}</span>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectMobileTab}
        lang={lang}
        risksCount={risks.length}
      />
    </div>
  );
}
