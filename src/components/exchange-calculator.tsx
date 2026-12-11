"use client";

import {
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Eraser,
  Info,
  RotateCcw,
} from "lucide-react";
import {
  calculateExchange,
  DEFAULT_RATE_STRINGS,
  formatArs,
  formatRate,
  formatUsdt,
  formatVes,
  parseLocalizedNumber,
  validatePositiveInput,
  type CalculationMode,
} from "@/lib/calculator";

interface StoredRates {
  buyRate: string;
  sellRate: string;
}

const STORAGE_KEY = "calculadora-cambio:rates:v1";

const DEFAULT_STORED_RATES: StoredRates = {
  buyRate: DEFAULT_RATE_STRINGS.buyRateArsPerUsdt,
  sellRate: DEFAULT_RATE_STRINGS.sellRateVesPerUsdt,
};

let cachedRates: StoredRates = DEFAULT_STORED_RATES;
let hasLoadedStorage = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readStoredRates(): StoredRates {
  if (typeof window === "undefined") {
    return DEFAULT_STORED_RATES;
  }

  if (!hasLoadedStorage) {
    hasLoadedStorage = true;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredRates>;
        if (
          typeof parsed.buyRate === "string" &&
          typeof parsed.sellRate === "string"
        ) {
          cachedRates = {
            buyRate: parsed.buyRate,
            sellRate: parsed.sellRate,
          };
        }
      }
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions).
    }
  }

  return cachedRates;
}

function setStoredRates(next: StoredRates) {
  cachedRates = next;
  hasLoadedStorage = true;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / privacy errors.
    }
  }
  notifyListeners();
}

function subscribeRates(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerRatesSnapshot(): StoredRates {
  return DEFAULT_STORED_RATES;
}

interface ModeConfig {
  id: CalculationMode;
  shortLabel: string;
  title: string;
  inputLabel: string;
  unit: string;
  placeholder: string;
  hint: string;
}

const MODE_CONFIGS: readonly ModeConfig[] = [
  {
    id: "send-usd",
    shortLabel: "Enviar USD/USDT",
    title: "Quiero que lleguen X dólares/USDT",
    inputLabel: "Monto que quiero enviar",
    unit: "USD / USDT",
    placeholder: "60",
    hint: "Equivalencia de cálculo: 1 USD = 1 USDT. No garantiza conversión sin costos ni comisiones.",
  },
  {
    id: "from-ars",
    shortLabel: "Desde pesos",
    title: "Tengo X pesos argentinos",
    inputLabel: "Presupuesto en pesos argentinos",
    unit: "ARS",
    placeholder: "110000",
    hint: "Calcula cuántos USDT podés comprar y cuántos bolívares recibirías al venderlos.",
  },
  {
    id: "target-ves",
    shortLabel: "Llegar a Bs.",
    title: "Necesito que lleguen X bolívares",
    inputLabel: "Meta de bolívares a recibir",
    unit: "Bs.",
    placeholder: "65.269,32",
    hint: "Calcula los USDT y pesos argentinos necesarios para alcanzar esa meta en bolívares.",
  },
];

const INITIAL_AMOUNTS: Record<CalculationMode, string> = {
  "send-usd": "60",
  "from-ars": "",
  "target-ves": "",
};

export function ExchangeCalculator() {
  const idPrefix = useId();
  const rates = useSyncExternalStore(
    subscribeRates,
    readStoredRates,
    getServerRatesSnapshot
  );

  const [mode, setMode] = useState<CalculationMode>("send-usd");
  const [amountsByMode, setAmountsByMode] =
    useState<Record<CalculationMode, string>>(INITIAL_AMOUNTS);
  const [roundUpUsdt, setRoundUpUsdt] = useState(false);

  // Conditionally load the native HTML switch polyfill only when unsupported.
  useEffect(() => {
    if (
      typeof HTMLInputElement !== "undefined" &&
      !("switch" in HTMLInputElement.prototype)
    ) {
      void import("input-switch-polyfill");
    }
  }, []);

  const activeConfig =
    MODE_CONFIGS.find((item) => item.id === mode) ?? MODE_CONFIGS[0];
  const currentAmountStr = amountsByMode[mode];

  const buyRateValidation = useMemo(
    () => validatePositiveInput(rates.buyRate, "la cotización de compra"),
    [rates.buyRate]
  );

  const sellRateValidation = useMemo(
    () => validatePositiveInput(rates.sellRate, "la cotización de venta"),
    [rates.sellRate]
  );

  const amountParsed = useMemo(
    () => parseLocalizedNumber(currentAmountStr),
    [currentAmountStr]
  );

  const amountError = useMemo(() => {
    if (amountParsed.status === "empty") {
      return null;
    }
    if (amountParsed.status === "invalid") {
      return "Ingresá un monto numérico válido (podés usar coma o punto decimal).";
    }
    if (amountParsed.value <= 0) {
      return "El monto debe ser mayor que cero para calcular.";
    }
    return null;
  }, [amountParsed]);

  const calculation = useMemo(() => {
    if (
      buyRateValidation.value === null ||
      sellRateValidation.value === null ||
      amountParsed.status !== "ok" ||
      amountParsed.value <= 0
    ) {
      return null;
    }

    return calculateExchange({
      mode,
      amount: amountParsed.value,
      buyRateArsPerUsdt: buyRateValidation.value,
      sellRateVesPerUsdt: sellRateValidation.value,
    });
  }, [
    mode,
    amountParsed,
    buyRateValidation.value,
    sellRateValidation.value,
  ]);

  const impliedRates = useMemo(() => {
    if (buyRateValidation.value === null || sellRateValidation.value === null) {
      return null;
    }
    return {
      arsPerVes: buyRateValidation.value / sellRateValidation.value,
      vesPerArs: sellRateValidation.value / buyRateValidation.value,
    };
  }, [buyRateValidation.value, sellRateValidation.value]);

  const isCustomRates =
    rates.buyRate !== DEFAULT_STORED_RATES.buyRate ||
    rates.sellRate !== DEFAULT_STORED_RATES.sellRate;

  const buyRateId = `${idPrefix}-buy-rate`;
  const buyRateErrorId = `${idPrefix}-buy-rate-error`;
  const sellRateId = `${idPrefix}-sell-rate`;
  const sellRateErrorId = `${idPrefix}-sell-rate-error`;
  const amountId = `${idPrefix}-amount`;
  const amountHintId = `${idPrefix}-amount-hint`;
  const amountErrorId = `${idPrefix}-amount-error`;
  const roundSwitchId = `${idPrefix}-round-usdt`;

  const handleClearAmount = () => {
    setAmountsByMode((prev) => ({
      ...prev,
      [mode]: "",
    }));
  };

  const handleResetRates = () => {
    setStoredRates(DEFAULT_STORED_RATES);
  };

  const switchAttr = { switch: "" } as React.InputHTMLAttributes<HTMLInputElement>;

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      className="space-y-5"
      aria-labelledby="calculator-title"
    >
      {/* 1. Cotizaciones editables */}
      <fieldset className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <legend className="text-sm font-semibold tracking-tight text-foreground">
            Cotizaciones editables
          </legend>
          {isCustomRates && (
            <button
              type="button"
              onClick={handleResetRates}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restaurar ejemplo
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {/* Compra ARS/USDT */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={buyRateId}
              className="text-sm font-medium text-foreground"
            >
              Compra USDT (Argentina)
            </label>
            <div className="relative">
              <input
                id={buyRateId}
                name="buyRateArsPerUsdt"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={rates.buyRate}
                onChange={(event) =>
                  setStoredRates({
                    ...rates,
                    buyRate: event.target.value,
                  })
                }
                aria-invalid={buyRateValidation.error ? "true" : undefined}
                aria-describedby={
                  buyRateValidation.error ? buyRateErrorId : undefined
                }
                placeholder={DEFAULT_RATE_STRINGS.buyRateArsPerUsdt}
                className={`touch-input min-h-12 w-full rounded-xl border bg-background py-2.5 ps-3.5 pe-24 font-mono text-base font-medium tabular-nums text-foreground transition-colors placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                  buyRateValidation.error
                    ? "border-red-500 dark:border-red-400"
                    : "border-border"
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs font-semibold text-muted"
              >
                ARS/USDT
              </span>
            </div>
            {buyRateValidation.error && (
              <p
                id={buyRateErrorId}
                role="alert"
                className="flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
              >
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{buyRateValidation.error}</span>
              </p>
            )}
          </div>

          {/* Venta Bs./USDT */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={sellRateId}
              className="text-sm font-medium text-foreground"
            >
              Venta USDT (Venezuela)
            </label>
            <div className="relative">
              <input
                id={sellRateId}
                name="sellRateVesPerUsdt"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={rates.sellRate}
                onChange={(event) =>
                  setStoredRates({
                    ...rates,
                    sellRate: event.target.value,
                  })
                }
                aria-invalid={sellRateValidation.error ? "true" : undefined}
                aria-describedby={
                  sellRateValidation.error ? sellRateErrorId : undefined
                }
                placeholder={DEFAULT_RATE_STRINGS.sellRateVesPerUsdt}
                className={`touch-input min-h-12 w-full rounded-xl border bg-background py-2.5 ps-3.5 pe-24 font-mono text-base font-medium tabular-nums text-foreground transition-colors placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                  sellRateValidation.error
                    ? "border-red-500 dark:border-red-400"
                    : "border-border"
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs font-semibold text-muted"
              >
                Bs./USDT
              </span>
            </div>
            {sellRateValidation.error && (
              <p
                id={sellRateErrorId}
                role="alert"
                className="flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
              >
                <AlertCircle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{sellRateValidation.error}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-1.5 border-t border-border-subtle pt-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>
            Valores manuales de ejemplo; no son precios en tiempo real.
          </span>
          {impliedRates && (
            <span className="font-mono tabular-nums text-foreground/80">
              1 Bs. ≈ {formatRate(impliedRates.arsPerVes)} ARS
            </span>
          )}
        </div>
      </fieldset>

      {/* 2. Selector de modo */}
      <fieldset className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs sm:p-5">
        <legend className="mb-3 text-sm font-semibold tracking-tight text-foreground">
          ¿Qué querés calcular?
        </legend>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {MODE_CONFIGS.map((option) => {
            const optionId = `${idPrefix}-mode-${option.id}`;
            const isSelected = mode === option.id;
            return (
              <div key={option.id} className="relative">
                <input
                  id={optionId}
                  type="radio"
                  name="calculation-mode"
                  value={option.id}
                  checked={isSelected}
                  onChange={() => setMode(option.id)}
                  className="peer sr-only"
                />
                <label
                  htmlFor={optionId}
                  className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
                    isSelected
                      ? "border-accent bg-accent-soft text-accent-strong shadow-2xs"
                      : "border-border-subtle bg-background text-muted hover:border-border hover:text-foreground"
                  }`}
                >
                  {option.shortLabel}
                </label>
              </div>
            );
          })}
        </div>

        {/* 3. Campo principal del modo elegido */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={amountId}
              className="text-sm font-medium text-foreground"
            >
              {activeConfig.inputLabel}
            </label>
            <button
              type="button"
              onClick={handleClearAmount}
              disabled={currentAmountStr === ""}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              Limpiar
            </button>
          </div>

          <div className="relative">
            <input
              id={amountId}
              name="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              value={currentAmountStr}
              onChange={(event) => {
                const nextValue = event.target.value;
                setAmountsByMode((prev) => ({
                  ...prev,
                  [mode]: nextValue,
                }));
              }}
              aria-invalid={amountError ? "true" : undefined}
              aria-describedby={
                amountError ? `${amountErrorId} ${amountHintId}` : amountHintId
              }
              placeholder={`Ej: ${activeConfig.placeholder}`}
              className={`touch-input min-h-13 w-full rounded-xl border bg-background py-3 ps-4 pe-28 font-mono text-xl font-semibold tabular-nums text-foreground transition-colors placeholder:font-normal placeholder:text-muted/55 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent ${
                amountError
                  ? "border-red-500 dark:border-red-400"
                  : "border-border"
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-xs font-semibold tracking-wide text-muted"
            >
              {activeConfig.unit}
            </span>
          </div>

          {amountError && (
            <p
              id={amountErrorId}
              role="alert"
              className="flex items-start gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{amountError}</span>
            </p>
          )}

          <p
            id={amountHintId}
            className="flex items-start gap-1.5 text-xs text-muted"
          >
            <Info
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted/80"
              aria-hidden="true"
            />
            <span>{activeConfig.hint}</span>
          </p>
        </div>

        {/* 4. Opción redondeo a USDT enteros */}
        <div className="mt-4 border-t border-border-subtle pt-4">
          <label
            htmlFor={roundSwitchId}
            className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl bg-surface-muted/60 px-3.5 py-2.5"
          >
            <span className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                Redondear USDT hacia arriba al entero siguiente
              </span>
              <span className="text-xs text-muted">
                Muestra el monto exacto y el escenario comprando USDT enteros.
              </span>
            </span>
            <input
              id={roundSwitchId}
              name="roundUpUsdt"
              type="checkbox"
              checked={roundUpUsdt}
              onChange={(event) => setRoundUpUsdt(event.target.checked)}
              {...switchAttr}
            />
          </label>
        </div>
      </fieldset>

      {/* 5. Resultados en tiempo real */}
      <section
        aria-labelledby="results-heading"
        aria-live="polite"
        className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2
            id="results-heading"
            className="text-sm font-semibold tracking-tight text-foreground"
          >
            Resultados estimados
          </h2>
          <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted">
            Sin comisiones
          </span>
        </div>

        {buyRateValidation.error || sellRateValidation.error ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50/70 p-3.5 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Corregí las cotizaciones de compra y venta (deben ser mayores que
              cero) para calcular.
            </p>
          </div>
        ) : amountError ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p>{amountError}</p>
          </div>
        ) : !calculation ? (
          <div
            role="status"
            className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted"
          >
            Ingresá un monto mayor que cero en{" "}
            <strong className="font-medium text-foreground">
              {activeConfig.inputLabel.toLowerCase()}
            </strong>{" "}
            para ver el resultado al instante.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Camino visual de la conversión */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted">
              <span>ARS</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>USDT</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bs.</span>
              <span className="ms-auto text-[11px]">Cálculo exacto</span>
            </div>

            {/* Tarjetas principales según el modo */}
            {mode === "send-usd" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ResultCard
                  label="Pesos argentinos necesarios"
                  value={formatArs(calculation.exact.ars)}
                  emphasis
                />
                <ResultCard
                  label="Bolívares estimados a recibir"
                  value={formatVes(calculation.exact.ves)}
                  emphasis
                />
                <ResultCard
                  label="USDT a comprar y vender"
                  value={formatUsdt(calculation.exact.usdt, 6)}
                  className="sm:col-span-2"
                />
              </div>
            )}

            {mode === "from-ars" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ResultCard
                  label="USDT que podés comprar"
                  value={formatUsdt(calculation.exact.usdt, 6)}
                  emphasis
                />
                <ResultCard
                  label="Bolívares estimados a recibir"
                  value={formatVes(calculation.exact.ves)}
                  emphasis
                />
                <ResultCard
                  label="Presupuesto en pesos"
                  value={formatArs(calculation.exact.ars)}
                  className="sm:col-span-2"
                />
              </div>
            )}

            {mode === "target-ves" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <ResultCard
                  label="Pesos argentinos necesarios"
                  value={formatArs(calculation.exact.ars)}
                  emphasis
                />
                <ResultCard
                  label="USDT necesarios"
                  value={formatUsdt(calculation.exact.usdt, 6)}
                  emphasis
                />
                <ResultCard
                  label="Meta en bolívares"
                  value={formatVes(calculation.exact.ves)}
                  className="sm:col-span-2"
                />
              </div>
            )}

            {/* Comparativa con redondeo a USDT enteros */}
            {roundUpUsdt && (
              <div className="rounded-xl border border-accent-border bg-accent-soft/75 p-4">
                <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent-strong">
                  <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Con redondeo hacia arriba a USDT enteros</span>
                </div>

                {calculation.rounded.isAlreadyWhole ? (
                  <p className="text-sm text-foreground">
                    La operación ya requiere una cantidad entera (
                    <strong className="font-mono tabular-nums">
                      {formatUsdt(calculation.rounded.usdt, 4)}
                    </strong>
                    ). No hay costo adicional ni bolívares sobrantes.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="rounded-lg bg-surface/90 p-2.5">
                        <dt className="text-xs text-muted">USDT enteros</dt>
                        <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-foreground">
                          {formatUsdt(calculation.rounded.usdt, 4)}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-surface/90 p-2.5">
                        <dt className="text-xs text-muted">Total en ARS</dt>
                        <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-foreground">
                          {formatArs(calculation.rounded.ars)}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-surface/90 p-2.5">
                        <dt className="text-xs text-muted">Total en Bs.</dt>
                        <dd className="mt-0.5 font-mono text-base font-bold tabular-nums text-foreground">
                          {formatVes(calculation.rounded.ves)}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-col gap-1 border-t border-accent-border/70 pt-2.5 text-xs text-foreground sm:flex-row sm:items-center sm:justify-between">
                      <span>
                        Costo adicional:{" "}
                        <strong className="font-mono tabular-nums">
                          +{formatArs(calculation.rounded.extraArs)}
                        </strong>
                      </span>
                      <span>
                        Bolívares estimados sobrantes:{" "}
                        <strong className="font-mono tabular-nums">
                          +{formatVes(calculation.rounded.extraVes)}
                        </strong>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs leading-relaxed text-muted">
              Cálculo orientativo sin comisiones de transferencia, red o
              plataforma. Mantiene precisión completa interna y redondea solo al
              mostrar.
            </p>
          </div>
        )}
      </section>
    </form>
  );
}

function ResultCard({
  label,
  value,
  emphasis = false,
  className = "",
}: {
  label: string;
  value: string;
  emphasis?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border p-3.5 ${
        emphasis
          ? "border-border bg-surface-muted/55"
          : "border-border-subtle bg-background"
      } ${className}`}
    >
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={`mt-1 font-mono tabular-nums tracking-tight text-foreground ${
          emphasis ? "text-xl font-bold sm:text-2xl" : "text-base font-semibold"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

