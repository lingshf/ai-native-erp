// FAMA-83 (D1322) AC 1 and 3: MA-38's hand-calculated sample and contrasts a–g, f′, w1 and w2 in
// all four figures, their order and the claim (each title names the mistake its case catches); a
// fixed witness for each claim value; the exact squares behind f and f′, which show equal yet
// differ; the σp = σL boundary, where one hundredth of the correlation tips the claim; the integer
// square root; the widest rows; and the Claim 渲染清单 row by row in Chinese and English.
import {
  integerSquareRoot,
  type PortfolioRiskInput,
  portfolioRiskRows,
} from "@erp/core/contracts/portfolio-risk";
import {
  portfolioRiskClaims,
  portfolioRiskSpread,
} from "@erp/core/contracts/portfolio-risk-claims";
import {
  ma38Contrasts as contrasts,
  ma38PortfolioRisk as ma38,
  type PortfolioRiskContrast,
  withMa38,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { portfolioRiskUnits as units } from "../../src/contracts/portfolio-risk-fields.ts";
import { claimText, figuresOf } from "../support/portfolio-risk.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: σp is the square root of the variance, below σ̄ but not below σA",
  perfect: "a: ρ = 1 spreads no risk, σp = σ̄",
  opposite: "b: ρ = −1 keeps the cross term's sign, σp 4.00",
  uncorrelated: "c: ρ = 0 drops the cross term, σp = √136",
  onlyA: "d: all in A, wB = 0 and no reduction",
  onlyB: "e: all in B, wB = 100 and no reduction",
  risklessA: "g: a riskless A leaves only B's weighted risk, no reduction",
  shownEqual: "f: σp and σ̄ both show 19.92%, yet σp is exactly lower",
  shownLower: "f′: σp shows A's 12.00%, yet is exactly lower",
  w1: "w1: the widest results, 100.00",
  w2: "w2: the widest correlation, σp falls to 0.00",
};
const cases = [["sample", ma38], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, PortfolioRiskContrast][];

describe("MA-38 portfolio risk", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(ma38.inputs))).toEqual(["status", ...portfolioRiskRows, "claims"]);
    expect(portfolioRiskRows).toEqual([
      "weightB",
      "portfolioReturn",
      "portfolioStdDev",
      "weightedStdDev",
    ]);
  });

  it("ρ `-0` is legal and reads as c", () => {
    expect(figuresOf(withMa38({ correlation: "-0" }))).toEqual(contrasts.uncorrelated.expected);
  });

  it("w1 and w2: every result at most 6 characters", () => {
    for (const { inputs } of [contrasts.w1, contrasts.w2]) {
      const figures = figuresOf(inputs);
      for (const row of portfolioRiskRows) expect(figures[row].length).toBeLessThanOrEqual(6);
    }
    expect(figuresOf(contrasts.w1.inputs).portfolioStdDev).toBe("100.00");
  });

  it("the integer square root is ⌊√n⌋, past 2^53 too", () => {
    const roots = [0n, 1n, 2n, 3n, 4n, 15n, 16n, 17n, 160n, 10n ** 18n, 10n ** 18n - 1n];
    expect(roots.map(integerSquareRoot)).toEqual([
      0n,
      1n,
      1n,
      1n,
      2n,
      3n,
      4n,
      4n,
      12n,
      10n ** 9n,
      10n ** 9n - 1n,
    ]);
    const big = 4n * 10n ** 18n + 12_345n;
    const root = integerSquareRoot(big);
    expect(root * root <= big && (root + 1n) ** 2n > big).toBe(true);
  });
});

describe("MA-38 claim (D1322 ④)", () => {
  it("fixed witnesses cover all three values: the sample, a and b", () => {
    const witnesses = [ma38, contrasts.perfect, contrasts.opposite];
    expect(witnesses.map(({ inputs }) => figuresOf(inputs).claims.diversification)).toEqual([
      "belowWeightedAverage",
      "noReduction",
      "belowLowerAsset",
    ]);
  });

  it("f and f′ are judged on the exact squares, past 2^53, not the shown figures", () => {
    const f = portfolioRiskSpread(units(contrasts.shownEqual.inputs));
    expect([f.variance, 100n * (f.a + f.b) ** 2n]).toEqual([
      39_675_888_000_000_000n,
      39_680_640_000_000_000n,
    ]);
    const fPrime = portfolioRiskSpread(units(contrasts.shownLower.inputs));
    expect([fPrime.variance, 1_200n ** 2n * 10n ** 10n]).toEqual([
      14_388_736_000_000_000n,
      14_400_000_000_000_000n,
    ]);
    expect(f.variance > 2n ** 53n).toBe(true);
  });

  it("σp = σL exactly is not below it; one hundredth of ρ tips it either way", () => {
    // σA 10%, σB 20%, half each, ρ −0.25: the variance is exactly 1%² = σA².
    const at = (correlation: bigint) =>
      portfolioRiskClaims({
        ...units(withMa38({ stdDevA: "10", stdDevB: "20" })),
        correlation,
      }).diversification;
    expect([at(-25n), at(-26n), at(-24n)]).toEqual([
      "belowWeightedAverage",
      "belowLowerAsset",
      "belowWeightedAverage",
    ]);
    const shown = figuresOf(withMa38({ stdDevA: "10", stdDevB: "20", correlation: "-0.25" }));
    expect(shown.portfolioStdDev).toBe("10.00");
  });

  it("noReduction exactly when ρ = 1 or one weighted risk is 0; ρ 0.99 already reduces", () => {
    const claimOf = (change: Partial<PortfolioRiskInput>) =>
      figuresOf(withMa38(change)).claims.diversification;
    expect(claimOf({ correlation: "0.99" })).toBe("belowWeightedAverage");
    expect(claimOf({ stdDevB: "0", correlation: "-1" })).toBe("noReduction");
    expect(claimOf({ weightA: "0", correlation: "-1" })).toBe("noReduction");
    expect(claimOf({ weightA: "100", correlation: "-1" })).toBe("noReduction");
    expect(claimOf({ stdDevA: "20", correlation: "0.99" })).toBe("belowLowerAsset");
  });
});

describe("MA-38 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: PortfolioRiskInput) => [claimText("zh", input), claimText("en", input)];

  it("belowWeightedAverage (sample), after the method sentence", () => {
    expect(both(ma38.inputs)).toEqual([
      [
        "组合预期报酬率 = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%；组合标准差 = √（50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%）= 12.65%；加权平均标准差 = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%。",
        "组合标准差 12.65% 低于加权平均标准差 16.00%，但不低于两种证券中较低的标准差 12.00%，按本页口径组合分散了一部分风险。",
      ],
      [
        "Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%) = 12.65%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%.",
        "The 12.65% portfolio standard deviation is below the 16.00% weighted average but not below 12.00%, the lower of the two, so on this page's basis it spreads part of the risk.",
      ],
    ]);
  });

  it("noReduction (a) and belowLowerAsset (b)", () => {
    expect(both(contrasts.perfect.inputs).map(([, claim]) => claim)).toEqual([
      "组合标准差 16.00% 等于加权平均标准差 16.00%，按本页口径这一组合没有分散风险。",
      "The 16.00% portfolio standard deviation equals the 16.00% weighted average, so on this page's basis the portfolio spreads no risk.",
    ]);
    expect(both(contrasts.opposite.inputs).map(([, claim]) => claim)).toEqual([
      "组合标准差 4.00% 低于两种证券中较低的标准差 12.00%，按本页口径组合的波动比单独持有任一种证券都小。",
      "The 4.00% portfolio standard deviation is below 12.00%, the lower of the two securities', so on this page's basis it varies less than either security alone.",
    ]);
  });

  it("σL is the lower input, B's when B is lower; ρ keeps its minus, `-0` shows none", () => {
    const lowerB = withMa38({ stdDevA: "30", correlation: "-1" });
    expect(claimText("en", lowerB)[1]).toContain("below 20.00%, the lower of the two");
    expect(claimText("en", contrasts.w2.inputs)[0]).toBe(
      "Portfolio return = 50.00% × 100.00% + 50.00% × 100.00% = 100.00%; portfolio standard deviation = √(50.00%² × 100.00%² + 50.00%² × 100.00%² + 2 × 50.00% × 50.00% × -1.00 × 100.00% × 100.00%) = 0.00%; weighted average standard deviation = 50.00% × 100.00% + 50.00% × 100.00% = 100.00%.",
    );
    expect(claimText("zh", withMa38({ correlation: "-0", weightA: "050.0" }))[0]).toContain(
      "2 × 50.00% × 50.00% × 0.00 × 12.00% × 20.00%",
    );
  });
});
