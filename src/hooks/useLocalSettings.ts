import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_CALCULATOR_INPUT,
  DEFAULT_SETTINGS,
  INPUT_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from '../constants/defaults';
import type { CalculatorInput, ContractorSettings } from '../types/calculator';
import { sanitizeArea, sanitizeHeight, validateSettings } from '../utils/validation';

function loadInitialSettings(): ContractorSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    return validateSettings(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

function loadInitialInput(): CalculatorInput {
  try {
    const raw = window.localStorage.getItem(INPUT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CALCULATOR_INPUT };
    const parsed = JSON.parse(raw) as Partial<CalculatorInput>;
    const validObj = ['new_build', 'secondary', 'house', 'commercial'].includes(
      String(parsed.objectType)
    )
      ? (parsed.objectType as CalculatorInput['objectType'])
      : DEFAULT_CALCULATOR_INPUT.objectType;
    const validFmt = ['cosmetic', 'capital', 'designer'].includes(String(parsed.format))
      ? (parsed.format as CalculatorInput['format'])
      : DEFAULT_CALCULATOR_INPUT.format;

    return {
      objectType: validObj,
      area: sanitizeArea(Number(parsed.area ?? DEFAULT_CALCULATOR_INPUT.area)),
      ceilingHeight: sanitizeHeight(
        Number(parsed.ceilingHeight ?? DEFAULT_CALCULATOR_INPUT.ceilingHeight)
      ),
      format: validFmt,
      bathrooms: Math.min(3, Math.max(1, Math.round(Number(parsed.bathrooms) || 1))),
      demolition: Boolean(parsed.demolition),
      wasteRemoval: parsed.wasteRemoval ?? true,
      materialDelivery: parsed.materialDelivery ?? true,
    };
  } catch {
    return { ...DEFAULT_CALCULATOR_INPUT };
  }
}

export function useLocalCalculatorState() {
  const [settings, setSettingsState] = useState<ContractorSettings>(loadInitialSettings);
  const [input, setInput] = useState<CalculatorInput>(loadInitialInput);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(INPUT_STORAGE_KEY, JSON.stringify(input));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [input]);

  const updateSettings = useCallback((updater: (prev: ContractorSettings) => ContractorSettings) => {
    setSettingsState((prev) => validateSettings(updater(prev)));
  }, []);

  const resetSettings = useCallback(() => {
    const fresh = structuredClone(DEFAULT_SETTINGS);
    setSettingsState(fresh);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage errors
    }
  }, []);

  return {
    settings,
    updateSettings,
    resetSettings,
    input,
    setInput,
  };
}
