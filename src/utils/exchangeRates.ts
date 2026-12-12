import {
  EXCHANGE_RATE_CACHE_TTL_MS,
  FALLBACK_USD_TO_KZT,
  FALLBACK_USD_TO_RUB,
  RATES_CACHE_STORAGE_KEY,
} from '../constants/defaults';
import type { RateSource } from '../types/calculator';
import { clampNumber } from './validation';

export interface CachedUsdRates {
  usdToKzt: number;
  usdToRub: number;
  fetchedAt: number;
}

export interface FetchedRatesResult {
  usdToKzt: number;
  usdToRub: number;
  lastUpdatedAt: number | null;
  source: RateSource;
  fromNetwork: boolean;
}

function isValidRatePair(kzt: unknown, rub: unknown): boolean {
  const k = Number(kzt);
  const r = Number(rub);
  return Number.isFinite(k) && k >= 50 && k <= 10000 && Number.isFinite(r) && r >= 5 && r <= 2000;
}

export function loadCachedUsdRates(ignoreExpiry = false): CachedUsdRates | null {
  try {
    const raw = window.localStorage.getItem(RATES_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedUsdRates>;
    if (!isValidRatePair(parsed.usdToKzt, parsed.usdToRub)) return null;
    const fetchedAt = Number(parsed.fetchedAt);
    if (!Number.isFinite(fetchedAt) || fetchedAt <= 0) return null;
    if (!ignoreExpiry && Date.now() - fetchedAt > EXCHANGE_RATE_CACHE_TTL_MS) {
      return null;
    }
    return {
      usdToKzt: Math.round(clampNumber(Number(parsed.usdToKzt), 50, 10000, FALLBACK_USD_TO_KZT) * 100) / 100,
      usdToRub: Math.round(clampNumber(Number(parsed.usdToRub), 5, 2000, FALLBACK_USD_TO_RUB) * 100) / 100,
      fetchedAt,
    };
  } catch {
    return null;
  }
}

function saveCachedUsdRates(rates: CachedUsdRates): void {
  try {
    window.localStorage.setItem(RATES_CACHE_STORAGE_KEY, JSON.stringify(rates));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Fetches live USD -> KZT / RUB exchange rates without transmitting any user data.
 * Falls back gracefully to localStorage cache or safe static defaults if offline.
 */
export async function fetchUsdExchangeRates(forceNetwork = false): Promise<FetchedRatesResult> {
  if (!forceNetwork) {
    const freshCache = loadCachedUsdRates(false);
    if (freshCache) {
      return {
        usdToKzt: freshCache.usdToKzt,
        usdToRub: freshCache.usdToRub,
        lastUpdatedAt: freshCache.fetchedAt,
        source: 'cache',
        fromNetwork: false,
      };
    }
  }

  // Primary public CORS-friendly feed (base USD)
  try {
    const primary = (await fetchJsonWithTimeout('https://open.er-api.com/v6/latest/USD')) as {
      result?: string;
      rates?: Record<string, number>;
    };
    const kzt = primary?.rates?.KZT;
    const rub = primary?.rates?.RUB;
    if (isValidRatePair(kzt, rub)) {
      const payload: CachedUsdRates = {
        usdToKzt: Math.round(Number(kzt) * 100) / 100,
        usdToRub: Math.round(Number(rub) * 100) / 100,
        fetchedAt: Date.now(),
      };
      saveCachedUsdRates(payload);
      return {
        usdToKzt: payload.usdToKzt,
        usdToRub: payload.usdToRub,
        lastUpdatedAt: payload.fetchedAt,
        source: 'api',
        fromNetwork: true,
      };
    }
  } catch {
    // Try secondary fallback feed
  }

  // Secondary public CORS-friendly CDN feed (base USD)
  try {
    const secondary = (await fetchJsonWithTimeout(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json'
    )) as {
      usd?: Record<string, number>;
    };
    const kzt = secondary?.usd?.kzt;
    const rub = secondary?.usd?.rub;
    if (isValidRatePair(kzt, rub)) {
      const payload: CachedUsdRates = {
        usdToKzt: Math.round(Number(kzt) * 100) / 100,
        usdToRub: Math.round(Number(rub) * 100) / 100,
        fetchedAt: Date.now(),
      };
      saveCachedUsdRates(payload);
      return {
        usdToKzt: payload.usdToKzt,
        usdToRub: payload.usdToRub,
        lastUpdatedAt: payload.fetchedAt,
        source: 'api',
        fromNetwork: true,
      };
    }
  } catch {
    // Network unavailable or blocked
  }

  const staleCache = loadCachedUsdRates(true);
  if (staleCache) {
    return {
      usdToKzt: staleCache.usdToKzt,
      usdToRub: staleCache.usdToRub,
      lastUpdatedAt: staleCache.fetchedAt,
      source: 'cache',
      fromNetwork: false,
    };
  }

  return {
    usdToKzt: FALLBACK_USD_TO_KZT,
    usdToRub: FALLBACK_USD_TO_RUB,
    lastUpdatedAt: null,
    source: 'fallback',
    fromNetwork: false,
  };
}
