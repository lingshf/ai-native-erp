// FAMA-71 (D1285 ④, S63 rules 27, 31): every contrast typed into the page shows its own valuation
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" for each of the nine pricing ×
// decision branches. D below the price is said in words too, not by colour or the minus sign alone.
import {
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationFieldText,
  bondValuationTeaching,
} from "@erp/core/contracts/bond-valuation";
import { type BondValuationContrast, ma30BondValuation, ma30Contrasts } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bondValuationEn as en } from "../src/bond-valuation/bond-valuation-labels-en.ts";
import { bondValuationZh as zh } from "../src/bond-valuation/bond-valuation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { claims, fill, open, shown, type Text, valuation } from "./bond-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, BondValuationContrast][] = [
  ["sample", ma30BondValuation],
  ...Object.entries(ma30Contrasts),
];

/** M and P as the page echoes them: the inputs' normalised texts. */
const echoed = ({ faceValue, price }: BondValuationContrast["inputs"]) => ({
  faceValue: bondValuationFieldText("faceValue", faceValue),
  price: bondValuationFieldText("price", price),
});

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: BondValuationContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = bondValuationClaimFigures(expected, echoed(inputs), format);
  return bondValuationClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, I to D; P is the input. */
const amountsOf = ({ inputs, expected }: BondValuationContrast) =>
  [
    expected.annualInterest,
    expected.interestPresentValue,
    expected.principalPresentValue,
    expected.bondValue,
    echoed(inputs).price,
    expected.valueLessPrice,
  ].map((amount) => decimalText(amount, "zh"));

const teaching = (language: Language) =>
  bondValuationTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /到期收益率|半年付息|到期一次还本付息|股票价值|利率风险|久期|信用评级|所以不值得|所以值得|交易费用|税收/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: BondValuationContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-71 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(valuation().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=MA-30", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma30BondValuation, language));
    expect(shown()).toContain(teaching(language));
  });
});

const premium = (v: string) => `债券价值 ${v} 高于面值 1,000.00，按溢价估值。`;
const par = "债券价值 1,000.00 等于面值 1,000.00，按平价估值。";
const discount = (v: string) => `债券价值 ${v} 低于面值 1,000.00，按折价估值。`;
const worth = (p: string, d: string) => `债券价值比市场价格 ${p} 高 ${d}，按本页口径值得购买。`;
const notWorth = (p: string, d: string) =>
  `债券价值比市场价格 ${p} 低 ${d}，按本页口径不值得购买。`;
const equal = (p: string) => `债券价值等于市场价格 ${p}，按本页口径买与不买无差别。`;

/** pricing × decision: all nine branches, each with a fixed MA-30 value (task "分支格"). */
const branches: [string, BondValuationContrast, string[]][] = [
  [
    "premium × worth (d)",
    ma30Contrasts.noDiscount,
    [premium("1,400.00"), worth("920.00", "480.00")],
  ],
  [
    "premium × notWorth (b)",
    ma30Contrasts.premium,
    [premium("1,084.25"), notWorth("1,100.00", "15.75")],
  ],
  ["premium × equal", ma30Contrasts.premiumEqual, [premium("1,084.25"), equal("1,084.25")]],
  ["par × worth (a)", ma30Contrasts.par, [par, worth("920.00", "80.00")]],
  ["par × notWorth", ma30Contrasts.parNotWorth, [par, notWorth("1,100.00", "100.00")]],
  ["par × equal (h)", ma30Contrasts.parEqual, [par, equal("1,000.00")]],
  ["discount × worth (sample)", ma30BondValuation, [discount("924.18"), worth("920.00", "4.18")]],
  [
    "discount × notWorth (p1), D unsigned",
    ma30Contrasts.abovePar,
    [discount("924.18"), notWorth("1,200.00", "275.82")],
  ],
  ["discount × equal (c)", ma30Contrasts.equalPrice, [discount("924.18"), equal("924.18")]],
];

describe("FAMA-71 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-30", [], en);
    expect(claims()).toEqual([
      "The bond's value of 924.18 is below its face value of 1,000.00, so it is valued at a discount.",
      "The value is 4.18 above the market price of 920.00, so on this page's basis the bond is worth buying.",
    ]);
  });
});
