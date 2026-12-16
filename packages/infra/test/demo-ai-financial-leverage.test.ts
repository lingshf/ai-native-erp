import {
  type AiInterpretContext,
  aiInterpretLimits,
  type FinancialLeverageInput,
} from "@erp/core/application";
import {
  ma27Contrasts as cases,
  ma27Edges as edges,
  ma27FinancialLeverage as ma27,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/financial-leverage.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  financialLeverageContext,
  financialLeverageStarts,
  NEVER,
} from "./support/demo-answer-cases-financial-leverage.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/financial-leverage-claim-patterns.ts";

// FAMA-65 (D1258) AC 6–7: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the principles (S63 rule 31), and the principle's three sentences follow in order.
// The Copilot instruction's side is in http/ai-interpret-ma-s71-financial-leverage.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: FinancialLeverageInput, teaching = true) =>
  demoInterpretAnswer({
    ...financialLeverageContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: FinancialLeverageInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma27.inputs],
  ...Object.entries(financialLeverageStarts).map(([name, example]) => [name, example.inputs]),
] as [string, FinancialLeverageInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's principle table (中英教学段对照), sentence by sentence. */
const principle = {
  zh: [
    "经营杠杆系数等于边际贡献除以息税前利润；财务杠杆系数等于息税前利润除以扣除利息与税前优先股股利后的余额；总杠杆系数是两者之积。",
    "每股收益无差别点是两种筹资方式每股收益相等时的息税前利润。",
    "预计息税前利润高于无差别点时债务筹资的每股收益更高，低于时股权筹资更高；这只比较每股收益，不考虑风险。",
  ],
  en: [
    "DOL is contribution margin over EBIT; DFL is EBIT over what remains after interest and pre-tax preferred dividends; DTL is their product.",
    "The EPS indifference point is the EBIT at which both financing plans give the same EPS.",
    "Above the point debt financing gives the higher EPS, below it equity does; this compares EPS only, not risk.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1258 宽度, grouped): DOL 17 characters,
 * DFL and TL 22, EBIT* 29, EPS 19 with its minus, amounts and shares at their maximum — under
 * each of the twelve branches; an EBIT tie replaces the choice sentence with a longer one.
 */
const AMOUNT = "999999999.99";
const plan = {
  interest: "199999999999.98",
  shares: "19999999998",
  eps: "-9999999999.9999",
  financialLeverage: "999999999999999.99",
  totalLeverage: "999999999999999.99",
};
const widestInput = {
  contributionMargin: AMOUNT,
  fixedOperatingCost: AMOUNT,
  existingInterest: AMOUNT,
  preferredDividend: AMOUNT,
  taxRate: "99.99",
  existingShares: "9999999999",
  newShares: "9999999999",
  newInterest: AMOUNT,
};
function lengthOf(language: Language, teaching: boolean, branch: string) {
  const [choice, leverageDefined, shownTie] = branch.split(" ") as [never, never, never];
  const result = {
    ebit: AMOUNT,
    operatingLeverage: "99999999999.99",
    indifferenceEbit: "99999999999999999999.99",
    indifferenceEps: "9999999999.9999",
    equityPlan: plan,
    debtPlan: plan,
    claims: { choice, leverageDefined, shownTie },
  };
  const context = {
    scope: "financialLeverage",
    language,
    teaching,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the twelve branches. */
function financialLeverageStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teaching, branch)),
      );
  return bounds;
}

describe("demoFinancialLeverage", () => {
  it("the sample: the facts, the leverage, EPS*, the choice, then the principles", () => {
    const zh = answer("zh", ma27.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expectInOrder(zh, [
      "息税前利润 1,600,000.00，经营杠杆系数 1.88；方案甲（增发股票）年利息 200,000.00，普通股 1,200,000 股，每股收益 0.8125；方案乙（增加债务）年利息 400,000.00，普通股 1,000,000 股，每股收益 0.8250。",
      "财务杠杆系数：方案甲 1.23，方案乙 1.45；总杠杆系数：方案甲 2.31，方案乙 2.73。",
      "无差别点处两方案的每股收益都是 0.7500。",
      "预计息税前利润 1,600,000.00 高于每股收益无差别点 1,500,000.00，增加债务（方案乙）的每股收益更高。",
      "会计原理：",
      ...principle.zh,
    ]);
    expectInOrder(answer("en", ma27.inputs), [
      "EBIT 1,600,000.00, DOL 1.88. Plan A (new shares): interest 200,000.00, 1,200,000 shares, EPS 0.8125. Plan B (debt): interest 400,000.00, 1,000,000 shares, EPS 0.8250.",
      "Financial leverage: plan A 1.23, plan B 1.45; total leverage: plan A 2.31, plan B 2.73.",
      "At the indifference point both plans' EPS is 0.7500.",
      "so additional debt (plan B) gives the higher EPS.",
      "Accounting principles: ",
      ...principle.en,
    ]);
  });

  it("b is indifferent and says EPS* once; d says plan B's leverage is not applicable", () => {
    const indifferent = answer("zh", cases.indifferent.inputs);
    expect(indifferent).toContain("两方案的每股收益相等，都是 0.7500。");
    expect(indifferent).not.toContain("无差别点处两方案的每股收益都是");
    expect(answer("zh", cases.debtNotApplicable.inputs)).toContain(
      "方案乙的息税前利润不高于利息与税前优先股股利之和，财务杠杆系数不适用；方案甲为 4.00。",
    );
  });

  it("z never compares the two equal shown figures; a negative EPS keeps its minus", () => {
    for (const text of everyAnswer(edges.ebitTieEquity.inputs))
      expect(text).not.toMatch(/1\.00 (?:低于|高于|is below|is above) /u);
    expect(answer("zh", edges.lowestEps.inputs)).toMatch(/每股收益 \u2212[\d,]+\.\d{4}/u);
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(financialLeverageContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma27.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma27.inputs, false)).not.toContain("会计原理");
    for (const sentence of principle.zh)
      expect(answer("zh", ma27.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.equity.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", cases.equity.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    const bounds = financialLeverageStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-27 structural bounds", bounds, "measured max", measured);
    for (const length of [...Object.values(bounds), measured])
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 12 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "financialLeverage");
    if (!entry?.claim) throw new Error("financialLeverage is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as FinancialLeverageInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
