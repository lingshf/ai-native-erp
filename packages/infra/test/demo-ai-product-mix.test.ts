import type { AiInterpretContext } from "@erp/core/application";
import { calculateProductMix } from "@erp/core/application";
import { ma12Contrasts, ma12ProductMix as ma12 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoProductMix } from "../src/demo-ai-product-mix.ts";
import { productMixExactCapacity } from "../../core/test/support/audit-08-inputs.ts";
import {
  productMixZeroAndNegative,
  productMixZeroOnly,
} from "../../core/test/support/audit-12-inputs.ts";

// FAMA-24 (D993) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma12.inputs) =>
  demoProductMix({ result: calculateProductMix(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "productMix",
  teaching,
  language,
  inputs: ma12.inputs,
  result: calculateProductMix(ma12.inputs),
});

describe("demoProductMix", () => {
  it("quotes 22000.00, 10000.00, 20.00 and 5000.00 and ranks by the hour, in both languages", () => {
    const { zh, en } = answer(ma12.inputs);
    for (const { text } of [zh, en])
      for (const figure of ["22000.00", "10000.00", "20.00", "5000.00"])
        expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("按单位约束资源边际贡献（而非单位边际贡献）");
    expect(zh.text).toContain("C 插线板 500、A 台灯 240、B 风扇 0");
    expect(zh.text).toContain("约 20.00 元（近似），多一小时实际增加 0.00 元");
    expect(en.text).toContain("not by unit contribution");
    expect(en.text).toContain("about 20.00 an hour (an approximation)");
    expect(zh.text).not.toContain("不一定最优");
  });

  it("says the product whose contribution is not positive is not produced", () => {
    const { zh, en } = answer(ma12Contrasts.negativeMargin.inputs);
    expect(zh.text).toContain("单位边际贡献不为正、不生产的产品：D 小夜灯。");
    expect(en.text).toContain("Not produced, as the unit contribution is not positive: D 小夜灯.");
    expect(zh.text).not.toContain("负贡献");
  });

  it("says none is ranked when no unit contribution is positive, the omission never a subject", () => {
    const products = Array.from({ length: 8 }, (_item, at) => ({
      ...(ma12.inputs.products[0] as (typeof ma12.inputs.products)[number]),
      label: `${"产".repeat(38)}${at}号`,
      unitVariableCost: "120.00",
    }));
    const { zh, en } = answer({ ...ma12.inputs, products });
    expect(zh.text).toContain("没有单位边际贡献为正的产品，不排序、不生产；总边际贡献 0.00 元");
    expect(zh.text).toContain("闲置产能 1000.00 小时");
    expect(zh.text).toContain("单位边际贡献不为正、不生产的产品：");
    expect(zh.text).toContain("再多一小时实际增加 0.00 元。");
    expect(en.text).toContain("No product has a positive unit contribution, so none is ranked");
    expect(en.text).toContain("idle 1000.00 hours");
    expect(en.text).toMatch(/Not produced, as the unit contribution is not positive: [^.]+more/u);
    for (const { text } of [zh, en]) {
      expect(text).not.toMatch(/[：:]\s*[；;]/u);
      expect(text).not.toMatch(/需求已全部满足|demand met/u);
    }
  });

  it("writes -2.00 and says the ranking is not always optimal when the contrast is better", () => {
    const { zh, en } = answer(ma12Contrasts.rankingNotOptimal.inputs);
    expect(zh.text).toContain("差额 -2.00 元");
    expect(zh.text).toContain("整数产量下按资源排序不一定最优");
    expect(en.text).toContain("the difference is -2.00");
    expect(en.text).toContain("the ranking is not always optimal");
  });

  it("says every product with a positive contribution is met when there is no next product", () => {
    const { zh, en } = answer(ma12Contrasts.allMetWithNegative.inputs);
    expect(zh.text).toContain("正边际贡献的产品需求已全部满足");
    expect(zh.text).not.toContain("有边际贡献的产品");
    expect(zh.text).toContain("单位边际贡献不为正、不生产的产品：D 小夜灯");
    expect(zh.text).not.toContain("全部需求已满足");
    expect(en.text).toContain("Every product with a positive contribution has its demand met");
  });

  it("explains the constrained resource and the approximation only in teaching mode", () => {
    const taught = demoInterpretAnswer(context(true));
    expect(taught).toContain("会计原理");
    expect(taught).toContain("约束资源");
    expect(taught).toContain("单位约束资源边际贡献");
    expect(taught).toContain("连续近似");
    expect(demoInterpretAnswer(context(true, "en"))).toContain("continuous approximation");
    const plain = demoInterpretAnswer(context(false));
    expect(plain).not.toContain("会计原理");
    expect(plain).toContain("22000.00");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...ma12.inputs, products: [] });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("22000.00");
  });

  // AUDIT-02 (D1144): the contrast sentence follows `productMixClaims(...).rankingNotOptimal`.
  it.each([
    ["ranking by the unit earns more", ma12Contrasts.rankingNotOptimal.inputs, true],
    ["ranking by the hour earns more", ma12.inputs, false],
    ["both rankings earn the same", ma12Contrasts.approximationNotIncrement.inputs, false],
  ] as const)("says the ranking is not always optimal only when %s", (_, inputs, said) => {
    const { zh, en } = answer(inputs);
    expect(zh.text.includes("整数产量下按资源排序不一定最优")).toBe(said);
    expect(en.text.includes("the ranking is not always optimal")).toBe(said);
  });
});

// AUDIT-08 (D1158 ⑤): with every demand met the resource limits nothing, only that sentence.
describe("demoProductMix with every demand met (AUDIT-08)", () => {
  const limitsNothing = { zh: "产能没有限制产量，排序不改变产量", en: "capacity limits nothing" };

  it("says the ranking changes no quantity, idle hours or none", () => {
    for (const inputs of [ma12Contrasts.allDemandMet.inputs, productMixExactCapacity]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain(limitsNothing.zh);
      expect(en.text).toContain(limitsNothing.en);
      expect(zh.text).not.toContain("从高到低排序生产");
    }
  });

  it("keeps ranking from high to low while the resource limits the plan", () => {
    const { zh, en } = answer(ma12.inputs);
    expect(zh.text).toContain("从高到低排序生产");
    expect(en.text).not.toContain(limitsNothing.en);
  });
});

// AUDIT-12 (D1161) MA12-2: after the not-produced sentence, a zero unit contribution is explained.
describe("demoProductMix with a zero unit contribution (AUDIT-12)", () => {
  it("says producing them changes no profit when every such product earns exactly zero", () => {
    const { zh, en } = answer(productMixZeroOnly);
    expect(zh.text).toContain("D 小夜灯。这些产品的单位边际贡献恰为 0，生产与否都不改变利润。");
    expect(en.text).toContain(
      "D 小夜灯. Their unit contribution is exactly zero, so producing them would not change profit.",
    );
  });

  it("separates zero from negative when both are present", () => {
    const { zh, en } = answer(productMixZeroAndNegative);
    expect(zh.text).toContain(
      "其中单位边际贡献恰为 0 的产品生产与否都不改变利润，为负的产品每生产一件都减少利润。",
    );
    expect(en.text).toContain(
      "Those with a unit contribution of exactly zero would not change profit; each unit of the others would reduce it.",
    );
  });

  it("adds nothing when such products are all below zero", () => {
    const { zh, en } = answer(ma12Contrasts.negativeMargin.inputs);
    expect(zh.text).not.toMatch(/恰为 0/u);
    expect(en.text).not.toContain("exactly zero");
  });
});
