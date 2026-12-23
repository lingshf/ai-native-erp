import { variableConsiderationTeaching } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  NEVER,
  variableConsiderationResult,
} from "./support/demo-answer-cases-variable-consideration.ts";
import { claimExpectations } from "./support/variable-consideration-claim-patterns.ts";
import { fa44Cases, fa44Sample, withFa44 } from "./support/variable-consideration-cases.ts";
import { answer, answered, everyAnswer } from "./support/variable-consideration-demo.ts";

// FAMA-90 (D1340) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order (the facts, the estimates, then the two claims), in both languages, word for word as
// recompute-fama90.out.txt prints the sample, c, d and g — Chinese joined with "", English with
// " ", the teaching paragraph after "\n\n"; each claim value's sentence appears only in its own
// cases, with and without teaching (S63 rule 31). The six combinations and the D990 bounds:
// demo-ai-variable-consideration-bounds.test.ts.
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: `\n\n会计原理：${variableConsiderationTeaching("zh").join("")}本页只计算，不记账。`,
  en: `\n\nAccounting principles: ${variableConsiderationTeaching("en").join(" ")} Nothing is posted.`,
};

/** The facts and estimates sentences; the printed cases differ only in these figures. */
const facts = {
  zh: ([p1, p2, p3]: string[], method: string, c: string) =>
    `固定对价 1,000,000.00；可能结果 0.00（${p1}%）、100,000.00（${p2}%）、200,000.00（${p3}%）；方法：${method}；限制上限 ${c}。`,
  en: ([p1, p2, p3]: string[], method: string, c: string) =>
    `Fixed consideration 1,000,000.00; outcomes 0.00 (${p1}%), 100,000.00 (${p2}%), 200,000.00 (${p3}%); method: ${method}; constraint limit ${c}.`,
};
const estimates = {
  zh: (e: string, m: string, x: string) =>
    `期望值 ${e}，最可能发生金额 ${m}，按所选方法估计的可变对价为 ${x}。`,
  en: (e: string, m: string, x: string) =>
    `Expected value ${e}; most likely amount ${m}; the chosen method estimates ${x}.`,
};
const SAMPLE_P = ["20.00", "30.00", "50.00"];
const ESTIMATES = ["130,000.00", "200,000.00"];

/** recompute-fama90.out.txt `== answers`: each sentence after the opening, and the lengths. */
const printed = [
  {
    name: "sample",
    input: fa44Sample,
    lengths: [464, 1079],
    zh: [
      facts.zh(SAMPLE_P, "期望值法", "100,000.00"),
      estimates.zh("130,000.00", "200,000.00", "130,000.00"),
      "估计额 130,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，30,000.00 暂不计入，交易价格为 1,100,000.00。",
      "最可能发生金额高于期望值，两种方法的估计相差 70,000.00。",
    ],
    en: [
      facts.en(SAMPLE_P, "expected value", "100,000.00"),
      estimates.en("130,000.00", "200,000.00", "130,000.00"),
      "The estimate 130,000.00 exceeds the constraint limit 100,000.00: only 100,000.00 enters the transaction price, 30,000.00 stays out, and the price is 1,100,000.00.",
      "The most likely amount exceeds the expected value by 70,000.00.",
    ],
  },
  {
    name: "c",
    input: fa44Cases.c.input,
    lengths: [469, 1084],
    zh: [
      facts.zh(SAMPLE_P, "最可能发生金额法", "100,000.00"),
      estimates.zh(...(ESTIMATES as [string, string]), "200,000.00"),
      "估计额 200,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，100,000.00 暂不计入，交易价格为 1,100,000.00。",
      "最可能发生金额高于期望值，两种方法的估计相差 70,000.00。",
    ],
    en: [
      facts.en(SAMPLE_P, "most likely amount", "100,000.00"),
      estimates.en(...(ESTIMATES as [string, string]), "200,000.00"),
      "The estimate 200,000.00 exceeds the constraint limit 100,000.00: only 100,000.00 enters the transaction price, 100,000.00 stays out, and the price is 1,100,000.00.",
      "The most likely amount exceeds the expected value by 70,000.00.",
    ],
  },
  {
    name: "d",
    input: fa44Cases.d.input,
    lengths: [429, 1037],
    zh: [
      facts.zh(["50.00", "30.00", "20.00"], "期望值法", "100,000.00"),
      estimates.zh("70,000.00", "0.00", "70,000.00"),
      "估计额 70,000.00 不高于限制上限 100,000.00：全部计入交易价格，交易价格为 1,070,000.00。",
      "期望值高于最可能发生金额，两种方法的估计相差 70,000.00。",
    ],
    en: [
      facts.en(["50.00", "30.00", "20.00"], "expected value", "100,000.00"),
      estimates.en("70,000.00", "0.00", "70,000.00"),
      "The estimate 70,000.00 is within the constraint limit 100,000.00: all of it enters the transaction price, which is 1,070,000.00.",
      "The expected value exceeds the most likely amount by 70,000.00.",
    ],
  },
  {
    name: "g",
    input: fa44Cases.g.input,
    lengths: [428, 1071],
    zh: [
      facts.zh(["0.00", "0.00", "100.00"], "期望值法", "200,000.00"),
      estimates.zh("200,000.00", "200,000.00", "200,000.00"),
      "估计额 200,000.00 不高于限制上限 200,000.00：全部计入交易价格，交易价格为 1,200,000.00。",
      "期望值与最可能发生金额相等，两种方法的估计相同。",
    ],
    en: [
      facts.en(["0.00", "0.00", "100.00"], "expected value", "200,000.00"),
      estimates.en("200,000.00", "200,000.00", "200,000.00"),
      "The estimate 200,000.00 is within the constraint limit 200,000.00: all of it enters the transaction price, which is 1,200,000.00.",
      "The expected value equals the most likely amount, so both methods give the same estimate.",
    ],
  },
];

describe("demoVariableConsideration", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength ?? 0);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength ?? 0);
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa44Sample, false)).toBe(`${opening.zh}${printed[0]?.zh.join("")}`);
    expect(answer("en", fa44Sample, false)).toBe([opening.en, ...(printed[0]?.en ?? [])].join(" "));
  });

  it("the sample in Chinese quotes 130,000.00, 200,000.00, 100,000.00 and 1,100,000.00", () => {
    const text = answer("zh", fa44Sample);
    for (const figure of ["130,000.00", "200,000.00", "100,000.00", "1,100,000.00"])
      expect(text).toContain(figure);
  });

  it("the inputs are quoted normalised: 0100000 as 100,000.00, 20 as 20.00, the method trimmed", () => {
    const quoted = facts.zh(SAMPLE_P, "期望值法", "100,000.00");
    expect(answer("zh", withFa44({ constraintAmount: "0100000" }))).toContain(quoted);
    expect(answer("zh", withFa44({ probability1: "20", method: " expectedValue " }))).toContain(
      quoted,
    );
  });

  it("w quotes the widest values grouped, never signed", () => {
    const text = answer("zh", fa44Cases.w.input);
    expect(text).toContain("固定对价 999,999,999.99；可能结果 999,999,999.99（100.00%）");
    expect(text).toContain("交易价格为 1,999,999,999.98。");
    for (const text of everyAnswer(fa44Cases.w.input)) expect(text).not.toMatch(/-\d/u);
  });

  it.each(answered)("%s says only its own claims' words", (_, input, claims) => {
    const result = variableConsiderationResult(input);
    expect([result.claims.constraint, result.claims.methodGap]).toEqual(claims);
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});
