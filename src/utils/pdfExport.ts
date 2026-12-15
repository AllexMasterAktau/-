import { jsPDF } from 'jspdf';
import type {
  CalculatorInput,
  ContractorSettings,
  DetailedEstimateResult,
  DetailedLineComputed,
  EstimateResult,
  Language,
  QuoteForm,
  RiskItem,
} from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';
import { formatMoney } from './calculator';
import { sanitizePlainText } from './validation';

const PAGE_W = 1240; // A4 width @ 150 DPI equivalent for razor-sharp PDF text
const PAGE_H = 1754; // A4 height (210:297 ratio)
const MARGIN_X = 76;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM_LIMIT = PAGE_H - 96;

interface CanvasPageContext {
  pages: HTMLCanvasElement[];
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  y: number;
}

function createCanvasPage(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Clean crisp light executive PDF report background (prints cleanly without wasting ink!)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Subtle top brand accent bar
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, PAGE_W, 14);
  ctx.fillStyle = '#14B8A6';
  ctx.fillRect(0, 14, PAGE_W, 4);

  return { canvas, ctx };
}

function ensureSpace(state: CanvasPageContext, neededHeight: number): void {
  if (state.y + neededHeight > BOTTOM_LIMIT) {
    const next = createCanvasPage();
    state.pages.push(next.canvas);
    state.canvas = next.canvas;
    state.ctx = next.ctx;
    state.y = 64;
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawTextBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const lines = wrapText(ctx, text, maxWidth);
  let cursorY = y;
  for (const line of lines) {
    ctx.fillText(line, x, cursorY);
    cursorY += lineHeight;
  }
  return cursorY;
}

export async function generateEstimatePdf(
  input: CalculatorInput,
  result: EstimateResult,
  risks: RiskItem[],
  quoteForm: QuoteForm,
  settings: ContractorSettings,
  lang: Language
): Promise<void> {
  // Ensure loaded web fonts are ready before drawing to canvas
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback to system fonts seamlessly
    }
  }

  const t = TRANSLATIONS[lang];
  const isRu = lang === 'ru';
  const fontBody = '"IBM Plex Sans", "Manrope", Arial, sans-serif';
  const fontDisplay = '"Manrope", "IBM Plex Sans", Arial, sans-serif';
  const fontMono = '"JetBrains Mono", "Courier New", monospace';

  const first = createCanvasPage();
  const state: CanvasPageContext = {
    pages: [first.canvas],
    canvas: first.canvas,
    ctx: first.ctx,
    y: 66,
  };

  const drawHeader = () => {
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 28px ${fontDisplay}`;
    ctx.fillText(t.brandName, MARGIN_X, state.y);

    const dateStr = new Intl.DateTimeFormat(isRu ? 'ru-RU' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }).format(new Date());
    ctx.fillStyle = '#64748B';
    ctx.font = `500 18px ${fontMono}`;
    const dateW = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, PAGE_W - MARGIN_X - dateW, state.y);

    state.y += 28;
    ctx.fillStyle = '#0D9488';
    ctx.font = `600 17px ${fontBody}`;
    ctx.fillText(t.brandSubtitle, MARGIN_X, state.y);

    state.y += 38;
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 32px ${fontDisplay}`;
    state.y = drawTextBlock(ctx, t.appTitle, MARGIN_X, state.y, CONTENT_W, 40);

    state.y += 10;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, state.y);
    ctx.lineTo(PAGE_W - MARGIN_X, state.y);
    ctx.stroke();
    state.y += 30;
  };

  drawHeader();

  // Client & Contact Strip
  {
    const { ctx } = state;
    const clientName = sanitizePlainText(quoteForm.name.trim(), 80) || (isRu ? 'Не указано' : 'Not specified');
    const clientCity = sanitizePlainText(quoteForm.city.trim(), 80) || t.quote.defaultCity;

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.fillRect(MARGIN_X, state.y, CONTENT_W, 92);
    ctx.strokeRect(MARGIN_X, state.y, CONTENT_W, 92);

    ctx.fillStyle = '#475569';
    ctx.font = `600 15px ${fontBody}`;
    ctx.fillText(isRu ? 'КЛИЕНТ / ГОРОД' : 'CLIENT / CITY', MARGIN_X + 20, state.y + 30);
    ctx.fillText(isRu ? 'КОНТАКТ ПОДРЯДЧИКА' : 'CONTRACTOR CONTACT', MARGIN_X + 560, state.y + 30);

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 20px ${fontBody}`;
    ctx.fillText(`${clientName} · ${clientCity}`, MARGIN_X + 20, state.y + 62);
    ctx.font = `600 19px ${fontMono}`;
    ctx.fillText(`WA: ${settings.contacts.whatsappPhone}`, MARGIN_X + 560, state.y + 62);

    state.y += 118;
  }

  // Hero Estimate Summary Box
  {
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(MARGIN_X, state.y, CONTENT_W, 174);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 16px ${fontBody}`;
    ctx.fillText(
      `${t.estimate.rangeLabel.toUpperCase()} (${result.currency})`,
      MARGIN_X + 28,
      state.y + 36
    );

    const rangeText = `${formatMoney(result.minTotal, result.currency, lang)}  —  ${formatMoney(
      result.maxTotal,
      result.currency,
      lang
    )}`;
    ctx.fillStyle = '#2DD4BF';
    ctx.font = `700 34px ${fontMono}`;
    ctx.fillText(rangeText, MARGIN_X + 28, state.y + 82);

    const metaLine = isRu
      ? `Срок: ${result.daysMin}–${result.daysMax} раб. дн.  ·  Средняя: ${formatMoney(
          result.pricePerSqmAvg,
          result.currency,
          lang
        )}/м²  ·  Привед. площадь: ${result.volumes.effectiveArea} м²`
      : `Timeline: ${result.daysMin}–${result.daysMax} work days  ·  Avg: ${formatMoney(
          result.pricePerSqmAvg,
          result.currency,
          lang
        )}/m²  ·  Adj. area: ${result.volumes.effectiveArea} m²`;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 17px ${fontBody}`;
    ctx.fillText(metaLine, MARGIN_X + 28, state.y + 120);

    const currencyLine = isRu ? `Валюта расчёта: ${result.currency}` : `Currency: ${result.currency}`;
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 15px ${fontMono}`;
    ctx.fillText(currencyLine, MARGIN_X + 28, state.y + 150);

    state.y += 202;
  }

  // Parameters & Volumes Section
  {
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 22px ${fontDisplay}`;
    ctx.fillText(
      isRu ? '1. Параметры объекта и объёмы работ' : '1. Project Parameters & Work Volumes',
      MARGIN_X,
      state.y
    );
    state.y += 22;

    const rows: Array<[string, string]> = [
      [t.form.objectTypeLabel, t.objectTypes[input.objectType].title],
      [t.form.formatLabel, t.formats[input.format].title],
      [
        t.form.areaLabel,
        `${input.area} ${t.form.areaUnit} (${t.estimate.effectiveAreaLabel}: ${result.volumes.effectiveArea} ${t.form.areaUnit})`,
      ],
      [
        t.form.heightLabel,
        `${input.ceilingHeight.toFixed(1)} ${t.form.heightUnit} (×${result.volumes.heightFactor.toFixed(2)})`,
      ],
      [
        t.form.bathroomsLabel,
        `${input.bathrooms >= 3 ? '3+' : input.bathrooms}`,
      ],
      [
        t.form.extrasLabel,
        [
          input.demolition ? (isRu ? 'Демонтаж' : 'Demolition') : null,
          input.wasteRemoval ? (isRu ? 'Вывоз мусора' : 'Waste removal') : null,
          input.materialDelivery ? (isRu ? 'Закуп и доставка' : 'Material delivery') : null,
        ]
          .filter(Boolean)
          .join(', ') || (isRu ? 'Базовая комплектация' : 'Standard scope'),
      ],
      [
        t.estimate.volumesTitle,
        `${t.estimate.floorLabel}: ${result.volumes.floorArea} м² · ${t.estimate.wallsLabel}: ~${result.volumes.wallArea} м² · ${t.estimate.wetZoneLabel}: ~${result.volumes.wetZoneArea} м²`,
      ],
    ];

    for (let i = 0; i < rows.length; i++) {
      const [label, val] = rows[i];
      ctx.font = `500 17px ${fontBody}`;
      const valLines = wrapText(ctx, val, CONTENT_W - 350);
      const rowH = Math.max(40, valLines.length * 24 + 16);
      ensureSpace(state, rowH);

      const c = state.ctx;
      c.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      c.fillRect(MARGIN_X, state.y, CONTENT_W, rowH);
      c.strokeStyle = '#E2E8F0';
      c.lineWidth = 1;
      c.strokeRect(MARGIN_X, state.y, CONTENT_W, rowH);

      c.fillStyle = '#475569';
      c.font = `600 17px ${fontBody}`;
      c.fillText(label, MARGIN_X + 16, state.y + 27);

      c.fillStyle = '#0F172A';
      c.font = `500 17px ${fontBody}`;
      drawTextBlock(c, val, MARGIN_X + 340, state.y + 27, CONTENT_W - 356, 24);

      state.y += rowH;
    }

    state.y += 32;
  }

  // Cost Breakdown + Visual Bar
  {
    ensureSpace(state, 220);
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 22px ${fontDisplay}`;
    ctx.fillText(
      isRu ? '2. Структура затрат и распределение' : '2. Cost Breakdown & Allocation',
      MARGIN_X,
      state.y
    );
    state.y += 22;

    // Stacked Horizontal Bar
    const barH = 24;
    const wLabor = Math.round((CONTENT_W * result.shares.laborPct) / 100);
    const wMat = Math.round((CONTENT_W * result.shares.materialsPct) / 100);
    const wOpt = Math.max(0, CONTENT_W - wLabor - wMat);

    ctx.fillStyle = '#14B8A6';
    ctx.fillRect(MARGIN_X, state.y, wLabor, barH);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(MARGIN_X + wLabor, state.y, wMat, barH);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(MARGIN_X + wLabor + wMat, state.y, wOpt, barH);

    state.y += barH + 18;

    const costItems: Array<{ label: string; amount: number; pct: number; color: string }> = [
      { label: t.estimate.laborLabel, amount: result.laborCost, pct: result.shares.laborPct, color: '#14B8A6' },
      { label: t.estimate.materialsLabel, amount: result.materialsCost, pct: result.shares.materialsPct, color: '#10B981' },
      { label: t.estimate.optionsLabel, amount: result.optionsAndLogisticsCost, pct: result.shares.optionsPct, color: '#F59E0B' },
    ];

    for (const item of costItems) {
      ensureSpace(state, 46);
      const c = state.ctx;
      c.fillStyle = '#F8FAFC';
      c.fillRect(MARGIN_X, state.y, CONTENT_W, 44);
      c.strokeStyle = '#E2E8F0';
      c.strokeRect(MARGIN_X, state.y, CONTENT_W, 44);

      c.fillStyle = item.color;
      c.fillRect(MARGIN_X + 14, state.y + 14, 16, 16);

      c.fillStyle = '#0F172A';
      c.font = `600 18px ${fontBody}`;
      c.fillText(item.label, MARGIN_X + 44, state.y + 29);

      const amountStr = `${formatMoney(item.amount, result.currency, lang)}  (${item.pct}%)`;
      c.font = `700 18px ${fontMono}`;
      const amtW = c.measureText(amountStr).width;
      c.fillText(amountStr, PAGE_W - MARGIN_X - 18 - amtW, state.y + 29);

      state.y += 44;
    }

    state.y += 34;
  }

  // Risks Section
  {
    ensureSpace(state, 120);
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 22px ${fontDisplay}`;
    ctx.fillText(
      isRu ? '3. Инженерные риски и скрытые расходы' : '3. Engineering Risks & Hidden Costs',
      MARGIN_X,
      state.y
    );
    state.y += 22;

    for (const risk of risks) {
      ctx.font = `500 16px ${fontBody}`;
      const descLines = wrapText(ctx, risk.description, CONTENT_W - 40);
      const mitText = `${t.risks.mitigationLabel}: ${risk.mitigation}`;
      const mitLines = wrapText(ctx, mitText, CONTENT_W - 40);
      const cardH = 56 + descLines.length * 22 + mitLines.length * 22 + 26;

      ensureSpace(state, cardH + 14);
      const c = state.ctx;

      c.fillStyle = '#FFFFFF';
      c.fillRect(MARGIN_X, state.y, CONTENT_W, cardH);
      c.strokeStyle = '#CBD5E1';
      c.lineWidth = 1.2;
      c.strokeRect(MARGIN_X, state.y, CONTENT_W, cardH);

      const sevColor =
        risk.severity === 'high' ? '#DC2626' : risk.severity === 'medium' ? '#D97706' : '#0D9488';
      c.fillStyle = sevColor;
      c.font = `700 15px ${fontBody}`;
      c.fillText(t.risks.severities[risk.severity].toUpperCase(), MARGIN_X + 20, state.y + 26);

      const impactSummary = `${risk.budgetImpact} · ${risk.scheduleImpact}`;
      c.fillStyle = '#475569';
      c.font = `600 15px ${fontBody}`;
      const impW = c.measureText(impactSummary).width;
      c.fillText(impactSummary, PAGE_W - MARGIN_X - 20 - impW, state.y + 26);

      c.fillStyle = '#0F172A';
      c.font = `700 19px ${fontDisplay}`;
      c.fillText(risk.title, MARGIN_X + 20, state.y + 54);

      c.fillStyle = '#334155';
      c.font = `400 16px ${fontBody}`;
      let nextY = drawTextBlock(c, risk.description, MARGIN_X + 20, state.y + 80, CONTENT_W - 40, 22);

      c.fillStyle = '#0F766E';
      c.font = `500 16px ${fontBody}`;
      drawTextBlock(c, mitText, MARGIN_X + 20, nextY + 6, CONTENT_W - 40, 22);

      state.y += cardH + 14;
    }
  }

  // Client Comment if provided
  const cleanComment = sanitizePlainText(quoteForm.comment.trim(), 400);
  if (cleanComment) {
    state.ctx.font = `400 16px ${fontBody}`;
    const cLines = wrapText(state.ctx, cleanComment, CONTENT_W - 36);
    const boxH = 44 + cLines.length * 22 + 16;
    ensureSpace(state, boxH + 20);
    const c = state.ctx;
    c.fillStyle = '#F8FAFC';
    c.fillRect(MARGIN_X, state.y, CONTENT_W, boxH);
    c.strokeStyle = '#CBD5E1';
    c.strokeRect(MARGIN_X, state.y, CONTENT_W, boxH);

    c.fillStyle = '#0F172A';
    c.font = `700 17px ${fontBody}`;
    c.fillText(t.quote.commentLabel, MARGIN_X + 18, state.y + 28);
    c.fillStyle = '#334155';
    c.font = `400 16px ${fontBody}`;
    drawTextBlock(c, cleanComment, MARGIN_X + 18, state.y + 54, CONTENT_W - 36, 22);
    state.y += boxH + 20;
  }

  // Disclaimer at bottom of last page
  {
    state.ctx.font = `400 15px ${fontBody}`;
    const dLines = wrapText(state.ctx, t.disclaimer, CONTENT_W);
    const needH = dLines.length * 22 + 40;
    ensureSpace(state, needH);
    const c = state.ctx;
    c.strokeStyle = '#CBD5E1';
    c.beginPath();
    c.moveTo(MARGIN_X, state.y + 8);
    c.lineTo(PAGE_W - MARGIN_X, state.y + 8);
    c.stroke();

    c.fillStyle = '#64748B';
    c.font = `400 15px ${fontBody}`;
    drawTextBlock(c, t.disclaimer, MARGIN_X, state.y + 34, CONTENT_W, 21);
  }

  // Draw clean page footers on all generated pages
  const totalPages = state.pages.length;
  state.pages.forEach((pg, idx) => {
    const c = pg.getContext('2d');
    if (!c) return;
    c.fillStyle = '#64748B';
    c.font = `500 14px ${fontBody}`;
    c.fillText(t.footerCopyright, MARGIN_X, PAGE_H - 36);
    const pageLabel = `${idx + 1} / ${totalPages}`;
    const w = c.measureText(pageLabel).width;
    c.fillText(pageLabel, PAGE_W - MARGIN_X - w, PAGE_H - 36);
  });

  // Compile high-DPI canvas pages into A4 PDF
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  state.pages.forEach((canvasPage, index) => {
    if (index > 0) doc.addPage();
    const imgData = canvasPage.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const safeFileCity = (sanitizePlainText(quoteForm.city.trim(), 30) || 'Aktau')
    .replace(/[^a-zA-Zа-яА-ЯёЁ0-9_-]/g, '_');
  const filename = `IBS_Estimate_${input.area}m2_${safeFileCity}.pdf`;
  doc.save(filename);
}

export async function generateDetailedEstimatePdf(
  result: DetailedEstimateResult,
  quoteForm: QuoteForm,
  settings: ContractorSettings,
  lang: Language
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback seamlessly
    }
  }

  const t = TRANSLATIONS[lang];
  const isRu = lang === 'ru';
  const cur = result.currency;
  const fontBody = '"IBM Plex Sans", "Manrope", Arial, sans-serif';
  const fontDisplay = '"Manrope", "IBM Plex Sans", Arial, sans-serif';
  const fontMono = '"JetBrains Mono", "Courier New", monospace';

  const first = createCanvasPage();
  const state: CanvasPageContext = {
    pages: [first.canvas],
    canvas: first.canvas,
    ctx: first.ctx,
    y: 66,
  };

  // Header
  {
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 28px ${fontDisplay}`;
    ctx.fillText(t.brandName, MARGIN_X, state.y);

    const dateStr = new Intl.DateTimeFormat(isRu ? 'ru-RU' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }).format(new Date());
    ctx.fillStyle = '#64748B';
    ctx.font = `500 18px ${fontMono}`;
    const dateW = ctx.measureText(dateStr).width;
    ctx.fillText(dateStr, PAGE_W - MARGIN_X - dateW, state.y);

    state.y += 28;
    ctx.fillStyle = '#0D9488';
    ctx.font = `600 17px ${fontBody}`;
    ctx.fillText(t.brandSubtitle, MARGIN_X, state.y);

    state.y += 38;
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 30px ${fontDisplay}`;
    state.y = drawTextBlock(ctx, t.detailed.estimateView.title, MARGIN_X, state.y, CONTENT_W, 38);

    state.y += 10;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, state.y);
    ctx.lineTo(PAGE_W - MARGIN_X, state.y);
    ctx.stroke();
    state.y += 28;
  }

  // Client & Contractor Strip
  {
    const { ctx } = state;
    const clientName =
      sanitizePlainText(quoteForm.name.trim(), 80) || (isRu ? 'Не указано' : 'Not specified');
    const clientCity = sanitizePlainText(quoteForm.city.trim(), 80) || t.quote.defaultCity;

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.fillRect(MARGIN_X, state.y, CONTENT_W, 88);
    ctx.strokeRect(MARGIN_X, state.y, CONTENT_W, 88);

    ctx.fillStyle = '#475569';
    ctx.font = `600 15px ${fontBody}`;
    ctx.fillText(isRu ? 'КЛИЕНТ / ГОРОД' : 'CLIENT / CITY', MARGIN_X + 20, state.y + 28);
    ctx.fillText(isRu ? 'КОНТАКТ ПОДРЯДЧИКА' : 'CONTRACTOR CONTACT', MARGIN_X + 560, state.y + 28);

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 20px ${fontBody}`;
    ctx.fillText(`${clientName} · ${clientCity}`, MARGIN_X + 20, state.y + 60);
    ctx.font = `600 19px ${fontMono}`;
    ctx.fillText(`WA: ${settings.contacts.whatsappPhone}`, MARGIN_X + 560, state.y + 60);

    state.y += 112;
  }

  // Grand Total Hero Box
  {
    const { ctx } = state;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(MARGIN_X, state.y, CONTENT_W, 162);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 16px ${fontBody}`;
    ctx.fillText(
      `${t.detailed.estimateView.grandTotalTitle.toUpperCase()} (${cur})`,
      MARGIN_X + 28,
      state.y + 36
    );

    ctx.fillStyle = '#2DD4BF';
    ctx.font = `700 36px ${fontMono}`;
    ctx.fillText(formatMoney(result.grandTotal, cur, lang), MARGIN_X + 28, state.y + 84);

    const areasLine = isRu
      ? `Суммарные площади — Пол: ${result.totalFloorArea} м² · Стены: ${result.totalWallArea} м² · Потолок: ${result.totalCeilingArea} м²`
      : `Total Areas — Floor: ${result.totalFloorArea} m² · Walls: ${result.totalWallArea} m² · Ceiling: ${result.totalCeilingArea} m²`;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 16px ${fontBody}`;
    ctx.fillText(areasLine, MARGIN_X + 28, state.y + 118);

    const currencyLine = isRu ? `Валюта расчёта: ${cur}` : `Currency: ${cur}`;
    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 15px ${fontMono}`;
    ctx.fillText(currencyLine, MARGIN_X + 28, state.y + 144);

    state.y += 188;
  }

  // Sections Summary Table
  {
    ensureSpace(state, 180);
    state.ctx.fillStyle = '#0F172A';
    state.ctx.font = `700 22px ${fontDisplay}`;
    state.ctx.fillText(t.detailed.estimateView.sectionShareTitle, MARGIN_X, state.y);
    state.y += 20;

    for (let i = 0; i < result.sections.length; i++) {
      const sec = result.sections[i];
      ensureSpace(state, 42);
      const c = state.ctx;
      c.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      c.fillRect(MARGIN_X, state.y, CONTENT_W, 40);
      c.strokeStyle = '#E2E8F0';
      c.strokeRect(MARGIN_X, state.y, CONTENT_W, 40);

      c.fillStyle = '#0F172A';
      c.font = `600 17px ${fontBody}`;
      c.fillText(t.detailed.sections[sec.key], MARGIN_X + 16, state.y + 26);

      const amtText = `${formatMoney(sec.subtotal, cur, lang)} (${sec.sharePct}%)`;
      c.font = `700 17px ${fontMono}`;
      const amtW = c.measureText(amtText).width;
      c.fillText(amtText, PAGE_W - MARGIN_X - 16 - amtW, state.y + 26);
      state.y += 40;
    }
    state.y += 28;
  }

  // Entry Door + Engineering Sections helper
  const drawLineGroup = (title: string, subtotal: number, lines: DetailedLineComputed[]) => {
    if (lines.length === 0) return;
    ensureSpace(state, 90);
    const cHead = state.ctx;
    cHead.fillStyle = '#0F172A';
    cHead.font = `700 20px ${fontDisplay}`;
    cHead.fillText(title, MARGIN_X, state.y);
    const subStr = formatMoney(subtotal, cur, lang);
    cHead.fillStyle = '#0D9488';
    cHead.font = `700 20px ${fontMono}`;
    const subW = cHead.measureText(subStr).width;
    cHead.fillText(subStr, PAGE_W - MARGIN_X - subW, state.y);
    state.y += 16;

    for (let i = 0; i < lines.length; i++) {
      const item = lines[i];
      const unitStr = t.detailed.units[item.unit];
      const leftText = `${item.name} (${item.quantity} ${unitStr} × ${formatMoney(item.unitPrice, cur, lang)})`;
      state.ctx.font = `500 16px ${fontBody}`;
      const wrapped = wrapText(state.ctx, leftText, CONTENT_W - 220);
      const rowH = Math.max(38, wrapped.length * 22 + 14);
      ensureSpace(state, rowH);

      const c = state.ctx;
      c.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
      c.fillRect(MARGIN_X, state.y, CONTENT_W, rowH);
      c.strokeStyle = '#E2E8F0';
      c.strokeRect(MARGIN_X, state.y, CONTENT_W, rowH);

      c.fillStyle = '#1E293B';
      c.font = `500 16px ${fontBody}`;
      drawTextBlock(c, leftText, MARGIN_X + 14, state.y + 24, CONTENT_W - 220, 22);

      const valStr = formatMoney(item.total, cur, lang);
      c.fillStyle = '#0F172A';
      c.font = `700 16px ${fontMono}`;
      const w = c.measureText(valStr).width;
      c.fillText(valStr, PAGE_W - MARGIN_X - 14 - w, state.y + 24);
      state.y += rowH;
    }
    state.y += 24;
  };

  drawLineGroup(t.detailed.sections.door, result.doorSubtotal, result.doorLines);

  // Rooms Breakdown
  if (result.rooms.length > 0) {
    ensureSpace(state, 90);
    state.ctx.fillStyle = '#0F172A';
    state.ctx.font = `700 22px ${fontDisplay}`;
    state.ctx.fillText(t.detailed.sections.rooms, MARGIN_X, state.y);
    const rSub = formatMoney(result.roomsSubtotal, cur, lang);
    state.ctx.fillStyle = '#0D9488';
    state.ctx.font = `700 20px ${fontMono}`;
    const rSubW = state.ctx.measureText(rSub).width;
    state.ctx.fillText(rSub, PAGE_W - MARGIN_X - rSubW, state.y);
    state.y += 18;

    for (const rm of result.rooms) {
      const surfaces = [rm.floor, rm.wall, rm.ceiling];
      const roomH = 42 + surfaces.length * 34 + 12;
      ensureSpace(state, roomH);

      const c = state.ctx;
      c.fillStyle = '#F8FAFC';
      c.fillRect(MARGIN_X, state.y, CONTENT_W, 40);
      c.strokeStyle = '#CBD5E1';
      c.strokeRect(MARGIN_X, state.y, CONTENT_W, 40);

      c.fillStyle = '#0F172A';
      c.font = `700 17px ${fontDisplay}`;
      c.fillText(`${rm.title} (H ${rm.ceilingHeight.toFixed(1)} м)`, MARGIN_X + 14, state.y + 26);

      const rmTotalStr = formatMoney(rm.subtotal, cur, lang);
      c.fillStyle = '#0D9488';
      c.font = `700 17px ${fontMono}`;
      const rmW = c.measureText(rmTotalStr).width;
      c.fillText(rmTotalStr, PAGE_W - MARGIN_X - 14 - rmW, state.y + 26);
      state.y += 40;

      for (const surf of surfaces) {
        c.fillStyle = '#FFFFFF';
        c.fillRect(MARGIN_X, state.y, CONTENT_W, 34);
        c.strokeStyle = '#E2E8F0';
        c.strokeRect(MARGIN_X, state.y, CONTENT_W, 34);

        const desc = `${surf.name} — ${surf.quantity} ${t.detailed.units[surf.unit]} × ${formatMoney(surf.unitPrice, cur, lang)}`;
        c.fillStyle = '#334155';
        c.font = `500 15px ${fontBody}`;
        c.fillText(desc, MARGIN_X + 20, state.y + 22);

        const sTot = formatMoney(surf.total, cur, lang);
        c.fillStyle = '#0F172A';
        c.font = `600 15px ${fontMono}`;
        const sW = c.measureText(sTot).width;
        c.fillText(sTot, PAGE_W - MARGIN_X - 14 - sW, state.y + 22);
        state.y += 34;
      }
      state.y += 14;
    }
    state.y += 16;
  }

  drawLineGroup(
    t.detailed.sections.electrical_points,
    result.electricalPointsSubtotal,
    result.electricalPoints.filter((i) => i.quantity > 0)
  );
  drawLineGroup(
    t.detailed.sections.electrical_linear,
    result.electricalLinearSubtotal,
    result.electricalLinear.filter((i) => i.quantity > 0)
  );
  drawLineGroup(
    t.detailed.sections.plumbing,
    result.plumbingSubtotal,
    result.plumbing.filter((i) => i.quantity > 0)
  );
  drawLineGroup(
    t.detailed.sections.heating,
    result.heatingSubtotal,
    result.heating.filter((i) => i.quantity > 0)
  );

  // Client Comment
  const cleanComment = sanitizePlainText(quoteForm.comment.trim(), 400);
  if (cleanComment) {
    state.ctx.font = `400 16px ${fontBody}`;
    const cLines = wrapText(state.ctx, cleanComment, CONTENT_W - 36);
    const boxH = 44 + cLines.length * 22 + 16;
    ensureSpace(state, boxH + 20);
    const c = state.ctx;
    c.fillStyle = '#F8FAFC';
    c.fillRect(MARGIN_X, state.y, CONTENT_W, boxH);
    c.strokeStyle = '#CBD5E1';
    c.strokeRect(MARGIN_X, state.y, CONTENT_W, boxH);

    c.fillStyle = '#0F172A';
    c.font = `700 17px ${fontBody}`;
    c.fillText(t.quote.commentLabel, MARGIN_X + 18, state.y + 28);
    c.fillStyle = '#334155';
    c.font = `400 16px ${fontBody}`;
    drawTextBlock(c, cleanComment, MARGIN_X + 18, state.y + 54, CONTENT_W - 36, 22);
    state.y += boxH + 20;
  }

  // Disclaimer
  {
    state.ctx.font = `400 15px ${fontBody}`;
    const dLines = wrapText(state.ctx, t.disclaimer, CONTENT_W);
    const needH = dLines.length * 22 + 40;
    ensureSpace(state, needH);
    const c = state.ctx;
    c.strokeStyle = '#CBD5E1';
    c.beginPath();
    c.moveTo(MARGIN_X, state.y + 8);
    c.lineTo(PAGE_W - MARGIN_X, state.y + 8);
    c.stroke();

    c.fillStyle = '#64748B';
    c.font = `400 15px ${fontBody}`;
    drawTextBlock(c, t.disclaimer, MARGIN_X, state.y + 34, CONTENT_W, 21);
  }

  const totalPages = state.pages.length;
  state.pages.forEach((pg, idx) => {
    const c = pg.getContext('2d');
    if (!c) return;
    c.fillStyle = '#64748B';
    c.font = `500 14px ${fontBody}`;
    c.fillText(t.footerCopyright, MARGIN_X, PAGE_H - 36);
    const pageLabel = `${idx + 1} / ${totalPages}`;
    const w = c.measureText(pageLabel).width;
    c.fillText(pageLabel, PAGE_W - MARGIN_X - w, PAGE_H - 36);
  });

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  state.pages.forEach((canvasPage, index) => {
    if (index > 0) doc.addPage();
    const imgData = canvasPage.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const safeFileCity = (sanitizePlainText(quoteForm.city.trim(), 30) || 'Aktau').replace(
    /[^a-zA-Zа-яА-ЯёЁ0-9_-]/g,
    '_'
  );
  doc.save(`IBS_Detailed_Estimate_${safeFileCity}.pdf`);
}
