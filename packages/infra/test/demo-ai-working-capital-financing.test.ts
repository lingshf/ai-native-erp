import {
  ma42Contrasts as cases,
  ma42WorkingCapitalFinancing as ma42,
  withMa42,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  NEVER,
  workingCapitalFinancingContext,
} from "./support/demo-answer-cases-working-capital-financing.ts";
import { answer, everyAnswer, named } from "./support/working-capital-financing-answers.ts";
import { claimExpectations } from "./support/working-capital-financing-claim-patterns.ts";

// FAMA-91 (D1341) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the six inputs, the method sentence, the strategy and peak claims — in both languages,
// word for word as recompute-fama91.py prints the sample, a, b and c; each claim value's sentence
// appears only in that value's cases, with and without the teaching paragraph (S63 rule 31). The
// Copilot instruction's side is in http/ai-interpret-ma-s84-working-capital-financing.test.ts,
// the D990 bounds in demo-ai-working-capital-financing-bounds.test.ts.
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：流动资产按需求是否随季节变化分为稳定性流动资产与波动性流动资产，资金来源分为长期资金与临时性负债。易变现率 =（股东权益 + 长期债务 + 经营性流动负债 − 长期资产）÷ 经营性流动资产。低谷时易变现率等于 1 为配合型，大于 1 为保守型，小于 1 为激进型。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: Current assets split into permanent and seasonal (temporary) parts; funding splits into long-term sources and temporary debt. Long-term funding ratio = (equity + long-term debt + spontaneous current liabilities − long-term assets) ÷ operating current assets. At the trough, a ratio of 1 means a matching strategy, above 1 conservative and below 1 aggressive. Nothing is posted.",
};

/** The facts sentence with the sample's long-term assets, stable assets, debt and liabilities. */
const facts = {
  zh: (VCA: string, EQ: string) =>
    `长期资产 5,000,000.00，稳定性流动资产 2,000,000.00，波动性流动资产（高峰）${VCA}；股东权益 ${EQ}，长期债务 2,500,000.00，经营性流动负债 1,000,000.00。`,
  en: (VCA: string, EQ: string) =>
    `Long-term assets 5,000,000.00, permanent current assets 2,000,000.00, temporary current assets at the peak ${VCA}; equity ${EQ}, long-term debt 2,500,000.00, spontaneous current liabilities 1,000,000.00.`,
};
const method = {
  zh: (S: string, r0: string, r1: string) =>
    `长期资金来源 ${S}；低谷易变现率 ${r0}，高峰易变现率 ${r1}。`,
  en: (S: string, r0: string, r1: string) =>
    `Long-term sources ${S}; the long-term funding ratio is ${r0} at the trough and ${r1} at the peak.`,
};
const conservative = {
  zh: "低谷易变现率 1.25 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 500,000.00，属于保守型筹资策略。",
  en: "The trough ratio 1.25 is above 1: long-term sources also fund part of the temporary current assets, leaving 500,000.00 idle at the trough, a conservative strategy.",
};
const some = {
  zh: (B1: string) => `高峰时经营性资产超出长期资金的 ${B1} 靠临时性负债支持。`,
  en: (B1: string) =>
    `At the peak, temporary debt funds the ${B1} of operating assets beyond long-term sources.`,
};

/** recompute-fama91.py: the sample, a, b and c, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: ma42.inputs,
    lengths: [449, 1077],
    zh: [
      facts.zh("3,000,000.00", "4,000,000.00"),
      method.zh("7,500,000.00", "1.25", "0.50"),
      conservative.zh,
      some.zh("2,500,000.00"),
    ],
    en: [
      facts.en("3,000,000.00", "4,000,000.00"),
      method.en("7,500,000.00", "1.25", "0.50"),
      conservative.en,
      some.en("2,500,000.00"),
    ],
  },
  {
    name: "a",
    input: cases.matching.inputs,
    lengths: [427, 1035],
    zh: [
      facts.zh("3,000,000.00", "3,500,000.00"),
      method.zh("7,000,000.00", "1.00", "0.40"),
      "低谷易变现率等于 1：长期资金恰好支持长期资产与稳定性流动资产，属于配合型筹资策略。",
      some.zh("3,000,000.00"),
    ],
    en: [
      facts.en("3,000,000.00", "3,500,000.00"),
      method.en("7,000,000.00", "1.00", "0.40"),
      "The trough ratio is 1: long-term sources exactly fund long-term assets and permanent current assets, a matching strategy.",
      some.en("3,000,000.00"),
    ],
  },
  {
    name: "b",
    input: cases.aggressive.inputs,
    lengths: [450, 1067],
    zh: [
      facts.zh("3,000,000.00", "3,000,000.00"),
      method.zh("6,500,000.00", "0.75", "0.30"),
      "低谷易变现率 0.75 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 500,000.00，属于激进型筹资策略。",
      some.zh("3,500,000.00"),
    ],
    en: [
      facts.en("3,000,000.00", "3,000,000.00"),
      method.en("6,500,000.00", "0.75", "0.30"),
      "The trough ratio 0.75 is below 1: temporary debt funds part of the permanent current assets, with 500,000.00 of it at the trough, an aggressive strategy.",
      some.en("3,500,000.00"),
    ],
  },
  {
    name: "c",
    input: cases.noPeakBorrowing.inputs,
    lengths: [438, 1073],
    zh: [
      facts.zh("500,000.00", "4,000,000.00"),
      method.zh("7,500,000.00", "1.25", "1.00"),
      conservative.zh,
      "高峰时长期资金仍足以支持全部经营性资产，不需要临时性负债。",
    ],
    en: [
      facts.en("500,000.00", "4,000,000.00"),
      method.en("7,500,000.00", "1.25", "1.00"),
      conservative.en,
      "Even at the peak, long-term sources fund all operating assets, so no temporary debt is needed.",
    ],
  },
] as const;

describe("demoWorkingCapitalFinancing", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("the inputs are quoted normalised: 04000000 as 4,000,000.00, 2500000.0 as 2,500,000.00", () => {
    const spelled = withMa42({ equity: "04000000", longTermDebt: "2500000.0" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma42.inputs));
  });

  it("w and w2 quote the widest inputs and figures, grouped", () => {
    expect(answer("en", cases.widest.inputs)).toContain(
      "Long-term sources 2,999,999,999.97; the long-term funding ratio is 3.00 at the trough and 1.50 at the peak.",
    );
    expect(answer("zh", cases.widestDebt.inputs)).toContain(
      "低谷易变现率 0.00 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 999,999,999.99，属于激进型筹资策略。高峰时经营性资产超出长期资金的 1,999,999,999.98 靠临时性负债支持。",
    );
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(workingCapitalFinancingContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoWorkingCapitalFinancing teaching", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma42.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.matching.inputs, false)).not.toContain("principles: ");
  });
});
