import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateExchange,
  ceilUsdt,
  DEFAULT_RATES,
  formatArs,
  formatUsdt,
  formatVes,
  parseLocalizedNumber,
  validatePositiveInput,
} from "./calculator.ts";

describe("parseLocalizedNumber", () => {
  it("parses Argentine and US decimal separators", () => {
    assert.deepEqual(parseLocalizedNumber("1608,75"), {
      status: "ok",
      value: 1608.75,
    });
    assert.deepEqual(parseLocalizedNumber("1608.75"), {
      status: "ok",
      value: 1608.75,
    });
    assert.deepEqual(parseLocalizedNumber("1005,851"), {
      status: "ok",
      value: 1005.851,
    });
    assert.deepEqual(parseLocalizedNumber("1005.851"), {
      status: "ok",
      value: 1005.851,
    });
  });

  it("parses grouped numbers in both Argentine and US formats", () => {
    assert.deepEqual(parseLocalizedNumber("65.269,32"), {
      status: "ok",
      value: 65269.32,
    });
    assert.deepEqual(parseLocalizedNumber("65,269.32"), {
      status: "ok",
      value: 65269.32,
    });
    assert.deepEqual(parseLocalizedNumber("1.250.000"), {
      status: "ok",
      value: 1250000,
    });
  });

  it("handles empty, zero, negative, and invalid inputs safely", () => {
    assert.deepEqual(parseLocalizedNumber("   "), { status: "empty" });
    assert.deepEqual(parseLocalizedNumber("0"), { status: "ok", value: 0 });
    assert.deepEqual(parseLocalizedNumber("-50,5"), {
      status: "ok",
      value: -50.5,
    });
    assert.deepEqual(parseLocalizedNumber("abc"), { status: "invalid" });
    assert.deepEqual(parseLocalizedNumber("12,,3"), { status: "invalid" });
    assert.deepEqual(parseLocalizedNumber("12.34,56"), { status: "invalid" });
  });
});

describe("calculateExchange acceptance criteria", () => {
  const { buyRateArsPerUsdt: P, sellRateVesPerUsdt: V } = DEFAULT_RATES;

  it("Mode A (send-usd): 60 USDT -> 96.525,00 ARS and 60.351,06 Bs.", () => {
    const result = calculateExchange({
      mode: "send-usd",
      amount: 60,
      buyRateArsPerUsdt: P,
      sellRateVesPerUsdt: V,
    });

    assert.ok(result);
    assert.equal(formatUsdt(result.exact.usdt), "60 USDT");
    assert.equal(formatArs(result.exact.ars), "96.525,00 ARS");
    assert.equal(formatVes(result.exact.ves), "60.351,06 Bs.");
    assert.equal(result.rounded.usdt, 60);
    assert.equal(result.rounded.isAlreadyWhole, true);
    assert.equal(result.rounded.extraArs, 0);
    assert.equal(result.rounded.extraVes, 0);
  });

  it("Mode B (from-ars): 110.000 ARS -> 68,376068 USDT and 68.776,14 Bs.", () => {
    const result = calculateExchange({
      mode: "from-ars",
      amount: 110000,
      buyRateArsPerUsdt: P,
      sellRateVesPerUsdt: V,
    });

    assert.ok(result);
    assert.equal(formatUsdt(result.exact.usdt, 6), "68,376068 USDT");
    assert.equal(formatVes(result.exact.ves), "68.776,14 Bs.");
    assert.equal(result.rounded.usdt, 69);
    assert.equal(result.rounded.isAlreadyWhole, false);
    assert.ok(result.rounded.extraArs > 0);
    assert.ok(result.rounded.extraVes > 0);
  });

  it("Mode C (target-ves): 65.269,32 Bs. -> ~64,889651 USDT and 104.391,23 ARS", () => {
    const result = calculateExchange({
      mode: "target-ves",
      amount: 65269.32,
      buyRateArsPerUsdt: P,
      sellRateVesPerUsdt: V,
    });

    assert.ok(result);
    assert.equal(formatUsdt(result.exact.usdt, 6), "64,889651 USDT");
    assert.equal(formatArs(result.exact.ars), "104.391,23 ARS");
    assert.equal(result.rounded.usdt, 65);
    assert.equal(formatArs(result.rounded.ars), "104.568,75 ARS");
    assert.equal(formatVes(result.rounded.ves), "65.380,32 Bs.");
    assert.ok(result.rounded.usdt >= result.exact.usdt);
  });

  it("never rounds down when reaching a minimum target", () => {
    assert.equal(ceilUsdt(64.000001), 65);
    assert.equal(ceilUsdt(64.889651), 65);
    assert.equal(ceilUsdt(60), 60);
    assert.equal(ceilUsdt(60.00000000000001), 60);
  });

  it("returns null on zero, negative, or non-finite values", () => {
    assert.equal(
      calculateExchange({
        mode: "send-usd",
        amount: 0,
        buyRateArsPerUsdt: P,
        sellRateVesPerUsdt: V,
      }),
      null
    );
    assert.equal(
      calculateExchange({
        mode: "from-ars",
        amount: 1000,
        buyRateArsPerUsdt: 0,
        sellRateVesPerUsdt: V,
      }),
      null
    );
    assert.equal(
      calculateExchange({
        mode: "target-ves",
        amount: 1000,
        buyRateArsPerUsdt: P,
        sellRateVesPerUsdt: -10,
      }),
      null
    );
    assert.equal(
      calculateExchange({
        mode: "send-usd",
        amount: Number.NaN,
        buyRateArsPerUsdt: P,
        sellRateVesPerUsdt: V,
      }),
      null
    );
  });
});

describe("validatePositiveInput", () => {
  it("reports clear Spanish errors for empty, invalid, and non-positive values", () => {
    assert.match(
      validatePositiveInput("", "la cotización de compra").error ?? "",
      /Ingresá/
    );
    assert.match(
      validatePositiveInput("abc", "la cotización de compra").error ?? "",
      /número válido/
    );
    assert.match(
      validatePositiveInput("0", "la cotización de compra").error ?? "",
      /mayor que cero/
    );
    assert.deepEqual(validatePositiveInput("1608,75", "compra"), {
      value: 1608.75,
      error: null,
    });
  });
});

