import type { AiInterpretContext } from "@erp/core/application";
import { calculateConsolidationElimination } from "@erp/core/application";
import {
  fa13ConsolidationElimination as fa13,
  fa13Contrasts,
  fa13Refusals,
  fa13Widest,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoConsolidationElimination } from "../src/demo-ai-consolidation-elimination.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// FAMA-31 (D1046) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof calculateConsolidationElimination>[0];
const answer = (inputs: Inputs) =>
  demoConsolidationElimination({ inputs, result: calculateConsolidationElimination(inputs) });
const context = (
  inputs: Inputs,
  teaching: boolean,
  language: "zh" | "en" = "zh",
): AiInterpretContext => ({
  scope: "consolidationElimination",
  teaching,
  language,
  inputs,
  result: calculateConsolidationElimination(inputs),
});
const both = (inputs: Inputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => demoInterpretAnswer(context(inputs, teaching, language))),
  );
const SAMPLE_FIGURES = ["1000000.00", "2200000.00", "4380000.00", "4080000.00", "120000.00"];

describe("demoConsolidationElimination", () => {
  it("quotes goodwill, the ending NCI, both net incomes and the unrealized profit, zh and en", () => {
    const { zh, en } = answer(fa13.inputs);
    for (const { text } of [zh, en])
      for (const figure of SAMPLE_FIGURES) expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("底稿先调为权益法");
    expect(zh.text).toContain("内部销售整笔抵销");
    expect(zh.text).toContain("全部由母公司承担");
    expect(en.text).toContain("first moves to the equity method");
    expect(en.text).toContain("eliminated in full");
    expect(en.text).toContain("borne in full by the parent");
  });

  // Review of #794: "100" and "100.0" are the same valid ownership as "100.00".
  it.each(["100.00", "100.0", "100"])(
    "never names a non-controlling interest when wholly owned (case 1), ownership %s",
    (ownershipPercent) => {
      const inputs = { ...fa13Contrasts.whollyOwned.inputs, ownershipPercent };
      for (const text of both(inputs)) {
        expect(text).not.toContain("少数股东");
        expect(text).not.toMatch(/non-controlling/iu);
      }
      expect(answer(inputs).zh.text).toContain("全部归属于母公司");
      expect(answer(inputs).en.text).toContain("all the parent's");
    },
  );

  it("says a loss swaps the first entry's sides (case 2)", () => {
    const { zh, en } = answer(fa13Contrasts.loss.inputs);
    expect(zh.text).toContain(
      "子公司亏损，第 1 笔借贷对调，借投资收益、贷长期股权投资 800000.00 元",
    );
    expect(en.text).toContain("a loss swaps entry 1's sides");
    expect(answer(fa13.inputs).zh.text).not.toContain("借贷对调");
  });

  it("says nothing of intra-group eliminations without an intra-group sale (case 3)", () => {
    for (const text of both(fa13Contrasts.noIntraGroup.inputs)) {
      expect(text).not.toContain("未实现");
      expect(text).not.toMatch(/unrealized|intra-group sale/iu);
      expect(text).not.toContain("内部销售");
    }
  });

  it("adds the principles only in teaching mode, echoing FA-12", () => {
    const zh = demoInterpretAnswer(context(fa13.inputs, true));
    for (const term of [
      "控制",
      "成本法",
      "权益法",
      "FA-12",
      "少数股东权益",
      "少数股东损益",
      "顺流",
    ])
      expect(zh).toContain(term);
    expect(demoInterpretAnswer(context(fa13.inputs, true, "en"))).toContain("FA-12");
    expect(demoInterpretAnswer(context(fa13.inputs, false))).not.toContain("会计原理");
    expect(demoInterpretAnswer(context(fa13.inputs, false, "en"))).not.toContain(
      "Accounting principles",
    );
  });

  it("keeps the widest context within the answer limit in every mode", () => {
    for (const text of both(fa13Widest.inputs)) expect(text.length).toBeLessThanOrEqual(1_200);
  });

  it("keeps only the general text for the whole-set rules (cases 5 and 6)", () => {
    for (const { inputs } of Object.values(fa13Refusals))
      expect(answer(inputs).zh.text).toBe(
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
      );
  });
});
