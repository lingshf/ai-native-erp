// FAMA-76 (D1310 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own two
// tables, exactly the claim sentences of its own `result.claims` — the cost gap first, then the
// full-cost-plus price, then the detail sentence — and none of another value's, the fixed teaching
// paragraph and the selling-and-administrative note; then the task's "Claim 渲染清单" for each of
// the four gap × full-price cells. A negative gap is quoted with its minus sign, as the table shows.
import {
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingFieldText,
  productPricingTeaching,
} from "@erp/core/contracts/product-pricing";
import { ma33Contrasts, ma33ProductPricing, type ProductPricingContrast } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { productPricingEn as en } from "../src/product-pricing/product-pricing-labels-en.ts";
import { productPricingZh as zh } from "../src/product-pricing/product-pricing-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import { claims, fill, open, pricing, shown, type Text } from "./product-pricing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ProductPricingContrast][] = [
  ["sample", ma33ProductPricing],
  ...Object.entries(ma33Contrasts),
];

/** TP as the page echoes it: the input's normalised text. */
const targetPriceOf = ({ inputs }: ProductPricingContrast) =>
  productPricingFieldText("targetPrice", inputs.targetPrice);

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf(contrast: ProductPricingContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const { expected } = contrast;
  const figures = productPricingClaimFigures(expected, targetPriceOf(contrast), format);
  return productPricingClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, VMC to gap; TP is the input. */
const amountsOf = (contrast: ProductPricingContrast) => {
  const { expected: e } = contrast;
  return [
    e.unitVariableCost,
    e.unitFixedOverhead,
    e.unitManufacturingCost,
    e.fullCostPlusPrice,
    e.variableCostPlusPrice,
    targetPriceOf(contrast),
    e.unitTargetProfit,
    e.targetCost,
    e.costGap,
  ].map((amount) => decimalText(amount, "zh"));
};

const teaching = (language: Language) =>
  productPricingTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /转移价格|应当定价|应当降价|应该定价|停产|接受订单|需求弹性|竞争对手|价格歧视|卖不出去|经营/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: ProductPricingContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-76 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables, sentences, teaching and note", async (_name, contrast) => {
    await typed(contrast);
    expect(pricing().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
    expect(shown()).toContain(zh["pp.simplified"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=MA-33", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma33ProductPricing, language));
    expect(shown()).toContain(teaching(language));
    expect(shown()).toContain(t["pp.simplified"]);
  });
});

const aboveTarget = (umc: string, tc: string, gap: string) =>
  `单位制造成本 ${umc} 高于目标成本 ${tc}，要降低 ${gap} 才能达到目标利润。`;
const withinTarget = (umc: string, tc: string) =>
  `单位制造成本 ${umc} 不高于目标成本 ${tc}，按目标价格能达到目标利润。`;
const aboveMarket = (p1: string, tp: string) => `完全成本加成价格 ${p1} 高于目标价格 ${tp}。`;
const notAboveMarket = (p1: string, tp: string) => `完全成本加成价格 ${p1} 不高于目标价格 ${tp}。`;
const detail = (vmc: string, p2: string) => `单位变动成本 ${vmc}，变动成本加成价格 ${p2}。`;
const sampleDetail = detail("100.00", "170.00");

/** gap × full price: all four cells, each with a fixed MA-33 value, and the boundaries. */
const branches: [string, ProductPricingContrast, string[]][] = [
  [
    "aboveTarget × aboveMarket (sample)",
    ma33ProductPricing,
    [aboveTarget("140.00", "131.25", "8.75"), aboveMarket("182.00", "175.00"), sampleDetail],
  ],
  [
    "aboveTarget × notAboveMarket (a)",
    ma33Contrasts.lowerFullMarkup,
    [aboveTarget("140.00", "131.25", "8.75"), notAboveMarket("168.00", "175.00"), sampleDetail],
  ],
  [
    "withinTarget × aboveMarket (b), gap 0.00",
    ma33Contrasts.gapZero,
    [withinTarget("140.00", "140.00"), aboveMarket("182.00", "175.00"), sampleDetail],
  ],
  [
    "withinTarget × notAboveMarket (c), P1 equals TP",
    ma33Contrasts.priceAtTarget,
    [withinTarget("140.00", "140.00"), notAboveMarket("175.00", "175.00"), sampleDetail],
  ],
  [
    "a negative gap is within the target (e)",
    ma33Contrasts.noFixedOverhead,
    [withinTarget("100.00", "131.25"), notAboveMarket("130.00", "175.00"), sampleDetail],
  ],
  [
    "the widest figures keep their digit groups (w1)",
    ma33Contrasts.w1,
    [
      aboveTarget("1,002,999,999.96", "9,999,999.99", "992,999,999.97"),
      aboveMarket("6,017,999,999.76", "9,999,999.99"),
      detail("2,999,999.97", "32,999,999.67"),
    ],
  ],
];

describe("FAMA-76 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-33", [], en);
    expect(claims()).toEqual([
      "The unit manufacturing cost of 140.00 is above the target cost of 131.25, so it must fall by 8.75 to reach the target profit.",
      "The full-cost-plus price of 182.00 is above the target price of 175.00.",
      "Unit variable cost 100.00; variable-cost-plus price 170.00.",
    ]);
  });
});
