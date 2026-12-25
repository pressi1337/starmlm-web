/**
 * Money helpers for the Partners screens.
 *
 * The API sends every amount as a string with exactly 2 decimals ("1499.00")
 * and computes commissions server-side with bcmath. The UI never does float
 * arithmetic on money: amounts are validated and compared as strings or as
 * integer paise (exact well below Number.MAX_SAFE_INTEGER for 8 integer
 * digits), and formatted by grouping the digits of the string.
 */

/** Positive amount, at most 8 integer digits and 2 decimals (the API rule). */
const AMOUNT_RE = /^\d{1,8}(\.\d{1,2})?$/;
/** Commission % shape: up to 3 integer digits, 2 decimals (range checked separately). */
const PCT_RE = /^\d{1,3}(\.\d{1,2})?$/;

/** "1499.5" -> 149950 paise. null when the string is not a plain decimal. */
export const toPaise = (value: string | number | null | undefined): number | null => {
  const s = String(value ?? "").trim();
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const frac = (m[2] ?? "").padEnd(2, "0");
  return parseInt(m[1], 10) * 100 + parseInt(frac, 10);
};

/** Exactly what the API accepts for an amount: > 0, <= 8 digits, <= 2 decimals. */
export const isValidAmount = (value: string | number | null | undefined): boolean => {
  const s = String(value ?? "").trim();
  if (!AMOUNT_RE.test(s)) return false;
  return (toPaise(s) ?? 0) > 0;
};

/** Commission %: 0-100 with at most 2 decimals. */
export const isValidPct = (value: string | number | null | undefined): boolean => {
  const s = String(value ?? "").trim();
  if (!PCT_RE.test(s)) return false;
  const p = toPaise(s);
  return p !== null && p <= 10000;
};

/** a <= b for two valid amount strings (integer paise compare). */
export const amountLte = (a: string, b: string): boolean => {
  const pa = toPaise(a);
  const pb = toPaise(b);
  return pa !== null && pb !== null && pa <= pb;
};

/** 149950 -> "1499.50" (non-negative integer paise only). */
export const fromPaise = (paise: number): string => {
  const p = Math.max(0, Math.trunc(paise));
  return `${Math.floor(p / 100)}.${String(p % 100).padStart(2, "0")}`;
};

/**
 * Estimated commission, exactly like the server: round_half_up(amount x pct / 100, 2),
 * in integer paise. amount <= 8 digits and pct <= 100.00 keep every
 * intermediate well below 2^53. Display only — the server decides.
 */
export const estimateCommission = (amount: string, pct: string): string | null => {
  const a = toPaise(amount);
  const p = toPaise(pct); // pct in hundredths of a percent
  if (a === null || p === null) return null;
  return fromPaise(Math.floor((a * p + 5000) / 10000));
};

/** Group an integer digit string the Indian way: 12,34,567. */
const groupIndian = (digits: string): string => {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
};

/**
 * "1234567.5" -> "₹12,34,567.50". Works on the string, so no float rounding.
 * Anything unparseable is shown as-is (or "-" when empty) rather than as a
 * wrong number.
 */
export const formatINR = (
  value: string | number | null | undefined,
  withSymbol: boolean = true
): string => {
  if (value === null || value === undefined || value === "") return "-";
  const s = String(value).trim();
  const m = /^(-)?(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return s;
  const sign = m[1] ? "-" : "";
  const intPart = m[2].replace(/^0+(?=\d)/, "");
  const frac = (m[3] ?? "").padEnd(2, "0").slice(0, 2);
  return `${sign}${withSymbol ? "₹" : ""}${groupIndian(intPart)}.${frac}`;
};

/** Today in Asia/Kolkata as Y-m-d (the API judges "future" in IST). */
export const todayIST = (): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts; // en-CA formats as YYYY-MM-DD
};
