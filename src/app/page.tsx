import { ExchangeCalculator } from "@/components/exchange-calculator";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-5 space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Fase 1 · Calculadora personal
        </p>
        <h1
          id="calculator-title"
          className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
        >
          Calculadora ARS · USDT · Bolívares
        </h1>
        <p className="text-sm text-muted">
          Ingresá tus cotizaciones de referencia y el monto que conocés para
          estimar la conversión al instante.
        </p>
      </header>

      <ExchangeCalculator />
    </main>
  );
}
