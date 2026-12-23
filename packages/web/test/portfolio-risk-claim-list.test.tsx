// FAMA-83 (D1322 ④, D1253 ②): the task's "Claim 渲染清单" — the method sentence and the exact
// diversification sentence for each of the three values and the boundaries (c: uncorrelated, and
// ρ "-0" read as c; d, e: one security only; g: a riskless A; f, f′: shown equal yet exactly
// different) and the widest figures (w1, w2), in Chinese, and the three values in English. Every
// figure is from the task book's contrasts table (recompute-fama83.py); the correlation keeps its
// ASCII "-" in the method sentence.
import { ma38Contrasts, ma38PortfolioRisk, type PortfolioRiskContrast } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { portfolioRiskEn as en } from "../src/portfolio-risk/portfolio-risk-labels-en.ts";
import { claims, typed } from "./portfolio-risk-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The six inputs, wB, the three results and the lower standard deviation, without "%". */
interface Figures {
  readonly RA: string;
  readonly sA: string;
  readonly RB: string;
  readonly sB: string;
  readonly w: string;
  readonly rho: string;
  readonly wB: string;
  readonly Rp: string;
  readonly sp: string;
  readonly sbar: string;
  readonly sL: string;
}

const method = ({ RA, sA, RB, sB, w, rho, wB, Rp, sp, sbar }: Figures) =>
  `组合预期报酬率 = ${w}% × ${RA}% + ${wB}% × ${RB}% = ${Rp}%；组合标准差 = √（${w}%² × ${sA}%² + ${wB}%² × ${sB}%² + 2 × ${w}% × ${wB}% × ${rho} × ${sA}% × ${sB}%）= ${sp}%；加权平均标准差 = ${w}% × ${sA}% + ${wB}% × ${sB}% = ${sbar}%。`;
const noReduction = ({ sp, sbar }: Figures) =>
  `组合标准差 ${sp}% 等于加权平均标准差 ${sbar}%，按本页口径这一组合没有分散风险。`;
const belowLower = ({ sp, sL }: Figures) =>
  `组合标准差 ${sp}% 低于两种证券中较低的标准差 ${sL}%，按本页口径组合的波动比单独持有任一种证券都小。`;
const belowAverage = ({ sp, sbar, sL }: Figures) =>
  `组合标准差 ${sp}% 低于加权平均标准差 ${sbar}%，但不低于两种证券中较低的标准差 ${sL}%，按本页口径组合分散了一部分风险。`;

const sample: Figures = {
  RA: "10.00",
  sA: "12.00",
  RB: "18.00",
  sB: "20.00",
  w: "50.00",
  rho: "0.20",
  wB: "50.00",
  Rp: "14.00",
  sp: "12.65",
  sbar: "16.00",
  sL: "12.00",
};
const widest = { RA: "100.00", sA: "100.00", RB: "100.00", sB: "100.00", sL: "100.00" };
const figuresOf = {
  sample,
  a: { ...sample, rho: "1.00", sp: "16.00" },
  b: { ...sample, rho: "-1.00", sp: "4.00" },
  c: { ...sample, rho: "0.00", sp: "11.66" },
  d: { ...sample, w: "100.00", wB: "0.00", Rp: "10.00", sp: "12.00", sbar: "12.00" },
  e: { ...sample, w: "0.00", wB: "100.00", Rp: "18.00", sp: "20.00", sbar: "20.00" },
  g: { ...sample, sA: "0.00", sp: "10.00", sbar: "10.00", sL: "0.00" },
  f: { ...sample, w: "1.00", wB: "99.00", rho: "0.99", Rp: "17.92", sp: "19.92", sbar: "19.92" },
  f2: { ...sample, w: "56.00", wB: "44.00", rho: "0.18", Rp: "13.52", sp: "12.00", sbar: "15.52" },
  w1: { ...sample, ...widest, rho: "1.00", Rp: "100.00", sp: "100.00", sbar: "100.00" },
  w2: { ...sample, ...widest, rho: "-1.00", Rp: "100.00", sp: "0.00", sbar: "100.00" },
} satisfies Record<string, Figures>;

type Say = (figures: Figures) => string;
const line = (figures: Figures, claim: Say) => [method(figures), claim(figures)];

/** The three diversification values, each with a fixed MA-38 witness, and the boundaries. */
const branches: [string, PortfolioRiskContrast, string[]][] = [
  ["belowWeightedAverage (sample)", ma38PortfolioRisk, line(figuresOf.sample, belowAverage)],
  ["noReduction (a, ρ 1.00)", ma38Contrasts.perfect, line(figuresOf.a, noReduction)],
  ["belowLowerAsset (b, ρ −1.00)", ma38Contrasts.opposite, line(figuresOf.b, belowLower)],
  ["uncorrelated (c, ρ 0)", ma38Contrasts.uncorrelated, line(figuresOf.c, belowLower)],
  [
    "ρ -0 reads as 0, the same as c",
    { ...ma38Contrasts.uncorrelated, inputs: { ...ma38PortfolioRisk.inputs, correlation: "-0" } },
    line(figuresOf.c, belowLower),
  ],
  ["only A (d, w 100)", ma38Contrasts.onlyA, line(figuresOf.d, noReduction)],
  ["only B (e, w 0)", ma38Contrasts.onlyB, line(figuresOf.e, noReduction)],
  ["a riskless A (g, sA 0)", ma38Contrasts.risklessA, line(figuresOf.g, noReduction)],
  [
    "shown equal, exactly below the average (f, w 1 and ρ 0.99)",
    ma38Contrasts.shownEqual,
    line(figuresOf.f, belowAverage),
  ],
  [
    "shown equal to A's, exactly below it (f′, w 56 and ρ 0.18)",
    ma38Contrasts.shownLower,
    line(figuresOf.f2, belowLower),
  ],
  ["the widest results (w1)", ma38Contrasts.w1, line(figuresOf.w1, noReduction)],
  ["the widest correlation, risk down to 0 (w2)", ma38Contrasts.w2, line(figuresOf.w2, belowLower)],
];

const enMethod = (rho: string, sp: string) =>
  `Portfolio return = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%; portfolio standard deviation = √(50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × ${rho} × 12.00% × 20.00%) = ${sp}%; weighted average standard deviation = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%.`;

describe("FAMA-83 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("writes a negative correlation with the ASCII hyphen it was typed with, never U+2212", async () => {
    await typed(ma38Contrasts.opposite);
    expect(claims()[0]).toContain("× -1.00 ×");
    expect(claims().join("")).not.toContain("−");
  });

  it.each([
    [
      "belowWeightedAverage (sample)",
      ma38PortfolioRisk,
      [
        enMethod("0.20", "12.65"),
        "The 12.65% portfolio standard deviation is below the 16.00% weighted average but not below 12.00%, the lower of the two, so on this page's basis it spreads part of the risk.",
      ],
    ],
    [
      "noReduction (a)",
      ma38Contrasts.perfect,
      [
        enMethod("1.00", "16.00"),
        "The 16.00% portfolio standard deviation equals the 16.00% weighted average, so on this page's basis the portfolio spreads no risk.",
      ],
    ],
    [
      "belowLowerAsset (b)",
      ma38Contrasts.opposite,
      [
        enMethod("-1.00", "4.00"),
        "The 4.00% portfolio standard deviation is below 12.00%, the lower of the two securities', so on this page's basis it varies less than either security alone.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
