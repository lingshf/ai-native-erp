import type { AiInterpretContext } from "@erp/core/application";
import { calculateKeepOrDrop } from "@erp/core/application";
import { ma11Contrasts, ma11KeepOrDrop as ma11 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoKeepOrDrop } from "../src/demo-ai-keep-or-drop.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  keepOrDropBreakEven,
  keepOrDropNoAllocation,
} from "../../core/test/support/audit-08-inputs.ts";

// FAMA-23 (D980) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma11.inputs) =>
  demoKeepOrDrop({ result: calculateKeepOrDrop(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "keepOrDrop",
  teaching,
  language,
  inputs: ma11.inputs,
  result: calculateKeepOrDrop(ma11.inputs),
});

describe("demoKeepOrDrop", () => {
  it("quotes -24437.50, 50562.50 and -50562.50 and says keep, in both languages", () => {
    const { zh, en } = answer(ma11.inputs);
    for (const { text } of [zh, en])
      for (const figure of ["-24437.50", "50562.50", "-50562.50"]) expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("应继续生产");
    expect(zh.text).toContain("账面亏损不等于应停产");
    expect(en.text).toContain("so keep the line");
    expect(en.text).toContain("A book loss does not by itself mean the product should be dropped");
  });

  it("says drop and quotes 9437.50 when the freed workshop is let", () => {
    const { zh, en } = answer(ma11Contrasts.rentOut.inputs);
    expect(zh.text).toContain("应停产");
    expect(zh.text).toContain("9437.50");
    expect(en.text).toContain("so drop the line");
    expect(en.text).toContain("9437.50");
  });

  it("says indifferent when the change is zero", () => {
    const { zh, en } = answer(ma11Contrasts.indifferent.inputs);
    expect(zh.text).toContain("两者无差别");
    expect(en.text).toContain("the two are indifferent");
  });

  it("explains that the allocated 75000.00 is still incurred only in teaching mode", () => {
    for (const language of ["zh", "en"] as const)
      expect(demoInterpretAnswer(context(true, language))).toContain("75000.00");
    const taught = demoInterpretAnswer(context(true));
    expect(taught).toContain("会计原理");
    expect(taught).toContain("停产后仍发生");
    const plain = demoInterpretAnswer(context(false));
    expect(plain).not.toContain("会计原理");
    expect(plain).not.toContain("75000.00");
  });

  it("keeps only the general text for an invalid result", () => {
    const { zh } = answer({ ...ma11.inputs, revenue: "-1" });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("50562.50");
  });
});

// AUDIT-08 (D1158 ④): the book-loss and allocated-cost sentences, only those sentences.
describe("demoKeepOrDrop claims (AUDIT-08)", () => {
  const bookLoss = /账面亏损不等于应停产|A book loss/u;

  it("says a book loss is no reason to drop only when the operating profit is below 0", () => {
    expect(answer(ma11.inputs).zh.text).toMatch(bookLoss);
    expect(answer(ma11.inputs).en.text).toMatch(bookLoss);
    for (const inputs of [keepOrDropNoAllocation, keepOrDropBreakEven])
      for (const { text } of Object.values(answer(inputs))) expect(text).not.toMatch(bookLoss);
  });

  it("says the operating profit is the segment margin when nothing is allocated", () => {
    const { zh, en } = answer(keepOrDropNoAllocation);
    expect(zh.principles).toContain("营业利润等于专属利润 50562.50 元");
    expect(en.principles).toContain("the operating profit equals the segment margin of 50562.50");
    for (const { principles } of [zh, en])
      expect(principles).not.toMatch(/停产后仍发生|moves to the other products/u);
  });

  it("keeps the allocated-cost sentence while a cost is allocated", () => {
    expect(answer(ma11.inputs).zh.principles).toContain("停产后仍发生");
  });
});
