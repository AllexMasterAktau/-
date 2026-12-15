import { useCallback, useEffect, useState } from 'react';
import {
  CALC_MODE_STORAGE_KEY,
  CURRENCY_STORAGE_KEY,
  DEFAULT_CALCULATOR_INPUT,
  DEFAULT_DETAILED_INPUT,
  DEFAULT_SETTINGS,
  DETAILED_INPUT_STORAGE_KEY,
  EXCHANGE_RATE_CACHE_TTL_MS,
  INPUT_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
} from '../constants/defaults';
import type {
  CalculatorInput,
  CalculatorMode,
  ContractorSettings,
  CurrencyCode,
  DetailedCalculatorInput,
} from '../types/calculator';
import { fetchUsdExchangeRates, loadCachedUsdRates } from '../utils/exchangeRates';
import {
  sanitizeArea,
  sanitizeCalculatorMode,
  sanitizeCurrency,
  sanitizeHeight,
  validateDetailedInput,
  validateSettings,
} from '../utils/validation';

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
    return parseInputCandidate(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CALCULATOR_INPUT };
  }
}

function loadInitialDetailedInput(): DetailedCalculatorInput {
  try {
    const raw = window.localStorage.getItem(DETAILED_INPUT_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DETAILED_INPUT);
    return validateDetailedInput(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_DETAILED_INPUT);
  }
}

function loadInitialCalcMode(): CalculatorMode {
  try {
    return sanitizeCalculatorMode(window.localStorage.getItem(CALC_MODE_STORAGE_KEY));
  } catch {
    return 'express';
  }
}

function parseInputCandidate(candidate: unknown): CalculatorInput {
  if (!candidate || typeof candidate !== 'object') {
    return { ...DEFAULT_CALCULATOR_INPUT };
  }
  const parsed = candidate as Partial<CalculatorInput>;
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
}

function loadInitialCurrency(): CurrencyCode {
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return sanitizeCurrency(raw);
  } catch {
    return 'KZT';
  }
}

export function useLocalCalculatorState() {
  const [settings, setSettingsState] = useState<ContractorSettings>(loadInitialSettings);
  const [input, setInput] = useState<CalculatorInput>(loadInitialInput);
  const [detailedInput, setDetailedInputState] =
    useState<DetailedCalculatorInput>(loadInitialDetailedInput);
  const [calcMode, setCalcModeState] = useState<CalculatorMode>(loadInitialCalcMode);
  const [currency, setCurrencyState] = useState<CurrencyCode>(loadInitialCurrency);
  const [isRefreshingRates, setIsRefreshingRates] = useState(false);
  const [rateRefreshStatus, setRateRefreshStatus] = useState<'idle' | 'updated' | 'offline'>(
    'idle'
  );

  // Persist settings, inputs, mode, and currency locally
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

  useEffect(() => {
    try {
      window.localStorage.setItem(DETAILED_INPUT_STORAGE_KEY, JSON.stringify(detailedInput));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [detailedInput]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CALC_MODE_STORAGE_KEY, calcMode);
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [calcMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [currency]);

  // Synchronize currency, settings, and inputs across open browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!event.key) return;
      if (event.key === CURRENCY_STORAGE_KEY) {
        setCurrencyState(sanitizeCurrency(event.newValue));
      } else if (event.key === CALC_MODE_STORAGE_KEY) {
        setCalcModeState(sanitizeCalculatorMode(event.newValue));
      } else if (event.key === SETTINGS_STORAGE_KEY && event.newValue) {
        try {
          setSettingsState(validateSettings(JSON.parse(event.newValue)));
        } catch {
          // Ignore malformed external JSON
        }
      } else if (event.key === INPUT_STORAGE_KEY && event.newValue) {
        try {
          setInput(parseInputCandidate(JSON.parse(event.newValue)));
        } catch {
          // Ignore malformed external JSON
        }
      } else if (event.key === DETAILED_INPUT_STORAGE_KEY && event.newValue) {
        try {
          setDetailedInputState(validateDetailedInput(JSON.parse(event.newValue)));
        } catch {
          // Ignore malformed external JSON
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Auto-load exchange rates on mount using 6-hour cache + network fallback
  useEffect(() => {
    let active = true;

    const initRates = async () => {
      const cached = loadCachedUsdRates(false);
      if (cached) {
        if (!active) return;
        setSettingsState((prev) => {
          const nextAuto = {
            ...prev.exchangeRates,
            autoUsdToKzt: cached.usdToKzt,
            autoUsdToRub: cached.usdToRub,
            lastUpdatedAt: cached.fetchedAt,
          };
          if (prev.exchangeRates.mode === 'auto') {
            return validateSettings({
              ...prev,
              exchangeRates: {
                ...nextAuto,
                usdToKzt: cached.usdToKzt,
                usdToRub: cached.usdToRub,
                source: 'cache',
              },
            });
          }
          return validateSettings({ ...prev, exchangeRates: nextAuto });
        });
        return;
      }

      const lastTs = settings.exchangeRates.lastUpdatedAt;
      if (lastTs && Date.now() - lastTs < EXCHANGE_RATE_CACHE_TTL_MS) {
        return;
      }

      const fetched = await fetchUsdExchangeRates(true);
      if (!active) return;
      setSettingsState((prev) => {
        const nextAuto = {
          ...prev.exchangeRates,
          autoUsdToKzt: fetched.usdToKzt,
          autoUsdToRub: fetched.usdToRub,
          lastUpdatedAt: fetched.lastUpdatedAt,
        };
        if (prev.exchangeRates.mode === 'auto') {
          return validateSettings({
            ...prev,
            exchangeRates: {
              ...nextAuto,
              usdToKzt: fetched.usdToKzt,
              usdToRub: fetched.usdToRub,
              source: fetched.source,
            },
          });
        }
        return validateSettings({ ...prev, exchangeRates: nextAuto });
      });
    };

    void initRates();
    return () => {
      active = false;
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(sanitizeCurrency(next));
  }, []);

  const setCalcMode = useCallback((next: CalculatorMode) => {
    setCalcModeState(sanitizeCalculatorMode(next));
  }, []);

  const setDetailedInput = useCallback(
    (updater: DetailedCalculatorInput | ((prev: DetailedCalculatorInput) => DetailedCalculatorInput)) => {
      setDetailedInputState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return validateDetailedInput(next);
      });
    },
    []
  );

  const updateSettings = useCallback((updater: (prev: ContractorSettings) => ContractorSettings) => {
    setSettingsState((prev) => validateSettings(updater(prev)));
  }, []);

  const refreshExchangeRates = useCallback(async () => {
    setIsRefreshingRates(true);
    setRateRefreshStatus('idle');
    try {
      const fetched = await fetchUsdExchangeRates(true);
      setSettingsState((prev) =>
        validateSettings({
          ...prev,
          exchangeRates: {
            mode: 'auto',
            usdToKzt: fetched.usdToKzt,
            usdToRub: fetched.usdToRub,
            autoUsdToKzt: fetched.usdToKzt,
            autoUsdToRub: fetched.usdToRub,
            lastUpdatedAt: fetched.lastUpdatedAt,
            source: fetched.source,
          },
        })
      );
      setRateRefreshStatus(fetched.fromNetwork ? 'updated' : 'offline');
    } finally {
      setIsRefreshingRates(false);
    }
  }, []);

  const resetToAutoRates = useCallback(() => {
    setSettingsState((prev) => {
      const cached = loadCachedUsdRates(true);
      const targetKzt = cached ? cached.usdToKzt : prev.exchangeRates.autoUsdToKzt;
      const targetRub = cached ? cached.usdToRub : prev.exchangeRates.autoUsdToRub;
      const targetSource = cached ? 'cache' : prev.exchangeRates.lastUpdatedAt ? 'api' : 'fallback';
      return validateSettings({
        ...prev,
        exchangeRates: {
          ...prev.exchangeRates,
          mode: 'auto',
          usdToKzt: targetKzt,
          usdToRub: targetRub,
          source: targetSource,
        },
      });
    });
    setRateRefreshStatus('idle');
  }, []);

  const resetSettings = useCallback(() => {
    const cached = loadCachedUsdRates(true);
    const fresh = structuredClone(DEFAULT_SETTINGS);
    if (cached) {
      fresh.exchangeRates = {
        mode: 'auto',
        usdToKzt: cached.usdToKzt,
        usdToRub: cached.usdToRub,
        autoUsdToKzt: cached.usdToKzt,
        autoUsdToRub: cached.usdToRub,
        lastUpdatedAt: cached.fetchedAt,
        source: 'cache',
      };
    }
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
    detailedInput,
    setDetailedInput,
    calcMode,
    setCalcMode,
    currency,
    setCurrency,
    isRefreshingRates,
    rateRefreshStatus,
    refreshExchangeRates,
    resetToAutoRates,
  };
}
