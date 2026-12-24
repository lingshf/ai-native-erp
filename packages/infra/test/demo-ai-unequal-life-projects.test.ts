import {
  ma45Contrasts as cases,
  ma45UnequalLifeProjects as ma45,
  withMa45,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  NEVER,
  unequalLifeProjectsContext,
} from "./support/demo-answer-cases-unequal-life-projects.ts";
import { answer, everyAnswer, named } from "./support/unequal-life-projects-answers.ts";
import {
  claimExpectations,
  closePattern,
  methodPattern,
} from "./support/unequal-life-projects-claim-patterns.ts";

// FAMA-97 (D1362) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the facts, the method sentence, the choice and naive claims, the closing sentence — in
// both languages, word for word as recompute-fama97.py prints the sample and g, at the lengths it
// counts for its four witnesses; each claim value's sentence appears only in that value's cases,
// with and without the teaching paragraph (S63 rule 31), and no answer says a NEVER word. The
// Copilot instruction's side is in http/ai-interpret-ma-s87-unequal-life-projects.test.ts, the
// D990 bounds in demo-ai-unequal-life-projects-bounds.test.ts.

/** recompute-fama97.py: the sample's and g's answers without the teaching paragraph. */
const printed = {
  sample: {
    zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。资本成本 10.00%；项目 A 原始投资 100,000.00，每年现金净流量 45,000.00，寿命 3 年；项目 B 原始投资 160,000.00，每年现金净流量 40,000.00，寿命 6 年。年金现值系数分别为 2.4869 与 4.3553，净现值分别为 11,908.34 与 14,210.43，等额年金分别为 4,788.52 与 3,262.82。项目 A 的等额年金 4,788.52 高于项目 B 的 3,262.82：选择项目 A。直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。按共同年限 6 年重复投资（A 2 次，B 1 次），净现值分别为 20,855.25 与 14,210.43，排序与等额年金相同。",
    en: "Demo interpretation: a template with these numbers filled in, not a real analysis. Cost of capital 10.00%; project A: investment 100,000.00, 45,000.00 a year for 3 years; project B: investment 160,000.00, 40,000.00 a year for 6 years. Annuity factors 2.4869 and 4.3553; net present values 11,908.34 and 14,210.43; equivalent annuities 4,788.52 and 3,262.82. Project A's equivalent annuity 4,788.52 is higher than B's 3,262.82: choose project A. Comparing net present values directly gives a different ranking: with unequal lives they are not comparable. Repeated over a common 6 years (A × 2, B × 1), the net present values are 20,855.25 and 14,210.43, ranked as the annuities are.",
  },
  g: {
    zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。资本成本 10.00%；项目 A 原始投资 115,000.00，每年现金净流量 45,000.00，寿命 3 年；项目 B 原始投资 179,000.00，每年现金净流量 40,000.00，寿命 6 年。年金现值系数分别为 2.4869 与 4.3553，净现值分别为 -3,091.66 与 -4,789.57，等额年金分别为 -1,243.20 与 -1,099.72。两个项目的净现值都小于零：两个都不可取。直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。按共同年限 6 年重复投资（A 2 次，B 1 次），净现值分别为 -5,414.47 与 -4,789.57，排序与等额年金相同。",
    en: "Demo interpretation: a template with these numbers filled in, not a real analysis. Cost of capital 10.00%; project A: investment 115,000.00, 45,000.00 a year for 3 years; project B: investment 179,000.00, 40,000.00 a year for 6 years. Annuity factors 2.4869 and 4.3553; net present values -3,091.66 and -4,789.57; equivalent annuities -1,243.20 and -1,099.72. Both net present values are below zero: neither project is acceptable. Comparing net present values directly gives a different ranking: with unequal lives they are not comparable. Repeated over a common 6 years (A × 2, B × 1), the net present values are -5,414.47 and -4,789.57, ranked as the annuities are.",
  },
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：互斥项目寿命期相同时，直接比较净现值。寿命期不同时，可以用共同年限法：把项目重复投资到相同的年限，再比较净现值；也可以用等额年金法：净现值除以年金现值系数，比较每年相当的金额。两种方法的排序相同，都假设项目可以按原样重复投资。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: When mutually exclusive projects have equal lives, compare net present values directly. With unequal lives, either repeat each project over a common period and compare net present values, or divide each net present value by its annuity factor and compare the equivalent annuities. Both rank the projects the same way and assume each can be repeated unchanged. Nothing is posted.",
};

/** recompute-fama97.py ANSWER_LENS: the four witnesses' answer lengths with teaching, zh and en. */
const witnesses = [
  { name: "sample", input: ma45.inputs, lengths: [494, 1095] },
  { name: "a", input: cases.agreesA.inputs, lengths: [476, 1042] },
  { name: "e", input: cases.equalAnnuities.inputs, lengths: [487, 1086] },
  { name: "g", input: cases.neitherMisleads.inputs, lengths: [471, 1081] },
];

describe("demoUnequalLifeProjects", () => {
  it.each(["sample", "g"] as const)("%s: word for word as the recompute prints it", (name) => {
    const input = name === "sample" ? ma45.inputs : cases.neitherMisleads.inputs;
    for (const language of ["zh", "en"] as const)
      expect(answer(language, input)).toBe(`${printed[name][language]}${principles[language]}`);
  });

  it.each(witnesses)("$name: the lengths the recompute counts", ({ input, lengths }) => {
    expect([answer("zh", input).length, answer("en", input).length]).toEqual(lengths);
  });

  it("the inputs are quoted normalised: 03 as 3, 100000.0 as 100,000.00, 10.0 as 10.00", () => {
    const spelled = withMa45({ lifeA: "03", investmentA: "100000.0", discountRate: "10.0" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma45.inputs));
  });

  it("a one-year life is “1 year” in English (e)", () => {
    const text = answer("en", cases.equalAnnuities.inputs, false);
    expect(text).toContain("120,000.00 a year for 1 year;");
    expect(text).toContain("131,000.00 a year for 2 years.");
  });

  it.each(named)("%s says only its own claims' sentences and no NEVER word", (_, input) => {
    const { said, unsaid } = claimExpectations(unequalLifeProjectsContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of [...said, methodPattern, closePattern]) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma45.inputs, false)).toBe(printed.sample.zh);
    expect(answer("en", cases.agreesA.inputs, false)).not.toContain("principles: ");
  });
});
