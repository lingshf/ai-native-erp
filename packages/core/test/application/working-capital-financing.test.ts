// FAMA-91 (D1341) AC 1–3: MA-42's calculation on the task book's sample and its contrasts
// (样例 MA-42, 对照用例), each figure as the PO's recompute script (recompute-fama91.py) prints it,
// and the two whole-set rules judged in order.
import { calculateWorkingCapitalFinancing as calculate } from "@erp/core/contracts/working-capital-financing";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf, sample, variant } from "../support/working-capital-financing.ts";

const point = (
  operatingCurrentAssets: string,
  totalAssets: string,
  temporaryDebt: string,
  idleFunds: string,
  ratio: string,
) => ({ operatingCurrentAssets, totalAssets, temporaryDebt, idleFunds, ratio });

describe("MA-42 sample", () => {
  it("shows long-term sources, both points and the claims exactly as the task book", () => {
    expect(calculate(sample)).toEqual({
      status: "calculated",
      longTermSources: "7500000.00",
      trough: point("2000000.00", "7000000.00", "0.00", "500000.00", "1.25"),
      peak: point("5000000.00", "10000000.00", "2500000.00", "0.00", "0.50"),
      claims: { strategy: "conservative", peakBorrowing: "some" },
    });
  });

  it("accepts canonical variants of the same amounts: 5000000.00, 05000000 and blanks", () => {
    const same = variant({ longTermAssets: " 05000000.00 ", equity: "4000000.0" });
    expect(calculate(same)).toEqual(calculate(sample));
  });
});

describe("MA-42 claim witnesses (one per reachable pair)", () => {
  it.each([
    ["a", { equity: "3500000" }, "matching", "some", ["1.00", "0.40"]],
    ["b", { equity: "3000000" }, "aggressive", "some", ["0.75", "0.30"]],
    ["c", { volatileCurrentAssets: "500000" }, "conservative", "none", ["1.25", "1.00"]],
    ["d", { equity: "3500000", volatileCurrentAssets: "0" }, "matching", "none", ["1.00", "1.00"]],
  ] as const)("%s: %s → %s × %s", (_, changes, strategy, peakBorrowing, [trough, peak]) => {
    const figures = figuresOf(variant(changes));
    expect(figures.claims).toEqual({ strategy, peakBorrowing });
    expect([figures.trough.ratio, figures.peak.ratio]).toEqual([trough, peak]);
  });

  it("b: temporary debt funds part of the permanent assets at the trough", () => {
    const { longTermSources, trough, peak } = figuresOf(variant({ equity: "3000000" }));
    expect(longTermSources).toBe("6500000.00");
    expect([trough.temporaryDebt, trough.idleFunds]).toEqual(["500000.00", "0.00"]);
    expect(peak.temporaryDebt).toBe("3500000.00");
  });
});

describe("MA-42 boundaries: claims follow exact values, not the shown 1.00", () => {
  it("e: the peak needs 0.01 of temporary debt while its ratio shows 1.00", () => {
    const { peak, claims } = figuresOf(variant({ volatileCurrentAssets: "500000.01" }));
    expect([peak.temporaryDebt, peak.ratio, claims.peakBorrowing]).toEqual([
      "0.01",
      "1.00",
      "some",
    ]);
  });

  it("z′ and z″: a trough ratio shown as 1.00 is conservative above 1 and aggressive below", () => {
    const above = figuresOf(variant({ equity: "3500000.01" }));
    expect([above.trough.ratio, above.trough.idleFunds, above.claims.strategy]).toEqual([
      "1.00",
      "0.01",
      "conservative",
    ]);
    expect(above.peak.temporaryDebt).toBe("2999999.99");
    const below = figuresOf(variant({ equity: "3499999.99" }));
    expect([below.trough.ratio, below.trough.temporaryDebt, below.claims.strategy]).toEqual([
      "1.00",
      "0.01",
      "aggressive",
    ]);
  });

  it("r: the peak ratio 2.5 ÷ 3.5 rounds once to 0.71", () => {
    const { peak } = figuresOf(variant({ volatileCurrentAssets: "1500000" }));
    expect([peak.ratio, peak.temporaryDebt]).toEqual(["0.71", "1000000.00"]);
  });

  it("g′ and o: sources exactly covering long-term assets give a ratio of 0.00, aggressive", () => {
    const zeroFree = figuresOf(variant({ longTermAssets: "7500000" }));
    const allZero = figuresOf(
      variant({
        longTermAssets: "0",
        equity: "0",
        longTermDebt: "0",
        operatingCurrentLiabilities: "0",
      }),
    );
    for (const { trough, peak, claims } of [zeroFree, allZero]) {
      expect([trough.ratio, peak.ratio, claims.strategy]).toEqual(["0.00", "0.00", "aggressive"]);
      expect([trough.temporaryDebt, peak.temporaryDebt]).toEqual(["2000000.00", "5000000.00"]);
    }
  });

  it("x2′: a trough ratio of exactly 100 is allowed", () => {
    const { trough, peak } = figuresOf(variant({ stableCurrentAssets: "25000" }));
    expect([trough.ratio, trough.idleFunds]).toEqual(["100.00", "2475000.00"]);
    expect([peak.ratio, peak.temporaryDebt]).toEqual(["0.83", "525000.00"]);
  });

  it("w and w2: the widest amounts reach 16 characters grouped", () => {
    const max = "999999999.99";
    const w = figuresOf({
      ...{ longTermAssets: "0", stableCurrentAssets: max, volatileCurrentAssets: max },
      ...{ equity: max, longTermDebt: max, operatingCurrentLiabilities: max },
    });
    expect([w.longTermSources, w.trough.idleFunds, w.trough.ratio]).toEqual([
      "2999999999.97",
      "1999999999.98",
      "3.00",
    ]);
    expect(w.claims).toEqual({ strategy: "conservative", peakBorrowing: "none" });
    const w2 = figuresOf({
      ...{ longTermAssets: max, stableCurrentAssets: max, volatileCurrentAssets: max },
      ...{ equity: max, longTermDebt: "0", operatingCurrentLiabilities: "0" },
    });
    expect([w2.peak.totalAssets, w2.peak.temporaryDebt, w2.trough.ratio]).toEqual([
      "2999999999.97",
      "1999999999.98",
      "0.00",
    ]);
  });
});

describe("MA-42 whole-set rules, in order", () => {
  it.each([
    ["x1", { longTermAssets: "7500000.01" }, ["long_term_assets_not_covered"]],
    ["x2", { stableCurrentAssets: "24999.99" }, ["ratio_over_hundred"]],
    ["x2′", { stableCurrentAssets: "25000" }, []],
    [
      "x1+x2",
      { longTermAssets: "7500000.01", stableCurrentAssets: "0.01" },
      ["long_term_assets_not_covered"],
    ],
  ] as const)("%s → %j", (_, changes, codes) => {
    expect(codesOf(variant(changes))).toEqual(codes);
  });

  it("a broken rule is the issue without a field and nothing else", () => {
    expect(calculate(variant({ longTermAssets: "7500000.01" }))).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "long_term_assets_not_covered" }],
    });
  });
});
