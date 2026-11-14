/**
 * Currency Conversion and Formatting Utility
 *
 * All financial amounts remain strictly stored in USD in the database.
 * Conversions and formatting are applied exclusively at display time.
 */

export type Currency = "USD" | "INR";

export const DEFAULT_CURRENCY: Currency = "USD";

// Default fallback exchange rate (1 USD = 94.26 INR).
// MUST BE UPDATED MANUALLY if process.env.NEXT_PUBLIC_USD_TO_INR is missing or modified.
export const FALLBACK_USD_TO_INR_RATE = 94.26;

/**
 * Returns the configured USD to INR exchange rate.
 * Reads process.env.NEXT_PUBLIC_USD_TO_INR or falls back to FALLBACK_USD_TO_INR_RATE.
 */
export function getRate(): number {
  if (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_USD_TO_INR) {
    const parsed = parseFloat(process.env.NEXT_PUBLIC_USD_TO_INR);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return FALLBACK_USD_TO_INR_RATE;
}

/**
 * Converts a USD amount into the target currency.
 */
export function convertFromUSD(
  amountInUSD: number,
  currency: Currency,
  rate?: number
): number {
  if (currency === "USD") {
    return amountInUSD;
  }
  const effectiveRate = rate !== undefined ? rate : getRate();
  return amountInUSD * effectiveRate;
}

/**
 * Formats a USD amount into localized currency string.
 * Uses 'en-US' for USD ($) and 'en-IN' for INR (₹ with Indian 3,2,2 grouping).
 * Uses 0 decimals for large values (>= 1000) or clean integers, and 2 decimals for smaller amounts.
 */
export function formatMoney(
  amountInUSD: number,
  currency: Currency,
  opts?: { decimals?: number; rate?: number }
): string {
  const converted = convertFromUSD(amountInUSD, currency, opts?.rate);

  let fractionDigits: number;
  if (opts?.decimals !== undefined) {
    fractionDigits = opts.decimals;
  } else {
    // 0 decimals for values >= 1000 or clean integers, 2 for small decimal values
    const isCleanInteger = Number.isInteger(converted);
    const isLarge = Math.abs(converted) >= 1000;
    fractionDigits = isLarge || isCleanInteger ? 0 : 2;
  }

  const locale = currency === "INR" ? "en-IN" : "en-US";

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(converted);
  } catch {
    const symbol = currency === "INR" ? "₹" : "$";
    return `${symbol}${converted.toLocaleString(locale, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    })}`;
  }
}

/**
 * Reads the active currency from the 'currency' cookie in server components.
 * Falls back to DEFAULT_CURRENCY ('USD') if missing or invalid.
 */
export function getCurrency(): Currency {
  if (typeof window !== "undefined") {
    const match = document.cookie.match(/(?:^|; )currency=([^;]*)/);
    if (match && (match[1] === "INR" || match[1] === "USD")) {
      return match[1] as Currency;
    }
    return DEFAULT_CURRENCY;
  }

  try {
    // Dynamic require so client bundles don't import next/headers
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { cookies } = require("next/headers");
    const cookieStore = cookies();
    const val = cookieStore.get("currency")?.value;
    if (val === "INR" || val === "USD") {
      return val;
    }
  } catch {
    // Outside request context
  }

  return DEFAULT_CURRENCY;
}
