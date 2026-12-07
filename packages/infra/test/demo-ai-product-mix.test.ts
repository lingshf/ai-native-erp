import type { AiInterpretContext } from "@erp/core/application";
import { calculateProductMix } from "@erp/core/application";
import { ma12Contrasts, ma12ProductMix as ma12 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoProductMix } from "../src/demo-ai-product-mix.ts";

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
    expect(zh.text).toContain("D 小夜灯 的单位边际贡献不为正，不生产");
    expect(en.text).toContain("D 小夜灯 has a unit contribution that is not positive");
    expect(zh.text).not.toContain("负贡献");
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
    expect(zh.text).toContain("有边际贡献的产品需求已全部满足");
    expect(zh.text).toContain("D 小夜灯 的单位边际贡献不为正");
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
});
