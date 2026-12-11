import type { AiInterpretContext } from "@erp/core/application";
import { calculateEquityMethod } from "@erp/core/application";
import { fa12Contrasts, fa12EquityMethod as fa12, fa12OutOfRange } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoEquityMethod } from "../src/demo-ai-equity-method.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// FAMA-30 (D1042) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof calculateEquityMethod>[0];
const answer = (inputs: Inputs) => demoEquityMethod({ result: calculateEquityMethod(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "equityMethod",
  teaching,
  language,
  inputs: fa12.inputs,
  result: calculateEquityMethod(fa12.inputs),
});
const SAMPLE_FIGURES = ["3600000.00", "600000.00", "4110000.00", "1200000.00"];

describe("demoEquityMethod", () => {
  it("quotes 3600000.00, 600000.00, 4110000.00 and 1200000.00 in order, in both languages", () => {
    const { zh, en } = answer(fa12.inputs);
    for (const { text } of [zh, en]) {
      const at = SAMPLE_FIGURES.map((figure) => text.indexOf(figure));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(text).toContain("240000.00");
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("负商誉，计入营业外收入");
    expect(zh.text).toContain("冲减账面价值，而不是确认收益");
    expect(zh.text).toContain("若按成本法，账面价值仍为 3000000.00 元，投资收益为 240000.00 元");
    expect(en.text).toContain("bargain gain in non-operating income");
    expect(en.text).toContain("reduces the carrying amount rather than being income");
  });

  it("says a negative OCI share reduces the carrying amount, a positive one adds (case 4)", () => {
    const { zh, en } = answer(fa12Contrasts.halfCent.inputs);
    expect(zh.text).toContain("其他综合收益份额 -0.01 元调减长期股权投资账面价值");
    expect(en.text).toContain("The OCI share of -0.01 reduces it;");
    expect(en.text).not.toContain("adds to it");
    const sample = answer(fa12.inputs);
    expect(sample.zh.text).toContain("其他综合收益份额 150000.00 元调增长期股权投资账面价值");
    expect(sample.en.text).toContain("The OCI share of 150000.00 adds to it;");
  });

  it("keeps goodwill inside the cost (case 1)", () => {
    const { zh, en } = answer(fa12Contrasts.implicit.inputs);
    expect(zh.text).toContain("差额 400000.00 元是商誉，含在投资成本中");
    expect(zh.text).not.toContain("负商誉");
    expect(en.text).toContain("goodwill kept inside the investment cost");
  });

  it("writes down only to zero and quotes 990000.00 as memorandum (case 3)", () => {
    const { zh, en } = answer(fa12Contrasts.excessLoss.inputs);
    expect(zh.text).toContain("亏损以账面价值减记至零为限，超出的 990000.00 元不入账，只备查登记");
    expect(en.text).toContain("only down to zero; the remaining 990000.00 is memorandum only");
    expect(answer(fa12.inputs).zh.text).not.toContain("备查登记");
  });

  it("names neither a bargain gain nor goodwill when the cost equals the share (case 6)", () => {
    for (const teaching of [true, false]) {
      const zh = demoInterpretAnswer({
        ...context(teaching),
        inputs: fa12Contrasts.equal.inputs,
        result: calculateEquityMethod(fa12Contrasts.equal.inputs),
      });
      expect(zh).toContain("恰好等于投资成本");
      expect(zh).not.toContain("商誉");
    }
    const { en } = answer(fa12Contrasts.equal.inputs);
    expect(en.text).not.toMatch(/goodwill|bargain/iu);
  });

  it("adds the principles only in teaching mode, previewing FA-13", () => {
    const zh = demoInterpretAnswer(context(true));
    for (const term of ["重大影响", "成本法", "冲减账面价值", "超额亏损", "FA-13"])
      expect(zh).toContain(term);
    expect(demoInterpretAnswer(context(true, "en"))).toContain("FA-13");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for the whole-set rule (case 5)", () => {
    const { zh } = answer(fa12OutOfRange.inputs);
    expect(zh.text).toBe("演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。");
  });

  // AUDIT-11 (D1160, FA12-3): with no dividend share, nothing is said to be reduced by one.
  it("says no dividend reduces the carrying amount when the share is 0.00, declared or not", () => {
    const noDividend = { ...fa12.inputs, investeeDividends: "0.00" };
    const tinyDividend = { ...fa12.inputs, investeeDividends: "0.01" };
    for (const inputs of [noDividend, tinyDividend]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain("本期没有现金股利份额，账面价值不因股利冲减；");
      expect(zh.text).not.toContain("现金股利份额 0.00 元");
      expect(zh.text).not.toContain("未宣告");
      expect(en.text).toContain(
        "there is no dividend share this period, so no dividend reduces the carrying amount;",
      );
      expect(en.text).not.toContain("rather than being income");
      expect(en.text).not.toContain("declared");
    }
    const sample = answer(fa12.inputs);
    expect(sample.zh.text).toContain("现金股利份额 240000.00 元冲减账面价值，而不是确认收益；");
    expect(sample.zh.text).not.toContain("本期没有现金股利份额");
    expect(sample.en.text).not.toContain("there is no dividend share");
  });
});
