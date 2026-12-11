// FAMA-34 (D1059) AC 1–2: FA-16's hand-calculated figures and contrasts 1–10, every key and its
// order; the whole-set refusals of exactly four keys; the interpret excerpt; and the invariants of
// every `ok` result over the contrasts, the limits and at least 2,000 seeded random inputs.
import { describe, expect, it } from "vitest";
import { calculateDebtInvestment } from "@erp/core/contracts/debt-investment";
import {
  calculateFvociDebt,
  type FvociDebtFigures,
  type FvociDebtInputs,
  fvociDebtContextResult,
  fvociDebtSteps,
} from "@erp/core/contracts/fvoci-debt";
import {
  fa16Contrasts,
  fa16FvociDebt as fa16,
  fa16OtherBonds,
  fa16Refusals,
  fa16Widest,
} from "@erp/core/textbook";
import { fvociDebtInstructions } from "../../src/application/ai-interpret-scopes/fvoci-debt.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
const ok = (inputs: FvociDebtInputs): FvociDebtFigures => {
  const result = calculateFvociDebt(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result;
};
const allContrasts = { ...fa16Contrasts, ...fa16OtherBonds };
const finOneKeys = ["period", "opening", "interestIncome", "coupon", "amortisation", "closing"];
const pick = (row: object) => Object.fromEntries(finOneKeys.map((k) => [k, (row as never)[k]]));

/** The balanced, positive lines and the steps in D1059's order. */
function expectEntries(result: FvociDebtFigures) {
  const order = result.entries.map(({ step }) => fvociDebtSteps.indexOf(step));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(new Set(order).size).toBe(order.length);
  for (const { lines } of result.entries) {
    const side = (s: string) =>
      lines.filter((l) => l.side === s).reduce((sum, l) => sum + cents(l.amount), 0n);
    expect(side("debit")).toBe(side("credit"));
    expect(lines.findIndex((l) => l.side === "credit")).toBe(
      lines.filter((l) => l.side === "debit").length,
    );
    for (const { amount } of lines) expect(cents(amount) > 0n).toBe(true);
  }
}

/** Every invariant of D1059 §calculation 5 for one `ok` result. */
function expectInvariants(inputs: FvociDebtInputs, result: FvociDebtFigures) {
  const d = Number(inputs.disposalPeriod);
  const amortised = calculateDebtInvestment(inputs);
  if (amortised.status !== "ok") throw new Error(amortised.status);
  expect(result.scheduleRows).toBe(d);
  expect(result.schedule.map(pick)).toEqual(amortised.schedule.slice(0, d).map(pick));
  const prices = [...inputs.fairValues, inputs.disposalPrice].map(cents);
  let previous = 0n;
  let changes = 0n;
  result.schedule.forEach((row, index) => {
    const accumulated = cents(row.accumulatedOci);
    expect(cents(row.fairValue)).toBe(prices[index]);
    expect(accumulated).toBe(cents(row.fairValue) - cents(row.closing));
    expect(cents(row.closing) + accumulated >= 0n).toBe(true);
    expect(cents(row.fairValueChange)).toBe(accumulated - previous);
    changes += cents(row.fairValueChange);
    previous = accumulated;
  });
  const { disposal } = result;
  const price = cents(inputs.disposalPrice);
  const gain = price - cents(disposal.amortisedCost);
  expect(changes).toBe(previous);
  expect(disposal.period).toBe(d);
  expect(cents(disposal.carryingAmount)).toBe(price);
  expect([cents(disposal.totalGain), cents(disposal.ociReclassified), previous]).toEqual([
    gain,
    gain,
    gain,
  ]);
  const interest = result.schedule.reduce((sum, r) => sum + cents(r.interestIncome), 0n);
  expect(cents(result.totalInterestIncome)).toBe(interest);
  const coupons = cents(result.couponCash) * BigInt(d);
  expect(interest + gain).toBe(coupons + price - cents(result.initialAmount));
  expectEntries(result);
}

describe("FA-16 FVOCI debt investment", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateFvociDebt(fa16.inputs))).toBe(JSON.stringify(fa16.expected));
  });

  it.each(Object.entries(allContrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateFvociDebt(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it.each(Object.entries(fa16Refusals))("%s: exactly four keys, no schedule or entries", (_, c) => {
    const result = calculateFvociDebt(c.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(c.expected));
    expect(Object.keys(result)).toEqual([
      "status",
      "reason",
      "initialAmount",
      "undiscountedCashFlows",
    ]);
    if (result.status === "fieldIssues") throw new Error("field issues");
    expect(JSON.stringify(fvociDebtContextResult(result))).toBe(JSON.stringify(c.expected));
  });

  it("adjacent inputs at both bounds fall on either side of `ok`", () => {
    expect(calculateFvociDebt(fa16OtherBonds.zeroRateOneSale.inputs).status).toBe("ok");
    expect(calculateFvociDebt(fa16Refusals.belowZero.inputs).status).toBe("invalid");
    expect(calculateFvociDebt(fa16OtherBonds.rateAtLimit.inputs).status).toBe("ok");
    expect(calculateFvociDebt(fa16Refusals.justAboveLimit.inputs).status).toBe("invalid");
  });

  it("contrast 10: no period's carrying amount is negative; the sale is contrast 6's", () => {
    const counter = ok(fa16OtherBonds.premiumZeroFairValue.inputs);
    const premium = ok(fa16OtherBonds.premiumNegative.inputs);
    for (const row of counter.schedule)
      expect(cents(row.closing) + cents(row.accumulatedOci) >= 0n).toBe(true);
    expect(counter.disposal).toEqual(premium.disposal);
    expect(counter.entries.slice(-2)).toEqual(premium.entries.slice(-2));
  });

  it("the interpret excerpt: rows 1, 2 and d, then the disposal and the entries", () => {
    const excerpt = fvociDebtContextResult(ok(fa16Contrasts.heldToMaturity.inputs));
    expect(Object.keys(excerpt)).toEqual([
      "status",
      "initialAmount",
      "interestAdjustment",
      "couponCash",
      "effectiveRatePercent",
      "totalInterestIncome",
      "scheduleRows",
      "scheduleExcerpt",
      "disposal",
      "entries",
    ]);
    const rows = fa16Contrasts.heldToMaturity.expected.schedule;
    expect(excerpt).toMatchObject({ scheduleExcerpt: [rows[0], rows[1], rows[4]] });
    const three = fvociDebtContextResult(ok(fa16.inputs));
    expect(three).toMatchObject({ scheduleExcerpt: fa16.expected.schedule });
    const one = fvociDebtContextResult(ok(fa16Contrasts.soldAfterOne.inputs));
    expect(one).toMatchObject({ scheduleExcerpt: [{ period: 1 }], disposal: { period: 1 } });
  });
});

describe("FA-16 invariants", () => {
  it.each([
    ["sample", fa16.inputs],
    ...Object.entries(allContrasts).map(([k, c]): [string, FvociDebtInputs] => [k, c.inputs]),
    ["widest", fa16Widest.inputs],
  ] as [string, FvociDebtInputs][])("%s: holds every invariant", (_, inputs) => {
    expectInvariants(inputs, ok(inputs));
  });

  it("every field at its limit: no overflow, no negative carrying amount", () => {
    const result = ok(fa16Widest.inputs);
    const { firstRow, secondChange, secondAccumulatedOci, lastRow, ...figures } =
      fa16Widest.expected;
    expect(JSON.stringify({ ...result, schedule: undefined })).toBe(
      JSON.stringify({ ...figures, schedule: undefined }),
    );
    expect(result.schedule[0]).toEqual(firstRow);
    expect(result.schedule[1]).toMatchObject({
      fairValueChange: secondChange,
      accumulatedOci: secondAccumulatedOci,
    });
    expect(result.schedule.at(-1)).toEqual(lastRow);
  });

  it("2,000 seeded random inputs, with d = 1, d = n, zero and maximum fair values", () => {
    let seed = 20_261_222;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    const amount = (i: number) =>
      i % 7 === 0 ? "0.00" : i % 11 === 0 ? "999999999.99" : (next(200_000_000) / 100).toFixed(2);
    let checked = 0;
    for (let i = 0; checked < 2_000; i += 1) {
      const face = 1 + next(100_000_000);
      const periods = 1 + next(i % 5 === 0 ? 60 : 8);
      const d = i % 3 === 0 ? periods : i % 3 === 1 ? 1 : 1 + next(periods);
      const inputs: FvociDebtInputs = {
        faceValue: (face / 100).toFixed(2),
        couponRatePercent: (next(2_001) / 100).toFixed(2),
        periods: String(periods),
        price: (Math.max(1, Math.floor((face * (60 + next(60))) / 100)) / 100).toFixed(2),
        transactionCosts: (next(10_000) / 100).toFixed(2),
        disposalPeriod: String(d),
        fairValues: Array.from({ length: d - 1 }, (_, j) => amount(i + j)),
        disposalPrice: amount(i + d),
      };
      const result = calculateFvociDebt(inputs);
      if (result.status !== "ok") continue;
      expectInvariants(inputs, result);
      checked += 1;
    }
  });
});

// AUDIT-11 (D1160, FA16-2): a zero OCI balance at disposal has no reclassification entry to name.
describe("FA-16 disposal instruction (AUDIT-11)", () => {
  const ZERO_OCI =
    "When `ociReclassified` is 0.00, say: At disposal, the accumulated OCI balance is zero, so there is no reclassification entry; otherwise `ociReclassified` moves to investment income, and a negative amount reverses that entry.";

  it("tells Copilot what to say when nothing is reclassified, and nothing unconditional", () => {
    expect(fvociDebtInstructions).toContain(
      "From `disposal`, quote `carryingAmount` as the price and `totalGain` as price minus `amortisedCost`, independent of earlier fair values.",
    );
    expect(fvociDebtInstructions).toContain(ZERO_OCI);
    expect(fvociDebtInstructions).not.toContain("`ociReclassified` moved to investment income");
  });

  it("covers both branches: 0.00 at maturity or at amortised cost, otherwise either sign", () => {
    const reclassified = (inputs: FvociDebtInputs) => ok(inputs).disposal.ociReclassified;
    expect(reclassified(fa16Contrasts.heldToMaturity.inputs)).toBe("0.00");
    expect(reclassified(fa16Contrasts.atAmortisedCost.inputs)).toBe("0.00");
    expect(reclassified(fa16.inputs)).not.toBe("0.00");
    const soldBelow = { ...fa16Contrasts.soldAfterOne.inputs, disposalPrice: "1040000.00" };
    expect(reclassified(soldBelow)).toBe("-953.19");
  });
});
