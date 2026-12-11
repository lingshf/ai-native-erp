import type { AiInterpretContext, TransferPricingFigures } from "@erp/core/application";
import { calculateTransferPricing } from "@erp/core/application";
import { ma14Contrasts, ma14TransferPricing as ma14 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoTransferPricing } from "../src/demo-ai-transfer-pricing.ts";

// FAMA-27 (D1017) AC 5: the demo answer quotes the context's own figures in both languages and
// words every change by its exact effect.
const answer = (inputs: typeof ma14.inputs) =>
  demoTransferPricing({ result: calculateTransferPricing(inputs) as TransferPricingFigures });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "transferPricing",
  teaching,
  language,
  inputs: ma14.inputs,
  result: ma14.expected,
});

describe("demoTransferPricing", () => {
  it("quotes 38.00, 50.00, 120000.00 and 52.50 in order and names the buyer's refusal", () => {
    const { zh, en } = answer(ma14.inputs);
    for (const { text } of [zh, en]) {
      const at = ["38.00", "50.00", "120000.00", "52.50"].map((figure) => text.indexOf(figure));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain(
      "成本加成价 52.50 元：卖方利润增加 145000.00 元，买方利润减少 25000.00 元；买方拒绝，不转移：目标不一致。",
    );
    expect(en.text).toContain("the buyer refuses: goal incongruence");
  });

  // AUDIT-09 (D1155) MA14-5: the closing holds with a gain, with none, and with no transfer.
  const NEUTRAL_ZH =
    "转移价不改变转移本身给公司带来的收益，只决定两个部门各自的利润变化，以及各部门是否接受转移。";
  const NEUTRAL_EN =
    "The transfer price does not change what the transfer itself brings the company; it only sets each division's profit change and whether each division accepts.";
  it.each([
    ["a gain with goal incongruence (sample)", ma14.inputs],
    ["a gain of 0 (noIdle)", ma14Contrasts.noIdle.inputs],
    ["no price suits both (noRange)", ma14Contrasts.noRange.inputs],
  ] as const)("closes with the neutral sentence on %s", (_, inputs) => {
    const { zh, en } = answer(inputs);
    expect(zh.text).toContain(NEUTRAL_ZH);
    expect(zh.text).not.toContain("只在两个部门之间分配利润");
    expect(en.text).toContain(NEUTRAL_EN);
    expect(en.text).not.toContain("only divides the profit");
  });

  it("marks goal incongruence only on the methods that carry it", () => {
    const text = answer(ma14.inputs).zh.text;
    expect(text.match(/目标不一致/gu)).toHaveLength(1);
    expect(answer(ma14Contrasts.lowMarkup.inputs).zh.text).not.toContain("目标不一致");
  });

  it("case 2: the company total is unchanged, and the refused cost-plus is no conflict", () => {
    const { zh, en } = answer(ma14Contrasts.noIdle.inputs);
    expect(zh.text).toContain("公司整体利润不变");
    expect(en.text).toContain("company's profit from the transfer is unchanged");
    expect(zh.text).not.toContain("增加 0.00");
    expect(zh.text).not.toContain("目标不一致");
  });

  it("cases 3 and 5: no price suits both, and not transferring is better for the company", () => {
    for (const contrast of [ma14Contrasts.noRange, ma14Contrasts.sellerLoss]) {
      const { zh, en } = answer(contrast.inputs);
      expect(zh.text).toContain("没有双方都能接受的价格，不转移对公司有利");
      expect(en.text).toContain("no price suits both divisions");
      expect(zh.text).not.toContain("协商价");
      expect(zh.text).not.toContain("目标不一致");
    }
  });

  it("case 7b: a buyer change shown as 0.00 is slightly up, never unchanged", () => {
    const { zh, en } = answer(ma14Contrasts.hiddenGain.inputs);
    expect(zh.text).toContain("买方利润按未舍入值略增");
    expect(zh.text).not.toContain("不变");
    expect(en.text).toContain("buyer slightly up before rounding");
    expect(en.text).not.toContain("unchanged");
  });

  it("case 7: a buyer change shown as 0.00 is slightly down, refused, in conflict", () => {
    const { zh } = answer(ma14Contrasts.hiddenLoss.inputs);
    expect(zh.text).toContain("买方利润按未舍入值略减；买方拒绝，不转移：目标不一致。");
    expect(zh.text).not.toContain("减少 0.00");
  });

  it("adds the principles only in teaching mode", () => {
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(true, "en"))).toContain("Accounting principles");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
    expect(demoInterpretAnswer(context(false, "en"))).not.toContain("principles");
  });

  // AUDIT-02 (D1144): "slightly" follows the tones of `transferPricingClaims`.
  it.each([
    ["a change shown as 0.00 is not zero", ma14Contrasts.hiddenLoss.inputs, true],
    ["every change shows its own sign", ma14.inputs, false],
  ] as const)("says slightly only when %s", (_, inputs, slight) => {
    const { zh, en } = answer(inputs);
    expect(zh.text.includes("按未舍入值略")).toBe(slight);
    expect(en.text.includes("before rounding")).toBe(slight);
  });
});
