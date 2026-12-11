// FAMA-38 (D1086) AC 1–2: FA-20's hand-calculated schedules for all three methods, the interpret
// result's ten keys, contrasts 1–8c cell by cell, contrast 7's listed years and excerpt, and the
// invariants over every contrast and at least 2,000 seeded random inputs.
import { describe, expect, it } from "vitest";
import {
  calculateFixedAssetDepreciation,
  type DepreciationMethod,
  depreciationMethods,
  type FixedAssetDepreciationInputs,
  fixedAssetDepreciationContextResult,
} from "@erp/core/contracts/fixed-asset-depreciation";
import {
  fa20Contrasts,
  fa20FixedAssetDepreciation as fa20,
  fa20ResidualAtCost,
  fa20Widest,
} from "@erp/core/textbook";
import { charges, expectInvariants, ok } from "./fixed-asset-depreciation-support.ts";
import { fixedAssetDepreciationInstructions } from "../../src/application/ai-interpret-scopes/fixed-asset-depreciation.ts";

describe("FA-20 depreciation methods", () => {
  it("matches every cell of the three hand-calculated schedules", () => {
    const result = ok(fa20.inputs);
    for (const method of depreciationMethods)
      expect(JSON.stringify(result.schedules[method])).toBe(JSON.stringify(fa20.schedules[method]));
  });

  it("the interpret result: exactly ten keys in order, rows 1, 2 and 5, the 40,000.00 entry", () => {
    const sample = fixedAssetDepreciationContextResult(ok(fa20.inputs));
    expect(JSON.stringify(sample)).toBe(JSON.stringify(fa20.expected));
    expect(Object.keys(sample)).toHaveLength(10);
  });

  it.each(Object.entries(fa20Contrasts))("matches the %s contrast in every cell", (_, contrast) => {
    const result = ok(contrast.inputs);
    for (const method of depreciationMethods)
      expect(charges(result.schedules[method])).toEqual(contrast.depreciation[method]);
    expect(result).toMatchObject({
      switchYear: contrast.switchYear,
      cappedYear: contrast.cappedYear,
      equalYears: contrast.equalYears,
    });
  });

  it("contrast 1 with straight line selected: years differ by 0.01, so not equal", () => {
    const inputs = { ...fa20Contrasts.rounding.inputs, method: "straightLine" };
    expect(ok(inputs)).toMatchObject({ equalYears: false, switchYear: null, cappedYear: null });
  });

  it("the sample with straight line selected: 19,200.00 every year, so equal", () => {
    expect(ok({ ...fa20.inputs, method: "straightLine" })).toMatchObject({ equalYears: true });
  });

  it("contrast 2: one year, a one-row excerpt", () => {
    const one = fixedAssetDepreciationContextResult(ok(fa20Contrasts.oneYear.inputs));
    expect(one).toMatchObject({ scheduleRows: 1, scheduleExcerpt: [{ year: 1 }] });
  });

  it("contrast 6: a residual value equal to the cost is too large; nothing is calculated", () => {
    expect(calculateFixedAssetDepreciation(fa20ResidualAtCost)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["residualValue"], code: "too_large" }],
    });
  });

  it("contrast 7: the listed years, rows 1, 2 and 50, within 50 ms", () => {
    const started = performance.now();
    const result = ok(fa20Widest.inputs);
    expect(performance.now() - started).toBeLessThan(50);
    for (const method of depreciationMethods)
      for (const [year, amount] of fa20Widest.listedYears[method])
        expect(result.schedules[method][year - 1]?.depreciation).toBe(amount);
    const straight = charges(result.schedules.straightLine);
    expect(straight.filter((amount) => amount !== "20000000.00")).toEqual(["19999999.99"]);
    expect(JSON.stringify(fixedAssetDepreciationContextResult(result))).toBe(
      JSON.stringify(fa20Widest.expected),
    );
  });

  it("contrast 8 with straight line selected: year 1 is 0.00, so no entry", () => {
    expect(ok(fa20Contrasts.cent.inputs).entry).toBeNull();
  });
});

describe("FA-20 invariants", () => {
  const named: [string, FixedAssetDepreciationInputs][] = [
    ["sample", fa20.inputs],
    ...Object.entries(fa20Contrasts).map(([k, c]): [string, FixedAssetDepreciationInputs] => [
      k,
      c.inputs,
    ]),
    ["widest", fa20Widest.inputs],
  ];
  it.each(named)("%s: holds every invariant under each selected method", (_, inputs) => {
    for (const method of depreciationMethods) expectInvariants(inputs, ok({ ...inputs, method }));
  });

  it("2,000 seeded random inputs: n = 1, 2, 3, 50, R = 0, R = C − 0.01 and capped years", () => {
    let seed = 20_270_138;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    const lives = [1, 2, 3, 50];
    const seen = { capped: 0, lastCent: 0, noResidual: 0 };
    for (let i = 0; i < 2_000; i += 1) {
      const cost = 1 + next(i % 4 === 0 ? 2_000_000_000 : 10_000_000);
      const years = i % 2 === 0 ? (lives[i % 8 === 0 ? 3 : next(3)] ?? 1) : 1 + next(50);
      const residual = i % 5 === 0 ? 0 : i % 5 === 1 ? cost - 1 : next(cost);
      const method = depreciationMethods[i % 3] as DepreciationMethod;
      const inputs = {
        cost: (cost / 100).toFixed(2),
        residualValue: (residual / 100).toFixed(2),
        usefulLifeYears: String(years),
        method,
      };
      const result = ok(inputs);
      expectInvariants(inputs, result);
      if (result.cappedYear !== null) seen.capped += 1;
      if (residual === cost - 1) seen.lastCent += 1;
      if (residual === 0) seen.noResidual += 1;
    }
    expect(Object.values(seen).every((count) => count > 0)).toBe(true);
  });
});

// AUDIT-06 (D1154) FA20-1/2/3 and the shared excerpt sentence: the outbound text names each field's
// way out, and the context it describes holds those values for the counterexamples.
describe("FA-20 outbound premises (AUDIT-06)", () => {
  const context = (inputs: FixedAssetDepreciationInputs) =>
    fixedAssetDepreciationContextResult(ok(inputs));

  it("one year: switch year 1, a single excerpt row, equal but nothing to compare", () => {
    const one = context(fa20Contrasts.oneYear.inputs);
    expect([one.switchYear, one.scheduleRows, one.equalYears]).toEqual([1, 1, true]);
    expect(one.scheduleExcerpt).toHaveLength(1);
    expect(context(fa20Contrasts.twoYears.inputs).switchYear).toBe(1);
    expect(context(fa20Contrasts.capped.inputs).cappedYear).toBe(3);
  });

  it("the instruction states each way out", () => {
    const text = fixedAssetDepreciationInstructions;
    expect(text).toContain(
      "When `switchYear` is 1 no year is charged at 2 / n and every year shares the cost less the residual value evenly; otherwise double declining charges",
    );
    expect(text).toContain(
      "when `cappedYear` is null, from `switchYear` the remaining at most two years share the opening amount less the residual value evenly",
    );
    expect(text).toContain("when it is a year, nothing is left to share after it");
    expect(text).toContain(
      "it holds row 1, row 2 and the last row of `scheduleRows` for `method`, without repeats, so it has a single row when `scheduleRows` is 1",
    );
    expect(text).toContain(
      "Say the years are equal only when `equalYears` is true and `scheduleRows` is above 1; with one year make no comparison",
    );
    expect(text).not.toContain("rows 1, 2 and the last");
  });
});
