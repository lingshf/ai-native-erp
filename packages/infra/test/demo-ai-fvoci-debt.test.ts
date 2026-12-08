import type { AiInterpretContext } from "@erp/core/application";
import {
  fa16Contrasts as cases,
  fa16FvociDebt as fa16,
  fa16OtherBonds as otherBonds,
  fa16Refusals as refusals,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { fvociDebtResult } from "./support/demo-answer-cases-fvoci-debt.ts";

// FAMA-34 (D1059) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof fvociDebtResult>[0];
const answer = (language: "zh" | "en", inputs: Inputs = fa16.inputs, teaching = false) =>
  demoInterpretAnswer({
    scope: "fvociDebt",
    teaching,
    language,
    inputs,
    result: fvociDebtResult(inputs),
  } satisfies AiInterpretContext);
const SAMPLE_FIGURES = ["312548.91", "450.86", "14451.09"];

describe("demoFvociDebt", () => {
  it("quotes 312548.91, 450.86 and 14451.09 in order, in both languages", () => {
    for (const text of [answer("zh"), answer("en")]) {
      const at = SAMPLE_FIGURES.map((figure) => text.indexOf(figure));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    const zh = answer("zh");
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("利息收入与以摊余成本计量的债权投资相同");
    expect(zh).toContain("本期变动计入其他综合收益而非损益");
    expect(zh).toContain("处置日先按价款 1150000.00 元重估");
    expect(zh).toContain("总收益 14451.09 元 = 价款 1150000.00 元 − 摊余成本 1135548.91 元");
    expect(answer("en")).toContain("revalued to the price 1150000.00");
  });

  it("a negative accumulated amount midway changes no gain (case 1)", () => {
    expect(answer("zh", cases.negativeMidway.inputs)).toContain("中途累计为负不影响总收益");
    expect(answer("en", cases.negativeMidway.inputs)).toContain("changes nothing");
    expect(answer("zh")).not.toContain("中途累计为负");
  });

  it("a negative amount at disposal reverses the reclassification (case 6)", () => {
    expect(answer("zh", otherBonds.premiumNegative.inputs)).toContain(
      "累计为负，方向相反：借投资收益、贷其他综合收益",
    );
    expect(answer("en", otherBonds.premiumNegative.inputs)).toContain("the entry is reversed");
  });

  it("held to maturity: a total gain of 0 and no reclassification (case 3)", () => {
    expect(answer("zh", cases.heldToMaturity.inputs)).toContain("总收益为 0，没有转出分录");
    expect(answer("en", cases.heldToMaturity.inputs)).toContain("no reclassification entry");
  });

  it("case 8: explains why no rate exists, quoting no schedule figure", () => {
    const zh = answer("zh", refusals.belowZero.inputs);
    expect(zh).toContain("实际利率为负");
    expect(zh).toContain("120000.01");
    expect(zh).not.toMatch(/摊销|其他综合收益|总收益/u);
    const en = answer("en", refusals.belowZero.inputs);
    expect(en).toContain("would be negative");
    expect(en).not.toMatch(/amortis|OCI|gain/iu);
  });

  it("adds the principles only in teaching mode", () => {
    const zh = answer("zh", fa16.inputs, true);
    for (const term of [
      "其他债权投资与债权投资只差公允价值一层",
      "累计法：先算公允价值 − 摊余成本",
      "减值与权益工具（FIN-3、FIN-4）不在本页",
    ])
      expect(zh).toContain(term);
    expect(answer("en", fa16.inputs, true)).toContain("Accounting principles");
    expect(answer("zh")).not.toContain("会计原理");
    expect(answer("en")).not.toContain("Accounting principles");
  });
});
