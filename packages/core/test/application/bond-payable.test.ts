// FAMA-37 (D1077) AC 1–2: FA-19's hand-calculated figures and contrasts 1–12, every key and its
// order; rows 3–5 checked against FIN-1's own functions; the refusal of exactly five keys; the
// interpret excerpt; and the invariants of every `ok` result over the contrasts, the limits and at
// least 2,000 seeded random inputs, each schedule equal row by row to FIN-1's `debtSchedule`.
import { describe, expect, it } from "vitest";
import {
  type BondPayableInputs,
  bondPayableClaims,
  bondPayableContextResult,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";
import {
  fa19BondPayable as fa19,
  fa19Contrasts,
  fa19LateConversion,
  fa19Limits,
  fa19Refusals,
  fa19Smallest,
} from "@erp/core/textbook";
import {
  bondPayableClaimsInstruction,
  bondPayableInstructions,
} from "../../src/application/ai-interpret-scopes/bond-payable.ts";
import { expectInvariants, finOneSchedule, ok } from "./bond-payable-support.ts";

describe("FA-19 convertible bond (issuer)", () => {
  it("matches every hand-calculated figure, exactly two rows and four entries, keys in order", () => {
    const result = calculateBondPayable(fa19.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa19.expected));
    expect(ok(fa19.inputs).schedule).toHaveLength(2);
    expect(ok(fa19.inputs).entries).toHaveLength(4);
  });

  it("rows 3–5 only as a reference from FIN-1's functions; row 5 closes at the face", () => {
    const rows = finOneSchedule(fa19.inputs);
    expect(rows.slice(2)).toEqual([
      {
        period: 3,
        opening: "91830.26",
        interestExpense: "4591.51",
        coupon: "2000.00",
        amortisation: "2591.51",
        closing: "94421.77",
      },
      {
        period: 4,
        opening: "94421.77",
        interestExpense: "4721.09",
        coupon: "2000.00",
        amortisation: "2721.09",
        closing: "97142.86",
      },
      {
        period: 5,
        opening: "97142.86",
        interestExpense: "4857.14",
        coupon: "2000.00",
        amortisation: "2857.14",
        closing: "100000.00",
      },
    ]);
    expect(rows[4]?.closing).toBe(fa19.inputs.faceValue);
  });

  it.each(Object.entries(fa19Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateBondPayable(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("contrast 3: later expenses 4,319.19, 4,535.15 and 4,761.90 by FIN-1's schedule", () => {
    const later = finOneSchedule(fa19Contrasts.zeroCoupon.inputs).slice(2);
    expect(later.map((row) => row.interestExpense)).toEqual(["4319.19", "4535.15", "4761.90"]);
  });
});

describe("FA-19 refusals, limits and the interpret excerpt", () => {
  it.each(Object.entries(fa19Refusals))("refuses %s with exactly five keys", (_, refusal) => {
    const result = calculateBondPayable(refusal.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(refusal.expected));
    if (result.status === "fieldIssues") throw new Error("field issues");
    expect(JSON.stringify(bondPayableContextResult(result))).toBe(JSON.stringify(refusal.expected));
  });

  it("contrast 11: converting after the last period is a field issue", () => {
    expect(calculateBondPayable(fa19LateConversion)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["conversionPeriod"], code: "too_large" }],
    });
  });

  it("contrast 12: only the issue and conversion entries, no empty entry", () => {
    expect(JSON.stringify(calculateBondPayable(fa19Smallest.inputs))).toBe(
      JSON.stringify(fa19Smallest.expected),
    );
    expect(ok(fa19Smallest.inputs).entries.map((e) => e.step)).toEqual(["issue", "conversion"]);
  });

  it.each(Object.entries(fa19Limits))(
    "contrast %s: head, checked rows and entry steps",
    (_, limit) => {
      const started = performance.now();
      const result = ok(limit.inputs);
      expect(performance.now() - started).toBeLessThan(50);
      const { schedule, entries, ...head } = result;
      expect(JSON.stringify(head)).toBe(JSON.stringify(limit.head));
      for (const row of limit.rows) expect(schedule[row.period - 1]).toEqual(row);
      expect(entries.map((e) => e.step)).toEqual(limit.entrySteps);
    },
  );

  it("the interpret excerpt: 15 keys, rows 1, 2 and c of six keys, the conversion entry", () => {
    const sample = bondPayableContextResult(ok(fa19.inputs));
    const e = fa19.expected;
    const conversion = e.entries.find((entry) => entry.step === "conversion");
    expect(JSON.stringify(sample)).toBe(
      JSON.stringify({
        status: e.status,
        liabilityComponent: e.liabilityComponent,
        equityComponent: e.equityComponent,
        interestAdjustment: e.interestAdjustment,
        couponCash: e.couponCash,
        marketRatePercent: e.marketRatePercent,
        conversionPeriod: e.conversionPeriod,
        scheduleRows: e.scheduleRows,
        scheduleExcerpt: e.schedule,
        totalInterestExpense: e.totalInterestExpense,
        carryingAtConversion: e.carryingAtConversion,
        interestAdjustmentAtConversion: e.interestAdjustmentAtConversion,
        shareCapital: e.shareCapital,
        capitalReserve: e.capitalReserve,
        conversionEntry: conversion?.lines,
      }),
    );
    expect(Object.keys(sample)).toHaveLength(15);
    const one = bondPayableContextResult(ok(fa19Contrasts.onePeriod.inputs));
    expect(one).toMatchObject({ scheduleRows: 1, scheduleExcerpt: [{ period: 1 }] });
    const widest = bondPayableContextResult(ok(fa19Limits.widest.inputs));
    expect(widest).toMatchObject({ scheduleRows: 60 });
    if (widest.status !== "ok") throw new Error(widest.status);
    expect(widest.scheduleExcerpt.map((row) => row.period)).toEqual([1, 2, 60]);
  });
});

describe("FA-19 invariants", () => {
  it.each([
    ["sample", fa19.inputs],
    ...Object.entries(fa19Contrasts).map(([k, c]): [string, BondPayableInputs] => [k, c.inputs]),
    ["smallest", fa19Smallest.inputs],
    ...Object.entries(fa19Limits).map(([k, c]): [string, BondPayableInputs] => [k, c.inputs]),
  ] as [string, BondPayableInputs][])("%s: holds every invariant", (_, inputs) => {
    expectInvariants(inputs, ok(inputs));
  });

  it("2,000 seeded random inputs: n = 1, c = 1, c = n, zero coupon, coupon = and > market, refusals", () => {
    let seed = 20_270_119;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    const reasons = new Set<string>();
    let checked = 0;
    for (let i = 0; checked < 2_000; i += 1) {
      const face = 1 + next(100_000_000);
      const periods = i % 7 === 0 ? 1 : 1 + next(i % 5 === 0 ? 60 : 10);
      const market = 1 + next(2_000);
      const coupon = i % 6 === 0 ? 0 : i % 6 === 1 ? market : next(2_001);
      const c = i % 3 === 0 ? 1 : i % 3 === 1 ? periods : 1 + next(periods);
      const inputs = {
        faceValue: (face / 100).toFixed(2),
        couponRatePercent: (coupon / 100).toFixed(2),
        periods: String(periods),
        marketRatePercent: (market / 100).toFixed(2),
        proceeds: (Math.max(1, Math.floor((face * (60 + next(80))) / 100)) / 100).toFixed(2),
        conversionPeriod: String(c),
        shareCapital: (Math.max(1, Math.floor((face * next(130)) / 100)) / 100).toFixed(2),
      };
      const result = calculateBondPayable(inputs);
      if (result.status === "invalid") reasons.add(result.reason);
      if (result.status !== "ok") continue;
      expectInvariants(inputs, result);
      checked += 1;
    }
    expect([...reasons].sort()).toEqual(["equity_not_positive", "share_capital_exceeds"]);
  });
});

describe("FA-19 claims (AUDIT-03, D1145)", () => {
  const refused = (inputs: BondPayableInputs) => {
    const result = calculateBondPayable(inputs);
    if (result.status !== "invalid") throw new Error(JSON.stringify(result));
    return result;
  };
  const instructionFor = (inputs: BondPayableInputs) =>
    bondPayableClaimsInstruction(bondPayableContextResult(ok(inputs)));

  it("puts each interest adjustment on the side of its sign, or on none at 0", () => {
    const sides = (inputs: BondPayableInputs) => {
      const { interestAdjustment, interestAdjustmentAtConversion } = bondPayableClaims(ok(inputs));
      return [interestAdjustment, interestAdjustmentAtConversion];
    };
    expect(sides(fa19.inputs)).toEqual(["debit", "debit"]);
    expect(sides(fa19Contrasts.premium.inputs)).toEqual(["credit", "credit"]);
    expect(sides(fa19Contrasts.couponAtMarket.inputs)).toEqual(["none", "none"]);
    expect(sides(fa19Contrasts.atMaturity.inputs)).toEqual(["debit", "none"]);
  });

  it("reads the equity component's sign on a split and on a refusal", () => {
    expect(bondPayableClaims(ok(fa19.inputs)).equity).toBe("positive");
    expect(bondPayableClaims(refused(fa19Refusals.noEquity.inputs)).equity).toBe("zero");
    expect(bondPayableClaims(refused(fa19Refusals.splitFails.inputs)).equity).toBe("negative");
  });

  it("states each side in the instruction, carried out on the other side at conversion", () => {
    const amortises =
      "Each period's difference between the interest expense and the coupon amortises it.";
    expect(instructionFor(fa19.inputs)).toContain(
      `The initial \`interestAdjustment\` is a debit. ${amortises} At conversion the remaining \`interestAdjustmentAtConversion\` is credited out.`,
    );
    expect(instructionFor(fa19Contrasts.premium.inputs)).toContain(
      `is a credit: the liability is above the face. ${amortises} At conversion the remaining \`interestAdjustmentAtConversion\` is debited out.`,
    );
    expect(instructionFor(fa19Contrasts.couponAtMarket.inputs)).toContain(
      "There is no initial interest adjustment: the liability equals the face. There is nothing to amortise. At conversion no interest adjustment remains.",
    );
    // Amortised to 0 by conversion: the same neutral sentence, after a debit at issue.
    expect(instructionFor(fa19Contrasts.atMaturity.inputs)).toContain(
      `The initial \`interestAdjustment\` is a debit. ${amortises} At conversion no interest adjustment remains.`,
    );
    for (const inputs of [fa19Contrasts.couponAtMarket.inputs, fa19Contrasts.atMaturity.inputs])
      expect(instructionFor(inputs)).not.toContain("amortised");
    // AUDIT-06 (D1154) FA19-3: the fixed text no longer amortises an adjustment that may not exist.
    expect(bondPayableInstructions).not.toContain("the difference amortises");
    expect(bondPayableInstructions).toContain("not the coupon; name its side only as listed");
  });

  it("calls only a zero equity component an ordinary bond, and adds nothing for share capital", () => {
    const refusal = (inputs: BondPayableInputs) => bondPayableClaimsInstruction(refused(inputs));
    expect(refusal(fa19Refusals.noEquity.inputs)).toContain("like an ordinary bond");
    const splitFails = refusal(fa19Refusals.splitFails.inputs);
    expect(splitFails).toContain("the split fails");
    expect(splitFails).toContain("without calling it an ordinary bond");
    expect(refusal(fa19Refusals.shareCapitalExceeds.inputs)).toBe("");
  });
});
