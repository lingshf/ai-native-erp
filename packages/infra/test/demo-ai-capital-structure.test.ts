import { ma46CapitalStructure as ma46, ma46Contrasts as cases, withMa46 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { answer, everyAnswer, named } from "./support/capital-structure-answers.ts";
import {
  claimExpectations,
  closePattern,
  methodPattern,
} from "./support/capital-structure-claim-patterns.ts";
import { capitalStructureContext, NEVER } from "./support/demo-answer-cases-capital-structure.ts";

// FAMA-99 (D1365) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the facts, the method sentence, the best and leverage claims, the closing sentence — in
// both languages, word for word as recompute-fama99.py prints the sample and a, at the lengths it
// counts for its four witnesses; a tie names its tied plans; each claim value's sentence appears
// only in that value's cases, with and without the teaching paragraph (S63 rule 31), and no
// answer says a NEVER word. The Copilot instruction's side is in
// http/ai-interpret-ma-s88-capital-structure.test.ts, the D990 bounds in
// demo-ai-capital-structure-bounds.test.ts.

/** recompute-fama99.py: the sample's and a's answers without the teaching paragraph. */
const printed = {
  sample: {
    zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。息税前利润 5,000,000.00，所得税税率 25.00%，无风险报酬率 6.00%，市场平均报酬率 10.00%；三个方案的债务分别为 0.00、10,000,000.00 与 20,000,000.00。企业价值分别为 34,722,222.22、38,125,000.00 与 37,045,454.55，加权平均资本成本分别为 10.80%、9.84% 与 10.12%。方案二的企业价值最高、加权平均资本成本最低：两种方法都选方案二。最高的企业价值比债务最少的方案高出 3,402,777.78：这组数字下，举债提高了企业价值。每个方案的加权平均资本成本都等于税后息税前利润 3,750,000.00 除以企业价值，所以两种方法结论相同。",
    en: "Demo interpretation: a template with these numbers filled in, not a real analysis. EBIT 5,000,000.00, tax rate 25.00%, risk-free rate 6.00%, market return 10.00%; debt 0.00, 10,000,000.00 and 20,000,000.00 in plans 1 to 3. Enterprise values are 34,722,222.22, 38,125,000.00 and 37,045,454.55; weighted average costs of capital are 10.80%, 9.84% and 10.12%. Plan 2 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 2. The highest value exceeds the least-debt plan's by 3,402,777.78: here, borrowing adds value. Each weighted average cost of capital is the after-tax EBIT, 3,750,000.00, over enterprise value, so the methods agree.",
  },
  a: {
    zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。息税前利润 5,000,000.00，所得税税率 25.00%，无风险报酬率 6.00%，市场平均报酬率 10.00%；三个方案的债务分别为 0.00、10,000,000.00 与 20,000,000.00。企业价值分别为 34,722,222.22、32,500,000.00 与 34,062,500.00，加权平均资本成本分别为 10.80%、11.54% 与 11.01%。方案一的企业价值最高、加权平均资本成本最低：两种方法都选方案一。没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。每个方案的加权平均资本成本都等于税后息税前利润 3,750,000.00 除以企业价值，所以两种方法结论相同。",
    en: "Demo interpretation: a template with these numbers filled in, not a real analysis. EBIT 5,000,000.00, tax rate 25.00%, risk-free rate 6.00%, market return 10.00%; debt 0.00, 10,000,000.00 and 20,000,000.00 in plans 1 to 3. Enterprise values are 34,722,222.22, 32,500,000.00 and 34,062,500.00; weighted average costs of capital are 10.80%, 11.54% and 11.01%. Plan 1 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 1. No plan's value exceeds the least-debt plan's: here, more debt adds no value. Each weighted average cost of capital is the after-tax EBIT, 3,750,000.00, over enterprise value, so the methods agree.",
  },
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：企业价值比较法：息税前利润永续不变、利润全部分配时，股权价值等于净利润除以股权资本成本，加上债务得企业价值，最高者最佳。资本成本比较法：加权平均资本成本最低者最佳；按市场价值加权时两法结论相同。多借债可多得利息抵税，但会推高股权与债务的资本成本。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: Enterprise value method: with EBIT constant and all earnings paid out, equity is net income over the cost of equity; plus debt, that is enterprise value, and the highest is best. Cost of capital method: the lowest weighted average cost is best; at market weights both agree. Debt adds a tax shield but raises the costs of equity and debt. Nothing is posted.",
};

/** recompute-fama99.py: the four witnesses' answer lengths with teaching, zh and en. */
const witnesses = [
  { name: "sample", input: ma46.inputs, lengths: [500, 1079] },
  { name: "a", input: cases.noDebtBest.inputs, lengths: [492, 1065] },
  { name: "c", input: cases.tieAdds.inputs, lengths: [504, 1076] },
  { name: "d", input: cases.tieNone.inputs, lengths: [488, 1054] },
];

describe("demoCapitalStructure", () => {
  it.each(["sample", "a"] as const)("%s: word for word as the recompute prints it", (name) => {
    const input = name === "sample" ? ma46.inputs : cases.noDebtBest.inputs;
    for (const language of ["zh", "en"] as const)
      expect(answer(language, input)).toBe(`${printed[name][language]}${principles[language]}`);
  });

  it.each(witnesses)("$name: the lengths the recompute counts", ({ input, lengths }) => {
    expect([answer("zh", input).length, answer("en", input).length]).toEqual(lengths);
  });

  it("a tie names the tied plans recomputed from the input (c, d)", () => {
    expect(answer("zh", cases.tieAdds.inputs, false)).toContain(
      "方案二与方案三的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。",
    );
    expect(answer("en", cases.tieNone.inputs, false)).toContain(
      "Plans 1 and 2 tie on enterprise value and on weighted average cost of capital: neither method can tell them apart.",
    );
  });

  it("the inputs are quoted normalised: 05000000 as 5,000,000.00, 25.0 as 25.00%", () => {
    const spelled = withMa46({ ebit: "05000000", taxRate: "25.0", beta1: "1.20", debt1: "0.00" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma46.inputs));
  });

  it.each(named)("%s says only its own claims' sentences and no NEVER word", (_, input) => {
    const { said, unsaid } = claimExpectations(capitalStructureContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of [...said, methodPattern, closePattern]) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma46.inputs, false)).toBe(printed.sample.zh);
    expect(answer("en", cases.noDebtBest.inputs, false)).not.toContain("principles: ");
  });
});
