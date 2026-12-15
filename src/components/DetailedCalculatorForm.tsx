import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  DoorClosed,
  Droplets,
  Flame,
  LayoutGrid,
  Minus,
  Plus,
  Settings,
  Trash2,
  Zap,
} from 'lucide-react';
import { CURRENCY_SYMBOLS, createRoomInput } from '../constants/defaults';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  CatalogItemUsage,
  ContractorSettings,
  CurrencyCode,
  DetailedCalculatorInput,
  DetailedEstimateResult,
  Language,
  RoomInput,
  RoomSurfaceInput,
  ServiceCatalogItem,
  ServiceCategory,
} from '../types/calculator';
import { formatMoney } from '../utils/calculator';
import { getRoomDefaultTitle, getServiceDisplayName } from '../utils/detailedCalculator';
import { parseSafeNumber, sanitizePlainText } from '../utils/validation';
import { CurrencyNumericInput } from './CurrencyNumericInput';

interface DetailedCalculatorFormProps {
  input: DetailedCalculatorInput;
  onChange: (next: DetailedCalculatorInput) => void;
  settings: ContractorSettings;
  result: DetailedEstimateResult;
  currency: CurrencyCode;
  lang: Language;
  onJumpToEstimate: () => void;
  onOpenSettings: () => void;
}

interface SafeDecimalFieldProps {
  value: number;
  min: number;
  max: number;
  decimals?: number;
  onCommit: (next: number) => void;
  ariaLabel: string;
}

function SafeDecimalField({
  value,
  min,
  max,
  decimals = 1,
  onCommit,
  ariaLabel,
}: SafeDecimalFieldProps) {
  const [focused, setFocused] = useState(false);
  const factor = 10 ** decimals;
  const formatVal = (v: number) => String(Math.round(v * factor) / factor);
  const [draft, setDraft] = useState(() => formatVal(value));

  useEffect(() => {
    if (!focused) {
      setDraft(formatVal(value));
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={focused ? draft : formatVal(value)}
      onFocus={() => {
        setFocused(true);
        setDraft(value === 0 ? '' : formatVal(value));
      }}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^\d.,]/g, '');
        setDraft(cleaned);
        const norm = cleaned.replace(',', '.').trim();
        if (norm === '') {
          onCommit(0 >= min ? 0 : min);
          return;
        }
        if (norm === '.' || norm.endsWith('.')) return;
        const parsed = Number(norm);
        if (Number.isFinite(parsed)) {
          const clamped = Math.min(max, Math.max(min, parsed));
          onCommit(Math.round(clamped * factor) / factor);
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = draft.trim() === '' ? min : parseSafeNumber(draft, min, max, value);
        const rounded = Math.round(parsed * factor) / factor;
        onCommit(rounded);
        setDraft(formatVal(rounded));
      }}
      className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
    />
  );
}

export function DetailedCalculatorForm({
  input,
  onChange,
  settings,
  result,
  currency,
  lang,
  onJumpToEstimate,
  onOpenSettings,
}: DetailedCalculatorFormProps) {
  const t = TRANSLATIONS[lang];
  const sym = CURRENCY_SYMBOLS[currency];

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    door: true,
    rooms: true,
    electrical_points: true,
    electrical_linear: false,
    plumbing: false,
    heating: false,
  });

  const [expandedRooms, setExpandedRooms] = useState<Record<string, boolean>>({
    'room-1': true,
  });

  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleRoom = (roomId: string) =>
    setExpandedRooms((prev) => ({ ...prev, [roomId]: !prev[roomId] }));

  const catalogByCategory = (cat: ServiceCategory): ServiceCatalogItem[] =>
    settings.serviceCatalog.filter((item) => item.category === cat && item.visible);

  // --- Section A: Door helpers ---
  const doorCatalogItems = catalogByCategory('door');

  const getDoorLineForService = (svc: ServiceCatalogItem) =>
    input.doorItems.find((d) => d.serviceId === svc.id);

  const toggleDoorService = (svc: ServiceCatalogItem) => {
    const existing = getDoorLineForService(svc);
    if (existing) {
      onChange({
        ...input,
        doorItems: input.doorItems.map((d) =>
          d.serviceId === svc.id ? { ...d, enabled: !d.enabled } : d
        ),
      });
    } else {
      onChange({
        ...input,
        doorItems: [
          ...input.doorItems,
          {
            id: `door-${svc.id}`,
            enabled: true,
            serviceId: svc.id,
            customName: null,
            customPriceKzt: null,
          },
        ],
      });
    }
  };

  const updateDoorServiceLine = (
    serviceId: string,
    patch: { customName?: string | null; customPriceKzt?: number | null }
  ) => {
    onChange({
      ...input,
      doorItems: input.doorItems.map((d) =>
        d.serviceId === serviceId ? { ...d, ...patch } : d
      ),
    });
  };

  // --- Section B: Rooms helpers ---
  const floorCatalog = catalogByCategory('room_floor');
  const wallCatalog = catalogByCategory('room_wall');
  const ceilingCatalog = catalogByCategory('room_ceiling');

  const updateRoom = (roomId: string, updater: (room: RoomInput) => RoomInput) => {
    onChange({
      ...input,
      rooms: input.rooms.map((r) => (r.id === roomId ? updater(r) : r)),
    });
  };

  const handleAddRoom = () => {
    const newId = `room-${Date.now().toString(36)}`;
    const newRoom = createRoomInput(newId, 'room', null, true);
    onChange({
      ...input,
      rooms: [...input.rooms, newRoom],
    });
    setExpandedRooms((prev) => ({ ...prev, [newId]: true }));
  };

  const handleRemoveRoom = (roomId: string) => {
    onChange({
      ...input,
      rooms: input.rooms.filter((r) => r.id !== roomId),
    });
  };

  // --- Sections C - F: Catalog usage helpers ---
  const updateCatalogUsage = (serviceId: string, patch: Partial<CatalogItemUsage>) => {
    const current = input.itemUsageByServiceId[serviceId] ?? {
      quantity: 0,
      customName: null,
      customPriceKzt: null,
    };
    onChange({
      ...input,
      itemUsageByServiceId: {
        ...input.itemUsageByServiceId,
        [serviceId]: { ...current, ...patch },
      },
    });
  };

  // Helper to compute display room title cleanly
  let roomNumberCounter = 0;

  const renderSurfaceBlock = (
    room: RoomInput,
    surfaceKey: 'floor' | 'wall' | 'ceiling',
    label: string,
    catalog: ServiceCatalogItem[],
    computedTotal: number
  ) => {
    const surface: RoomSurfaceInput = room[surfaceKey];
    const activeService =
      catalog.find((s) => s.id === surface.serviceId) ??
      settings.serviceCatalog.find((s) => s.id === surface.serviceId) ??
      catalog[0];

    const effectivePriceKzt = surface.customPriceKzt ?? activeService?.priceKzt ?? 0;
    const effectiveName =
      surface.customName !== null
        ? surface.customName
        : activeService
          ? getServiceDisplayName(activeService, lang)
          : label;

    return (
      <div className="p-3 rounded-xl bg-[#0A101C] border border-slate-800/90 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-300">{label}</span>
          <span className="font-mono text-xs sm:text-sm font-bold text-slate-100 tabular-nums">
            {formatMoney(computedTotal, currency, lang)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t.detailed.rooms.serviceLabel}
            </label>
            <select
              value={activeService?.id ?? surface.serviceId}
              onChange={(e) => {
                updateRoom(room.id, (r) => ({
                  ...r,
                  [surfaceKey]: {
                    ...r[surfaceKey],
                    serviceId: e.target.value,
                    customName: null,
                    customPriceKzt: null,
                  },
                }));
              }}
              className="w-full min-h-[42px] px-2.5 rounded-lg bg-[#131D2E] border border-slate-700 text-xs sm:text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
            >
              {catalog.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {getServiceDisplayName(svc, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t.detailed.rooms.workNameLabel}
            </label>
            <input
              type="text"
              maxLength={120}
              value={effectiveName}
              placeholder={activeService ? getServiceDisplayName(activeService, lang) : label}
              onChange={(e) => {
                const clean = sanitizePlainText(e.target.value, 120);
                updateRoom(room.id, (r) => ({
                  ...r,
                  [surfaceKey]: {
                    ...r[surfaceKey],
                    customName: clean,
                  },
                }));
              }}
              onBlur={(e) => {
                if (e.target.value.trim() === '') {
                  updateRoom(room.id, (r) => ({
                    ...r,
                    [surfaceKey]: { ...r[surfaceKey], customName: null },
                  }));
                }
              }}
              className="w-full min-h-[42px] px-2.5 rounded-lg bg-[#131D2E] border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t.detailed.rooms.areaLabel}
            </label>
            <SafeDecimalField
              value={surface.area}
              min={0}
              max={5000}
              decimals={1}
              ariaLabel={`${label} ${t.detailed.rooms.areaLabel}`}
              onCommit={(val) =>
                updateRoom(room.id, (r) => ({
                  ...r,
                  [surfaceKey]: { ...r[surfaceKey], area: val },
                }))
              }
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              {t.detailed.rooms.rateLabel} ({sym}/{t.detailed.units.sqm})
            </label>
            <CurrencyNumericInput
              kztValue={effectivePriceKzt}
              minKzt={0}
              maxKzt={50000000}
              currency={currency}
              settings={settings}
              ariaLabel={`${label} ${t.detailed.rooms.rateLabel}`}
              onCommitKzt={(nextKzt) =>
                updateRoom(room.id, (r) => ({
                  ...r,
                  [surfaceKey]: { ...r[surfaceKey], customPriceKzt: nextKzt },
                }))
              }
            />
          </div>
        </div>
      </div>
    );
  };

  const renderEngineeringSection = (
    sectionKey: 'electrical_points' | 'electrical_linear' | 'plumbing' | 'heating',
    title: string,
    subtotal: number,
    icon: typeof Zap,
    computedLines: typeof result.electricalPoints
  ) => {
    const Icon = icon;
    const isOpen = Boolean(openSections[sectionKey]);
    const items = catalogByCategory(sectionKey);

    return (
      <div className="rounded-xl border border-slate-800 bg-[#131D2E] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection(sectionKey)}
          className="w-full min-h-[54px] px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#172338] transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="text-sm font-bold text-slate-100 leading-snug">{title}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs sm:text-sm font-bold text-teal-300 tabular-nums">
              {formatMoney(subtotal, currency, lang)}
            </span>
            {isOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </button>

        {isOpen && (
          <div className="p-3.5 pt-1 border-t border-slate-800/80 space-y-2.5">
            {items.length === 0 ? (
              <div className="p-3 rounded-lg bg-[#0A101C] border border-slate-800 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span>{t.detailed.engineering.emptySectionHint}</span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="text-teal-300 underline underline-offset-4 font-medium"
                >
                  {t.detailed.engineering.openCatalogLink}
                </button>
              </div>
            ) : (
              items.map((svc) => {
                const usage = input.itemUsageByServiceId[svc.id];
                const qty = usage?.quantity ?? 0;
                const priceKzt = usage?.customPriceKzt ?? svc.priceKzt;
                const defaultName = getServiceDisplayName(svc, lang);
                const displayName =
                  usage?.customName !== undefined && usage.customName !== null
                    ? usage.customName
                    : defaultName;
                const computed = computedLines.find((l) => l.id === svc.id);
                const unitLabel = t.detailed.units[svc.unit];
                const qtyTitle =
                  svc.unit === 'lm'
                    ? t.detailed.engineering.lengthLabel
                    : `${t.detailed.engineering.qtyLabel} (${unitLabel})`;
                const isStepperInt = svc.unit === 'pcs' || svc.unit === 'fixed';

                return (
                  <div
                    key={svc.id}
                    className="p-3 rounded-xl bg-[#0A101C] border border-slate-800/90 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <label className="block text-[11px] text-slate-400 mb-1">
                          {t.detailed.engineering.workNameLabel}
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={displayName}
                          placeholder={defaultName}
                          onChange={(e) => {
                            const clean = sanitizePlainText(e.target.value, 120);
                            updateCatalogUsage(svc.id, {
                              customName: clean,
                            });
                          }}
                          onBlur={(e) => {
                            if (e.target.value.trim() === '') {
                              updateCatalogUsage(svc.id, { customName: null });
                            }
                          }}
                          className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#131D2E] border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
                        />
                      </div>

                      <div className="text-right shrink-0 pt-5">
                        <div className="text-[10px] text-slate-400">
                          {t.detailed.engineering.lineTotalLabel}
                        </div>
                        <div className="font-mono text-sm font-bold text-slate-100 tabular-nums">
                          {formatMoney(computed?.total ?? 0, currency, lang)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">{qtyTitle}</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Decrease ${displayName}`}
                            onClick={() =>
                              updateCatalogUsage(svc.id, {
                                quantity: Math.max(0, Math.round((qty - (isStepperInt ? 1 : 1)) * 10) / 10),
                              })
                            }
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#131D2E] hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>

                          <div className="flex-1 min-w-0">
                            <SafeDecimalField
                              value={qty}
                              min={0}
                              max={100000}
                              decimals={isStepperInt ? 0 : 1}
                              ariaLabel={`${displayName} ${qtyTitle}`}
                              onCommit={(val) => updateCatalogUsage(svc.id, { quantity: val })}
                            />
                          </div>

                          <button
                            type="button"
                            aria-label={`Increase ${displayName}`}
                            onClick={() =>
                              updateCatalogUsage(svc.id, {
                                quantity: Math.min(100000, Math.round((qty + 1) * 10) / 10),
                              })
                            }
                            className="min-h-[44px] min-w-[44px] rounded-lg bg-[#131D2E] hover:bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-slate-400 mb-1">
                          {t.detailed.engineering.unitPriceLabel} ({sym}/{unitLabel})
                        </label>
                        <CurrencyNumericInput
                          kztValue={priceKzt}
                          minKzt={0}
                          maxKzt={50000000}
                          currency={currency}
                          settings={settings}
                          ariaLabel={`${displayName} ${t.detailed.engineering.unitPriceLabel}`}
                          onCommitKzt={(nextKzt) =>
                            updateCatalogUsage(svc.id, { customPriceKzt: nextKzt })
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="bg-[#0F1725] border border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800/80">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-slate-100">
            {t.detailed.sectionTitle}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">{t.detailed.sectionSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#131D2E] hover:bg-[#19263C] border border-slate-700 text-xs text-teal-300 font-medium inline-flex items-center gap-1.5 shrink-0"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{t.navMobile.settings}</span>
        </button>
      </div>

      {/* SECTION A: Entry Door */}
      <div className="rounded-xl border border-slate-800 bg-[#131D2E] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('door')}
          className="w-full min-h-[54px] px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#172338] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <DoorClosed className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="text-sm font-bold text-slate-100 leading-snug">
              {t.detailed.sections.door}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs sm:text-sm font-bold text-teal-300 tabular-nums">
              {formatMoney(result.doorSubtotal, currency, lang)}
            </span>
            {openSections.door ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </button>

        {openSections.door && (
          <div className="p-3.5 pt-2 border-t border-slate-800/80 space-y-2.5">
            <div className="text-xs text-slate-400">{t.detailed.door.selectPrompt}</div>

            {doorCatalogItems.length === 0 ? (
              <div className="p-3 rounded-lg bg-[#0A101C] border border-slate-800 text-xs text-slate-400">
                {t.detailed.engineering.emptySectionHint}
              </div>
            ) : (
              <div className="space-y-2.5">
                {doorCatalogItems.map((svc) => {
                  const line = getDoorLineForService(svc);
                  const isEnabled = Boolean(line?.enabled);
                  const shortTitle =
                    svc.subtype === 'repair'
                      ? t.detailed.door.repairLabel
                      : svc.subtype === 'replace'
                        ? t.detailed.door.replaceLabel
                        : getServiceDisplayName(svc, lang);
                  const defaultWorkName = getServiceDisplayName(svc, lang);
                  const workName =
                    line?.customName !== undefined && line.customName !== null
                      ? line.customName
                      : defaultWorkName;
                  const priceKzt = line?.customPriceKzt ?? svc.priceKzt;

                  return (
                    <div
                      key={svc.id}
                      className={`p-3 rounded-xl border transition-colors ${
                        isEnabled
                          ? 'bg-[#0A101C] border-teal-500/60'
                          : 'bg-[#0A101C]/60 border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isEnabled}
                        onClick={() => toggleDoorService(svc)}
                        className="w-full flex items-center justify-between gap-2 text-left min-h-[36px]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 text-xs font-bold ${
                              isEnabled
                                ? 'bg-teal-500 border-teal-400 text-[#080D16]'
                                : 'bg-[#131D2E] border-slate-600 text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                          <span className="text-sm font-semibold text-slate-100 truncate">
                            {shortTitle}
                          </span>
                        </div>
                        <span className="font-mono text-xs sm:text-sm font-semibold text-slate-200 tabular-nums shrink-0">
                          {isEnabled
                            ? formatMoney(
                                result.doorLines.find((d) => d.id === line?.id)?.total ?? 0,
                                currency,
                                lang
                              )
                            : '—'}
                        </span>
                      </button>

                      {isEnabled && line && (
                        <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="block text-[11px] text-slate-400 mb-1">
                              {t.detailed.door.workNameLabel}
                            </label>
                            <input
                              type="text"
                              maxLength={120}
                              value={workName}
                              placeholder={defaultWorkName}
                              onChange={(e) => {
                                const clean = sanitizePlainText(e.target.value, 120);
                                updateDoorServiceLine(svc.id, {
                                  customName: clean,
                                });
                              }}
                              onBlur={(e) => {
                                if (e.target.value.trim() === '') {
                                  updateDoorServiceLine(svc.id, { customName: null });
                                }
                              }}
                              className="w-full min-h-[42px] px-2.5 rounded-lg bg-[#131D2E] border border-slate-700 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              {t.detailed.door.priceLabel} ({sym})
                            </label>
                            <CurrencyNumericInput
                              kztValue={priceKzt}
                              minKzt={0}
                              maxKzt={50000000}
                              currency={currency}
                              settings={settings}
                              ariaLabel={`${shortTitle} ${t.detailed.door.priceLabel}`}
                              onCommitKzt={(nextKzt) =>
                                updateDoorServiceLine(svc.id, { customPriceKzt: nextKzt })
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION B: Rooms */}
      <div className="rounded-xl border border-slate-800 bg-[#131D2E] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleSection('rooms')}
          className="w-full min-h-[54px] px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#172338] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <LayoutGrid className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="text-sm font-bold text-slate-100 leading-snug">
              {t.detailed.sections.rooms} ({input.rooms.length})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono text-xs sm:text-sm font-bold text-teal-300 tabular-nums">
              {formatMoney(result.roomsSubtotal, currency, lang)}
            </span>
            {openSections.rooms ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </button>

        {openSections.rooms && (
          <div className="p-3.5 pt-2 border-t border-slate-800/80 space-y-3">
            {input.rooms.map((rm) => {
              const roomIdx = rm.kind === 'room' ? roomNumberCounter++ : 0;
              const fallbackTitle = getRoomDefaultTitle(rm.kind, roomIdx, lang);
              const title = rm.customTitle?.trim() ? rm.customTitle : fallbackTitle;
              const computedRoom = result.rooms.find((r) => r.id === rm.id);
              const isRoomOpen = Boolean(expandedRooms[rm.id]);

              return (
                <div
                  key={rm.id}
                  className="rounded-xl border border-slate-700/80 bg-[#0F1725] overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#111A2B]">
                    <button
                      type="button"
                      onClick={() => toggleRoom(rm.id)}
                      className="flex-1 min-h-[40px] flex items-center justify-between gap-2 text-left min-w-0"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-100 truncate">{title}</div>
                        <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                          {t.detailed.rooms.floorLabel}: {rm.floor.area} {t.detailed.units.sqm} ·{' '}
                          {t.detailed.rooms.wallLabel}: {rm.wall.area} {t.detailed.units.sqm} · H{' '}
                          {rm.ceilingHeight.toFixed(1)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs sm:text-sm font-bold text-emerald-300 tabular-nums">
                          {formatMoney(computedRoom?.subtotal ?? 0, currency, lang)}
                        </span>
                        {isRoomOpen ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {rm.isRemovable && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRoom(rm.id)}
                        aria-label={`${t.detailed.rooms.deleteRoomBtn}: ${title}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-[#0A101C] border border-rose-500/40 hover:bg-rose-500/15 text-rose-300 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {isRoomOpen && (
                    <div className="p-3 space-y-3 border-t border-slate-800/80">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] text-slate-400 mb-1">
                            {t.detailed.rooms.renamePlaceholder}
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={rm.customTitle ?? ''}
                            placeholder={fallbackTitle}
                            onChange={(e) => {
                              const clean = sanitizePlainText(e.target.value, 60);
                              updateRoom(rm.id, (r) => ({
                                ...r,
                                customTitle: clean.trim() === '' ? null : clean,
                              }));
                            }}
                            className="w-full min-h-[42px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            {t.detailed.rooms.ceilingHeightLabel}
                          </label>
                          <SafeDecimalField
                            value={rm.ceilingHeight}
                            min={1.8}
                            max={6.0}
                            decimals={1}
                            ariaLabel={`${title} ${t.detailed.rooms.ceilingHeightLabel}`}
                            onCommit={(val) =>
                              updateRoom(rm.id, (r) => ({
                                ...r,
                                ceilingHeight: Math.max(1.8, val),
                              }))
                            }
                          />
                        </div>
                      </div>

                      {renderSurfaceBlock(
                        rm,
                        'floor',
                        t.detailed.rooms.floorLabel,
                        floorCatalog,
                        computedRoom?.floor.total ?? 0
                      )}
                      {renderSurfaceBlock(
                        rm,
                        'wall',
                        t.detailed.rooms.wallLabel,
                        wallCatalog,
                        computedRoom?.wall.total ?? 0
                      )}
                      {renderSurfaceBlock(
                        rm,
                        'ceiling',
                        t.detailed.rooms.ceilingLabel,
                        ceilingCatalog,
                        computedRoom?.ceiling.total ?? 0
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleAddRoom}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0A101C] hover:bg-[#172338] border border-dashed border-teal-500/60 text-teal-300 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-teal-400"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t.detailed.rooms.addRoomBtn}</span>
            </button>
          </div>
        )}
      </div>

      {/* SECTION C: Electrical Points */}
      {renderEngineeringSection(
        'electrical_points',
        t.detailed.sections.electrical_points,
        result.electricalPointsSubtotal,
        Zap,
        result.electricalPoints
      )}

      {/* SECTION D: Electrical Linear */}
      {renderEngineeringSection(
        'electrical_linear',
        t.detailed.sections.electrical_linear,
        result.electricalLinearSubtotal,
        Zap,
        result.electricalLinear
      )}

      {/* SECTION E: Plumbing */}
      {renderEngineeringSection(
        'plumbing',
        t.detailed.sections.plumbing,
        result.plumbingSubtotal,
        Droplets,
        result.plumbing
      )}

      {/* SECTION F: Heating */}
      {renderEngineeringSection(
        'heating',
        t.detailed.sections.heating,
        result.heatingSubtotal,
        Flame,
        result.heating
      )}

      {/* Detailed Grand Total Footer & Quick Jump */}
      <div className="p-3.5 rounded-xl bg-[#0A101C] border border-teal-500/40 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-slate-400">{t.detailed.grandTotalLabel}</div>
          <div className="font-mono text-lg sm:text-xl font-bold text-teal-300 tabular-nums">
            {formatMoney(result.grandTotal, currency, lang)}
          </div>
        </div>

        <button
          type="button"
          onClick={onJumpToEstimate}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-[#080D16] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <span>{t.detailed.quickJumpBtn}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
