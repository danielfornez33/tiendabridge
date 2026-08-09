import type { ExchangeRates, RateSourceId } from "@/lib/types";

// Adapter for the external exchange-rates JSON (BCV / Binance) that will be
// provided later. Configure via RATES_JSON_URL. The adapter normalizes common
// response shapes and falls back to a static snapshot so the app never breaks.
//
// Expected shape (supported variants):
//   { bcv_usd: 36.5, bcv_eur: 39.2, binance_usdt: 36.9 }
//   { usd: 36.5, eur: 39.2, usdt: 36.9 }  (BCV/Binance)
//   { data: { bcv_usd: ..., binance: {...} } }

const FALLBACK_RATES: ExchangeRates = {
  bcv_usd: 36.5,
  bcv_eur: 39.2,
  binance_usdt: 36.9,
  updated_at: new Date().toISOString(),
};

let cache: { rates: ExchangeRates; at: number } | null = null;
const TTL = 5 * 60 * 1000;

function toNumber(v: unknown): number {
  const n = typeof v === "string" ? parseFloat(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) && n > 0 ? n : NaN;
}

function normalize(raw: unknown): ExchangeRates {
  const root = raw && typeof raw === "object" ? (raw as Record<string, any>) : {};
  const data = (root.data && typeof root.data === "object" ? root.data : root) as Record<string, any>;
  const bcv = data.bcv && typeof data.bcv === "object" ? data.bcv : {};
  const binance = data.binance && typeof data.binance === "object" ? data.binance : {};

  const bcv_usd = toNumber(data.bcv_usd ?? data.usd ?? bcv.usd ?? bcv.dolar ?? data.bcv_dollar);
  const bcv_eur = toNumber(data.bcv_eur ?? data.eur ?? bcv.eur ?? data.bcv_euro);
  const binance_usdt = toNumber(
    data.binance_usdt ?? data.usdt ?? binance.usdt ?? data.binance ?? data.binance_price,
  );

  return {
    bcv_usd: bcv_usd || FALLBACK_RATES.bcv_usd,
    bcv_eur: bcv_eur || FALLBACK_RATES.bcv_eur,
    binance_usdt: binance_usdt || FALLBACK_RATES.binance_usdt,
    updated_at: new Date().toISOString(),
  };
}

export async function getRates(): Promise<ExchangeRates> {
  if (cache && Date.now() - cache.at < TTL) return cache.rates;

  const url = process.env.RATES_JSON_URL;
  let rates = FALLBACK_RATES;
  if (url) {
    try {
      const res = await fetch(url, {
        cache: "no-store",
        headers: { "Accept": "application/json" },
      });
      if (res.ok) rates = normalize(await res.json());
    } catch {
      // keep fallback
    }
  }
  cache = { rates, at: Date.now() };
  return rates;
}

export function getRateForSource(rates: ExchangeRates, source: RateSourceId) {
  switch (source) {
    case "bcv_eur":
      return rates.bcv_eur;
    case "binance_usdt":
      return rates.binance_usdt;
    default:
      return rates.bcv_usd;
  }
}

export function usdToVed(usd: number, rate: number) {
  return usd * rate;
}
