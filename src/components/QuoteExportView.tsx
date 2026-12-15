import { useMemo, useState } from 'react';
import { Check, Copy, FileDown, MessageCircle, Send } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  CalculatorInput,
  CalculatorMode,
  ContractorSettings,
  DetailedEstimateResult,
  EstimateResult,
  Language,
  QuoteForm,
  RiskItem,
} from '../types/calculator';
import { buildQuoteText } from '../utils/calculator';
import { buildDetailedQuoteText } from '../utils/detailedCalculator';
import { generateDetailedEstimatePdf, generateEstimatePdf } from '../utils/pdfExport';
import {
  buildWhatsAppUrl,
  extractTelegramHandle,
  sanitizePlainText,
  sanitizeTelegramUrl,
} from '../utils/validation';

interface QuoteExportViewProps {
  input: CalculatorInput;
  estimate: EstimateResult;
  detailedEstimate?: DetailedEstimateResult;
  calcMode?: CalculatorMode;
  risks: RiskItem[];
  settings: ContractorSettings;
  quoteForm: QuoteForm;
  onQuoteFormChange: (next: QuoteForm) => void;
  lang: Language;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function QuoteExportView({
  input,
  estimate,
  detailedEstimate,
  calcMode = 'express',
  risks,
  settings,
  quoteForm,
  onQuoteFormChange,
  lang,
}: QuoteExportViewProps) {
  const t = TRANSLATIONS[lang];
  const [notice, setNotice] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const quoteText = useMemo(
    () =>
      calcMode === 'detailed' && detailedEstimate
        ? buildDetailedQuoteText(detailedEstimate, quoteForm, settings, lang)
        : buildQuoteText(input, estimate, risks, quoteForm, lang, settings),
    [calcMode, detailedEstimate, input, estimate, risks, quoteForm, lang, settings]
  );

  const whatsappHref = useMemo(
    () => buildWhatsAppUrl(settings.contacts.whatsappPhone, quoteText),
    [settings.contacts.whatsappPhone, quoteText]
  );

  const telegramHref = useMemo(
    () => sanitizeTelegramUrl(settings.contacts.telegramUrl),
    [settings.contacts.telegramUrl]
  );

  const telegramHandle = useMemo(
    () => extractTelegramHandle(settings.contacts.telegramUrl),
    [settings.contacts.telegramUrl]
  );

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleCopyOnly = async () => {
    await copyTextSafely(quoteText);
    showTempNotice(t.quote.copiedNotice);
  };

  const handleTelegramClick = async () => {
    await copyTextSafely(quoteText);
    showTempNotice(t.quote.telegramCopiedNotice);
  };

  const handleDownloadPdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      if (calcMode === 'detailed' && detailedEstimate) {
        await generateDetailedEstimatePdf(detailedEstimate, quoteForm, settings, lang);
      } else {
        await generateEstimatePdf(input, estimate, risks, quoteForm, settings, lang);
      }
      showTempNotice(t.quote.pdfSuccess);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-100">
            {t.quote.title}
          </h2>
          <p className="mt-1 text-sm text-slate-400 leading-relaxed">{t.quote.subtitle}</p>
        </div>

        {/* Client Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="client-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.quote.nameLabel}
            </label>
            <input
              id="client-name"
              type="text"
              maxLength={80}
              placeholder={t.quote.namePlaceholder}
              value={quoteForm.name}
              onChange={(e) =>
                onQuoteFormChange({
                  ...quoteForm,
                  name: sanitizePlainText(e.target.value, 80),
                })
              }
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0A101C] border border-slate-700/90 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="client-city" className="block text-xs font-medium text-slate-300 mb-1.5">
              {t.quote.cityLabel}
            </label>
            <input
              id="client-city"
              type="text"
              maxLength={80}
              placeholder={t.quote.cityPlaceholder}
              value={quoteForm.city}
              onChange={(e) =>
                onQuoteFormChange({
                  ...quoteForm,
                  city: sanitizePlainText(e.target.value, 80),
                })
              }
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0A101C] border border-slate-700/90 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="client-comment" className="block text-xs font-medium text-slate-300 mb-1.5">
            {t.quote.commentLabel}
          </label>
          <textarea
            id="client-comment"
            rows={3}
            maxLength={400}
            placeholder={t.quote.commentPlaceholder}
            value={quoteForm.comment}
            onChange={(e) =>
              onQuoteFormChange({
                ...quoteForm,
                comment: sanitizePlainText(e.target.value, 400),
              })
            }
            className="w-full p-3.5 rounded-xl bg-[#0A101C] border border-slate-700/90 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none resize-y"
          />
        </div>

        {/* Status Notification */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm font-medium flex items-center gap-2"
          >
            <Check className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{notice}</span>
          </div>
        )}

        {/* Primary Action Buttons (48px+ ergonomic mobile targets) */}
        <div className="space-y-2.5 pt-1">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-[#06120D] font-bold text-sm flex items-center justify-center gap-2.5 transition-all focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span className="truncate">
              {t.quote.whatsappBtn} ({settings.contacts.whatsappPhone})
            </span>
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleTelegramClick}
              className="min-h-[50px] px-4 py-3 rounded-xl bg-[#131D2E] hover:bg-[#19263C] border border-sky-500/40 text-sky-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Send className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="truncate">
                {t.quote.telegramBtn} ({telegramHandle})
              </span>
            </a>

            <button
              type="button"
              onClick={handleCopyOnly}
              className="min-h-[50px] px-4 py-3 rounded-xl bg-[#131D2E] hover:bg-[#19263C] border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Copy className="w-4 h-4 text-teal-400 shrink-0" />
              <span className="whitespace-nowrap">{t.quote.copyBtn}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={handleDownloadPdf}
            className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 active:scale-[0.99] text-[#080D16] font-bold text-sm flex items-center justify-center gap-2.5 transition-all focus-visible:outline-2 focus-visible:outline-teal-400"
          >
            <FileDown className="w-5 h-5 shrink-0" />
            <span>{isGeneratingPdf ? t.quote.pdfGenerating : t.quote.pdfBtn}</span>
          </button>
        </div>

        {/* Structured Plain-Text Request Preview */}
        <div className="pt-3 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">{t.quote.previewLabel}</span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {quoteText.length} chars
            </span>
          </div>
          <pre className="p-3.5 rounded-xl bg-[#0A101C] border border-slate-800 text-xs font-mono text-slate-300 whitespace-pre-wrap break-words leading-relaxed max-h-72 overflow-y-auto">
            {quoteText}
          </pre>
        </div>
      </section>
    </div>
  );
}
