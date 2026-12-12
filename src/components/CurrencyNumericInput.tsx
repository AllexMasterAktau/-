import { useEffect, useState } from 'react';
import type { ContractorSettings, CurrencyCode } from '../types/calculator';
import { currencyToKzt, kztToCurrency } from '../utils/calculator';
import { clampNumber } from '../utils/validation';

interface CurrencyNumericInputProps {
  kztValue: number;
  minKzt: number;
  maxKzt: number;
  currency: CurrencyCode;
  settings: ContractorSettings;
  onCommitKzt: (nextKzt: number) => void;
  ariaLabel?: string;
}

function formatEditableNumber(value: number, currency: CurrencyCode): string {
  if (!Number.isFinite(value)) return '0';
  if (currency === 'KZT') {
    return String(Math.round(value));
  }
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Decimal-friendly numeric input that displays and accepts values in the currently active
 * currency (supporting both '.' and ',' separators) while committing validated KZT values.
 */
export function CurrencyNumericInput({
  kztValue,
  minKzt,
  maxKzt,
  currency,
  settings,
  onCommitKzt,
  ariaLabel,
}: CurrencyNumericInputProps) {
  const convertedValue = kztToCurrency(kztValue, currency, settings);
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatEditableNumber(convertedValue, currency));

  // Keep display synchronized when currency, rate, or preset changes while unfocused
  useEffect(() => {
    if (!isFocused) {
      setDraft(formatEditableNumber(convertedValue, currency));
    }
  }, [convertedValue, currency, isFocused]);

  const handleChange = (raw: string) => {
    // Allow digits, at most one dot or comma
    const cleaned = raw.replace(/[^\d.,]/g, '');
    setDraft(cleaned);

    const normalized = cleaned.replace(',', '.').trim();
    if (normalized === '' || normalized === '.' || normalized.endsWith('.')) {
      if (normalized === '' && minKzt === 0) {
        onCommitKzt(0);
      }
      return;
    }

    const parsed = Number(normalized);
    if (!Number.isFinite(parsed) || parsed < 0) return;

    const nextKzt = clampNumber(
      Math.round(currencyToKzt(parsed, currency, settings)),
      minKzt,
      maxKzt,
      kztValue
    );
    onCommitKzt(nextKzt);
  };

  const handleBlur = () => {
    setIsFocused(false);
    const normalized = draft.replace(',', '.').trim();
    const parsed = normalized === '' ? (minKzt === 0 ? 0 : NaN) : Number(normalized);

    if (Number.isFinite(parsed) && parsed >= 0) {
      const clampedKzt = clampNumber(
        Math.round(currencyToKzt(parsed, currency, settings)),
        minKzt,
        maxKzt,
        kztValue
      );
      onCommitKzt(clampedKzt);
      setDraft(formatEditableNumber(kztToCurrency(clampedKzt, currency, settings), currency));
    } else {
      setDraft(formatEditableNumber(convertedValue, currency));
    }
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={isFocused ? draft : formatEditableNumber(convertedValue, currency)}
      onFocus={() => {
        setIsFocused(true);
        setDraft(formatEditableNumber(convertedValue, currency));
      }}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={handleBlur}
      className="w-full min-h-[44px] px-3 rounded-lg bg-[#0A101C] border border-slate-700 font-mono text-sm text-slate-100 focus:border-teal-400 focus:outline-none tabular-nums"
    />
  );
}
