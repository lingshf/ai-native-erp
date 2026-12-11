import type { AiInterpretContext } from "@erp/core/application";
import { calculateMakeOrBuy } from "@erp/core/application";
import { ma10Contrasts, ma10MakeOrBuy as ma10 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoMakeOrBuy } from "../src/demo-ai-make-or-buy.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { makeOrBuyGaps } from "../../core/test/support/audit-08-inputs.ts";
import {
  makeOrBuyNoIncome,
  makeOrBuySavingAboveIncome,
  makeOrBuySavingEqualsIncome,
} from "../../core/test/support/audit-12-inputs.ts";

// FAMA-21 (D959) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma10.inputs) =>
  demoMakeOrBuy({ result: calculateMakeOrBuy(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "makeOrBuy",
  teaching,
  language,
  inputs: ma10.inputs,
  result: calculateMakeOrBuy(ma10.inputs),
});

describe("demoMakeOrBuy", () => {
  it("quotes -20500.00, 30000.00 and 79.86 and says buy because of the rent, in both languages", () => {
    const { zh, en } = answer(ma10.inputs);
    for (const { text } of [zh, en])
      for (const figure of ["-20500.00", "30000.00", "79.86"]) expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("应外购");
    expect(zh.text).toContain("外购省下的成本来自外购后闲置产能的收益（如出租）30000.00 元");
    expect(en.text).toContain("buy the part");
    expect(en.text).toContain("The saving comes from the income of 30000.00");
  });

  it("says make and quotes 自制 and 9500.00 without the rent", () => {
    const { zh, en } = answer(ma10Contrasts.noRental.inputs);
    expect(zh.text).toContain("应自制");
    expect(zh.text).toContain("9500.00");
    expect(en.text).toContain("so make the part");
    expect(en.text).toContain("9500.00");
  });

  it("says indifferent when the difference is zero", () => {
    const { zh, en } = answer(ma10Contrasts.indifferent.inputs);
    expect(zh.text).toContain("两者无差别");
    expect(en.text).toContain("the two are indifferent");
  });

  it("gives no rent as the reason when the saving is larger than the rent", () => {
    const { zh } = answer({ ...ma10.inputs, purchasePrice: "70.00" });
    expect(zh.text).toContain("应外购");
    expect(zh.text).not.toContain("外购省下的成本来自");
  });

  // AUDIT-12 (D1161) MA10-3: an income exactly equal to the saving gets its own sentence.
  it("says the saving equals the income when they are the same", () => {
    const { zh, en } = answer(makeOrBuySavingEqualsIncome);
    expect(zh.text).toContain(
      "外购省下的成本恰好等于外购后闲置产能的收益（如出租）30000.00 元：扣除这笔收益后，自制与外购成本相同。",
    );
    expect(en.text).toContain(
      "The saving equals exactly the income of 30000.00 the idle capacity earns (such as rent) once the part is bought: without it, making and buying would cost the same. ",
    );
    expect(zh.text).not.toContain("外购省下的成本来自");
  });

  it("gives no source when the income is below the saving or absent", () => {
    for (const inputs of [makeOrBuySavingAboveIncome, makeOrBuyNoIncome]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain("应外购");
      expect(zh.text).not.toContain("外购省下的成本");
      expect(en.text).not.toContain("The saving");
    }
  });

  it("explains the irrelevant 156000.00 and the full unit cost 91.32 only in teaching mode", () => {
    for (const language of ["zh", "en"] as const) {
      const taught = demoInterpretAnswer(context(true, language));
      expect(taught).toContain("156000.00");
      expect(taught).toContain("91.32");
    }
    expect(demoInterpretAnswer(context(true))).toContain("会计原理");
    expect(demoInterpretAnswer(context(true))).toContain("无关成本");
    const plain = demoInterpretAnswer(context(false));
    expect(plain).not.toContain("会计原理");
    expect(plain).not.toContain("91.32");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...ma10.inputs, requiredUnits: "0" });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("79.86");
  });
});

// AUDIT-08 (D1158 ④): the teaching principle by what the full unit cost adds, only that sentence.
describe("demoMakeOrBuy full cost (AUDIT-08)", () => {
  it("keeps the allocated-cost sentence while a cost is allocated", () => {
    const { zh, en } = answer(makeOrBuyGaps.allocated);
    expect(zh.principles).toContain("包含它，不能直接与外购单价比较");
    expect(en.principles).toContain("the full unit cost of 79.86 includes it");
  });

  it("names the opportunity cost the unit cost leaves out when nothing is allocated", () => {
    const { zh, en } = answer(makeOrBuyGaps.opportunityOnly);
    expect(zh.principles).toContain("完全单位成本 77.14 元不含闲置产能的机会成本 30000.00 元");
    expect(en.principles).toContain("leaves out the idle capacity's opportunity cost of 30000.00");
  });

  it("decides by the total difference of 40.00 when the unit amounts both show 77.14", () => {
    const { zh, en } = answer(makeOrBuyGaps.none);
    expect(zh.principles).toContain("决定仍按总额差额 40.00 元，不用单价比较");
    expect(en.principles).toContain("follows the total difference of 40.00");
    for (const { principles } of [zh, en]) expect(principles).not.toMatch(/包含它|includes it/u);
  });
});
