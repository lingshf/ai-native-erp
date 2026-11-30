import { describe, expect, it } from "vitest";
import {
  convertLines,
  convertToAccounting,
  type FxConversion,
  type FxRateVersion,
  parseRate,
  selectRate,
} from "../../src/domain/fx.ts";

const USD_TO_EUR: FxConversion = {
  rateE8: 91_234_567n,
  factor: 1n,
  transactionScale: 2,
  accountingScale: 2,
};
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function converted(amountMinor: bigint, conversion = USD_TO_EUR) {
  const result = convertToAccounting(amountMinor, conversion);
  if (!result.ok) throw new Error(`expected an amount, got ${result.issue}`);
  return result.amountMinor;
}

const issueOf = (result: { ok: boolean; issue?: string }) => (result.ok ? "ok" : result.issue);

describe("parseRate", () => {
  it("parses up to 8 decimals into rate × 10^8", () => {
    expect(parseRate("0.91234567")).toEqual({ ok: true, rateE8: 91_234_567n });
    expect(parseRate("1")).toEqual({ ok: true, rateE8: 100_000_000n });
    expect(parseRate("7.5")).toEqual({ ok: true, rateE8: 750_000_000n });
  });

  it("rejects 9 decimals, zero, negative and non-numeric text", () => {
    expect(issueOf(parseRate("0.912345678"))).toBe("rate_too_precise");
    expect(issueOf(parseRate("0"))).toBe("rate_not_positive");
    expect(issueOf(parseRate("0.00000000"))).toBe("rate_not_positive");
    expect(issueOf(parseRate("-0.9"))).toBe("rate_not_positive");
    expect(issueOf(parseRate("abc"))).toBe("rate_invalid");
    expect(issueOf(parseRate("1e3"))).toBe("rate_invalid");
    expect(issueOf(parseRate(""))).toBe("rate_invalid");
  });

  it("reports an overflowing rate", () => {
    expect(issueOf(parseRate("999999999999"))).toBe("overflow");
  });
});

describe("convertToAccounting", () => {
  it("example 2: 10,000 JPY at 0.61234567 per 100 is 6123 EUR cents", () => {
    const jpy = { rateE8: 61_234_567n, factor: 100n, transactionScale: 0, accountingScale: 2 };
    expect(converted(10_000n, jpy)).toBe(6123n);
  });

  it("is symmetric for negatives and rounds half away from zero", () => {
    for (const amount of [1n, 37n, 100_000n, 20_000n, 123_457n]) {
      expect(converted(-amount)).toBe(-converted(amount));
    }
    const half = { rateE8: 50_000_000n, factor: 1n, transactionScale: 2, accountingScale: 2 };
    expect(converted(1n, half)).toBe(1n);
    expect(converted(-1n, half)).toBe(-1n);
    expect(converted(3n, half)).toBe(2n);
    expect(converted(-3n, half)).toBe(-2n);
  });

  it("rejects factor 3, scale 5 and a non-positive rate", () => {
    expect(issueOf(convertToAccounting(1n, { ...USD_TO_EUR, factor: 3n }))).toBe("factor_invalid");
    expect(issueOf(convertToAccounting(1n, { ...USD_TO_EUR, transactionScale: 5 }))).toBe(
      "scale_invalid",
    );
    expect(issueOf(convertToAccounting(1n, { ...USD_TO_EUR, accountingScale: 5 }))).toBe(
      "scale_invalid",
    );
    expect(issueOf(convertToAccounting(1n, { ...USD_TO_EUR, rateE8: 0n }))).toBe(
      "rate_not_positive",
    );
    expect(issueOf(convertToAccounting(1n, { ...USD_TO_EUR, rateE8: -1n }))).toBe(
      "rate_not_positive",
    );
  });

  it("returns overflow instead of throwing", () => {
    const doubling = { ...USD_TO_EUR, rateE8: 200_000_000n };
    expect(issueOf(convertToAccounting(MAX_SAFE, doubling))).toBe("overflow");
    expect(issueOf(convertToAccounting(-MAX_SAFE, doubling))).toBe("overflow");
  });
});

describe("convertLines", () => {
  it("example 1: converts per component and totals the lines, not the document", () => {
    const line = { netMinor: 100_000n, deductibleTaxMinor: 20_000n, expenseTaxMinor: 0n };
    expect(convertLines([line], USD_TO_EUR)).toEqual({
      ok: true,
      lines: [
        {
          netMinor: 91_235n,
          deductibleTaxMinor: 18_247n,
          expenseTaxMinor: 0n,
          totalMinor: 109_482n,
        },
      ],
      totalMinor: 109_482n,
    });
    expect(converted(120_000n)).toBe(109_481n);
  });

  it("returns the first issue or an overflowing total", () => {
    const line = { netMinor: 1n, deductibleTaxMinor: 0n, expenseTaxMinor: 0n };
    expect(issueOf(convertLines([line], { ...USD_TO_EUR, factor: 3n }))).toBe("factor_invalid");
    const big = { netMinor: MAX_SAFE, deductibleTaxMinor: 0n, expenseTaxMinor: 0n };
    const identity = { ...USD_TO_EUR, rateE8: 100_000_000n };
    expect(issueOf(convertLines([big, big], identity))).toBe("overflow");
  });
});

describe("selectRate", () => {
  const rate = (overrides: Partial<FxRateVersion>): FxRateVersion => ({
    type: "spot",
    currency: "USD",
    effectiveDate: "2026-07-01",
    version: 1,
    rateE8: 91_234_567n,
    factor: 1n,
    ...overrides,
  });
  const first = rate({});
  const corrected = rate({ version: 2, rateE8: 91_000_000n });
  const query = { type: "spot", currency: "USD" } as const;

  it("§4.4: the 07-03 invoice takes version 1, the 07-06 invoice the 07-05 correction", () => {
    const onJuly3 = selectRate([first], { ...query, businessDate: "2026-07-03" });
    const onJuly6 = selectRate([first, corrected], { ...query, businessDate: "2026-07-06" });
    expect(onJuly3).toEqual({ ok: true, rate: first });
    expect(onJuly6).toEqual({ ok: true, rate: corrected });
  });

  it("takes the latest effective date not after the business date", () => {
    const later = rate({ effectiveDate: "2026-07-10", version: 1 });
    const rates = [later, corrected, first];
    expect(selectRate(rates, { ...query, businessDate: "2026-07-09" })).toEqual({
      ok: true,
      rate: corrected,
    });
    expect(selectRate(rates, { ...query, businessDate: "2026-07-10" })).toEqual({
      ok: true,
      rate: later,
    });
  });

  it("is missing before every effective date and ignores other types and currencies", () => {
    const others = [rate({ type: "closing" }), rate({ currency: "JPY" })];
    const missing = { ok: false, issue: "missing" };
    expect(selectRate([first], { ...query, businessDate: "2026-06-30" })).toEqual(missing);
    expect(selectRate(others, { ...query, businessDate: "2026-07-03" })).toEqual(missing);
  });
});
