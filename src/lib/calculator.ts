export type CalculationMode = "send-usd" | "from-ars" | "target-ves";

export const DEFAULT_RATES = {
  buyRateArsPerUsdt: 1608.75,
  sellRateVesPerUsdt: 1005.851,
} as const;

export const DEFAULT_RATE_STRINGS = {
  buyRateArsPerUsdt: "1608,75",
  sellRateVesPerUsdt: "1005,851",
} as const;

export type ParsedNumberResult =
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "ok"; value: number };

const THOUSANDS_PATTERN = /^\d{1,3}(?:[.,]\d{3})+$/;
const INTEGER_TOLERANCE = 1e-9;

/**
 * Parses a numeric string accepting both comma and dot as decimal separators,
 * as well as standard Argentine (65.269,32) and US (65,269.32) grouped numbers.
 */
export function parseLocalizedNumber(raw: string): ParsedNumberResult {
  const compact = raw.trim().replace(/\s+/g, "");
  if (compact === "") {
    return { status: "empty" };
  }

  // Allow optional leading sign, digits, dots, and commas only.
  if (!/^[+-]?[\d.,]+$/.test(compact)) {
    return { status: "invalid" };
  }

  let sign = 1;
  let unsigned = compact;
  if (unsigned.startsWith("-")) {
    sign = -1;
    unsigned = unsigned.slice(1);
  } else if (unsigned.startsWith("+")) {
    unsigned = unsigned.slice(1);
  }

  if (unsigned === "" || !/\d/.test(unsigned)) {
    return { status: "invalid" };
  }

  const hasComma = unsigned.includes(",");
  const hasDot = unsigned.includes(".");

  let normalized: string;

  if (hasComma && hasDot) {
    const lastComma = unsigned.lastIndexOf(",");
    const lastDot = unsigned.lastIndexOf(".");
    const decimalSep = lastComma > lastDot ? "," : ".";
    const thousandsSep = decimalSep === "," ? "." : ",";

    const parts = unsigned.split(decimalSep);
    if (parts.length !== 2) {
      return { status: "invalid" };
    }

    const [intPart, fracPart] = parts;
    if (fracPart === "" || fracPart.includes(thousandsSep)) {
      return { status: "invalid" };
    }

    if (intPart.includes(thousandsSep)) {
      if (!THOUSANDS_PATTERN.test(intPart)) {
        return { status: "invalid" };
      }
    }

    normalized = `${intPart.replaceAll(thousandsSep, "")}.${fracPart}`;
  } else if (hasComma || hasDot) {
    const sep = hasComma ? "," : ".";
    const parts = unsigned.split(sep);

    if (parts.length === 2) {
      // A single separator is always treated as a decimal separator (e.g. 1608,75 or 1005.851).
      const [intPart, fracPart] = parts;
      if (intPart === "" && fracPart === "") {
        return { status: "invalid" };
      }
      normalized = `${intPart || "0"}.${fracPart || "0"}`;
    } else {
      // Multiple identical separators are only valid as thousands grouping (e.g. 1.000.000).
      if (!THOUSANDS_PATTERN.test(unsigned)) {
        return { status: "invalid" };
      }
      normalized = unsigned.replaceAll(sep, "");
    }
  } else {
    normalized = unsigned;
  }

  const value = sign * Number(normalized);
  if (!Number.isFinite(value)) {
    return { status: "invalid" };
  }

  return { status: "ok", value };
}

export interface ExactCalculation {
  usdt: number;
  ars: number;
  ves: number;
}

export interface RoundedUsdtCalculation {
  usdt: number;
  ars: number;
  ves: number;
  extraUsdt: number;
  extraArs: number;
  extraVes: number;
  isAlreadyWhole: boolean;
}

export interface CalculationOutput {
  mode: CalculationMode;
  buyRateArsPerUsdt: number;
  sellRateVesPerUsdt: number;
  impliedArsPerVes: number;
  impliedVesPerArs: number;
  exact: ExactCalculation;
  rounded: RoundedUsdtCalculation;
}

/**
 * Rounds USDT strictly upwards to the next integer, guarding only against
 * floating-point representation noise (e.g. 60.00000000000001 -> 60).
 */
export function ceilUsdt(usdt: number): number {
  const nearest = Math.round(usdt);
  if (Math.abs(usdt - nearest) <= INTEGER_TOLERANCE) {
    return nearest;
  }
  return Math.ceil(usdt);
}

/**
 * Computes exact and whole-USDT (rounded up) results using full floating-point
 * precision. Returns null if any rate or amount is not a finite positive number.
 */
export function calculateExchange(params: {
  mode: CalculationMode;
  amount: number;
  buyRateArsPerUsdt: number;
  sellRateVesPerUsdt: number;
}): CalculationOutput | null {
  const { mode, amount, buyRateArsPerUsdt, sellRateVesPerUsdt } = params;

  if (
    !Number.isFinite(amount) ||
    !Number.isFinite(buyRateArsPerUsdt) ||
    !Number.isFinite(sellRateVesPerUsdt) ||
    amount <= 0 ||
    buyRateArsPerUsdt <= 0 ||
    sellRateVesPerUsdt <= 0
  ) {
    return null;
  }

  let usdt: number;
  let ars: number;
  let ves: number;

  switch (mode) {
    case "send-usd": {
      usdt = amount;
      ars = amount * buyRateArsPerUsdt;
      ves = amount * sellRateVesPerUsdt;
      break;
    }
    case "from-ars": {
      ars = amount;
      usdt = amount / buyRateArsPerUsdt;
      ves = usdt * sellRateVesPerUsdt;
      break;
    }
    case "target-ves": {
      ves = amount;
      usdt = amount / sellRateVesPerUsdt;
      ars = usdt * buyRateArsPerUsdt;
      break;
    }
  }

  const roundedUsdt = ceilUsdt(usdt);
  const roundedArs = roundedUsdt * buyRateArsPerUsdt;
  const roundedVes = roundedUsdt * sellRateVesPerUsdt;
  const isAlreadyWhole = Math.abs(roundedUsdt - usdt) <= INTEGER_TOLERANCE;

  return {
    mode,
    buyRateArsPerUsdt,
    sellRateVesPerUsdt,
    impliedArsPerVes: buyRateArsPerUsdt / sellRateVesPerUsdt,
    impliedVesPerArs: sellRateVesPerUsdt / buyRateArsPerUsdt,
    exact: {
      usdt,
      ars,
      ves,
    },
    rounded: {
      usdt: roundedUsdt,
      ars: roundedArs,
      ves: roundedVes,
      extraUsdt: isAlreadyWhole ? 0 : roundedUsdt - usdt,
      extraArs: isAlreadyWhole ? 0 : roundedArs - ars,
      extraVes: isAlreadyWhole ? 0 : roundedVes - ves,
      isAlreadyWhole,
    },
  };
}

const currencyArFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdtArFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 6,
});

const usdtCompactArFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 4,
});

const rateArFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export function formatArs(value: number): string {
  return `${currencyArFormatter.format(value)} ARS`;
}

export function formatVes(value: number): string {
  return `${currencyArFormatter.format(value)} Bs.`;
}

export function formatUsdt(value: number, maxDecimals: 4 | 6 = 6): string {
  const formatter = maxDecimals === 4 ? usdtCompactArFormatter : usdtArFormatter;
  return `${formatter.format(value)} USDT`;
}

export function formatRate(value: number): string {
  return rateArFormatter.format(value);
}

export function validatePositiveInput(
  raw: string,
  fieldLabel: string
): { value: number | null; error: string | null } {
  const parsed = parseLocalizedNumber(raw);

  if (parsed.status === "empty") {
    return {
      value: null,
      error: `Ingresá ${fieldLabel} para calcular.`,
    };
  }

  if (parsed.status === "invalid") {
    return {
      value: null,
      error: `Ingresá un número válido en ${fieldLabel} (usá coma o punto decimal).`,
    };
  }

  if (parsed.value <= 0) {
    return {
      value: null,
      error: `${fieldLabel} debe ser mayor que cero.`,
    };
  }

  return { value: parsed.value, error: null };
}

