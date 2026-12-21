import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateLessorLease,
  type LessorLeaseInput,
  lessorLeaseClaimValues,
} from "@erp/core/application";
import { fa38Contrasts as cases, fa38LessorLease as fa38, withFa38 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { lessorLeaseContext, NEVER } from "./support/demo-answer-cases-lessor-lease.ts";
import { claimExpectations, classificationOf } from "./support/lessor-lease-claim-patterns.ts";

// FAMA-75 (D1309) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence and each classification's detail appear
// only in their own cases, with and without the teaching paragraph (S63 rule 31), whose three
// sentences follow in order. The Copilot instruction's side is in
// http/ai-interpret-fa-s77-lessor-lease.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: LessorLeaseInput, teaching = true) =>
  demoInterpretAnswer({
    ...lessorLeaseContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: LessorLeaseInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa38.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, LessorLeaseInput][];

/** The four D990 branches (D1309 ⑥): term × presentValue, all reachable. */
const { term: terms, presentValue: presentValues } = lessorLeaseClaimValues;
const everyBranch = terms.flatMap((term) => presentValues.map((pv) => `${term} ${pv}`));
function claimsOf(input: LessorLeaseInput) {
  const result = calculateLessorLease(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims;
}
const branchOf = (input: LessorLeaseInput) => {
  const { term, presentValue } = claimsOf(input);
  return `${term} ${presentValue}`;
};

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "实质上转移了与资产所有权有关的几乎全部风险和报酬的租赁，出租人分为融资租赁，其余为经营租赁。",
    "融资租赁下，出租人按租赁投资净额（租赁收款额与未担保余值按内含利率折成的现值）入账，投资总额超出净额的部分按实际利率法确认为利息收入。",
    "经营租赁下，出租人保留该资产，按直线法把租金确认为收入。",
  ],
  en: [
    "A lessor classifies a lease as a finance lease if it transfers substantially all the risks and rewards of ownership, and otherwise as an operating lease.",
    "Under a finance lease the lessor carries the net investment, the receipts and unguaranteed residual discounted at the implicit rate, and earns the rest of the gross investment as interest by the effective-interest method.",
    "Under an operating lease the lessor keeps the asset and recognises the rent as income on a straight-line basis.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1309 D990, recompute-fama75.py): P and U at
 * 999,999,999.99, n 60, r 20.00, L 100, and PVp, FV, G, N, UF, I1 and n × P at 17 characters
 * (60,999,999,999.39), under each of the four branches; G, N, UF and I1 null when operating.
 */
const AMOUNT_MAX = "999999999.99";
const RESULT_MAX = "60999999999.39";
const widestInput = {
  rent: AMOUNT_MAX,
  periods: "60",
  ratePercent: "20.00",
  unguaranteedResidual: AMOUNT_MAX,
  usefulLife: "100",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [term, presentValue] = branch.split(" ") as ["met" | "notMet", "met" | "notMet"];
  const claims = { term, presentValue };
  const classification = classificationOf(claims);
  const financed = classification === "finance" ? RESULT_MAX : null;
  const result = {
    receiptsPresentValue: RESULT_MAX,
    fairValue: RESULT_MAX,
    classification,
    grossInvestment: financed,
    netInvestment: financed,
    unearnedFinanceIncome: financed,
    firstPeriodInterest: financed,
    totalRentalIncome: RESULT_MAX,
    claims,
  };
  const context = {
    scope: "lessorLease",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches, and the branches reaching it. */
function lessorLeaseStructuralBounds() {
  const bounds: Record<string, number> = {};
  const widest: Record<string, string[]> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false]) {
      const key = `${language}${teachingOn ? "+principles" : ""}`;
      const lengths = everyBranch.map((branch) => lengthOf(language, teachingOn, branch));
      bounds[key] = Math.max(...lengths);
      widest[language] = everyBranch.filter((_, at) => lengths[at] === bounds[key]);
    }
  return { bounds, widest };
}

describe("demoLessorLease", () => {
  it("the sample: facts, both tests met and the finance lease, then the teaching paragraph", () => {
    const zh = answer("zh", fa38.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "每期末收租金 100,000.00，租赁期 5 期，内含利率每期 6.00%，未担保余值 20,000.00，使用寿命 6 期。",
        "租赁期 5 期达到使用寿命 6 期的 75%，满足租赁期标准。",
        "租赁收款额现值 421,236.38 达到公允价值 436,181.54 的 90%，满足现值标准。",
        "据此分类为融资租赁：租赁投资总额 520,000.00，租赁投资净额 436,181.54，未实现融资收益 83,818.46。",
        "\n\n会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    expect(zh).toHaveLength(399);
    const en = answer("en", fa38.inputs);
    expect(en).toBe(
      [
        "Demo interpretation: a template with these numbers filled in, not a real analysis.",
        "Rent 100,000.00 at each period end for 5 periods, implicit rate 6.00% a period, unguaranteed residual 20,000.00, useful life 6 periods.",
        "The 5-period term is at least 75% of the 6-period useful life, so the term test is met.",
        "The receipts' present value of 421,236.38 is at least 90% of the 436,181.54 fair value, so the present-value test is met.",
        "So it is a finance lease: gross investment 520,000.00, net investment 436,181.54, unearned finance income 83,818.46.\n\nAccounting principles:",
        ...teaching.en,
        "Nothing is posted.",
      ].join(" "),
    );
    expect(en).toHaveLength(1076);
  });

  it("c: an operating lease quotes the rent each period and over the term", () => {
    expect(answer("zh", cases.operating.inputs)).toContain(
      "租赁期 5 期不到使用寿命 7 期的 75%，不满足租赁期标准。租赁收款额现值 421,236.38 不到公允价值 570,688.01 的 90%，不满足现值标准。据此分类为经营租赁：每期确认租金收入 100,000.00，租赁期合计 500,000.00。",
    );
    expect(answer("en", cases.operating.inputs)).toContain(
      "So it is an operating lease: rental income of 100,000.00 each period, 500,000.00 over the term.",
    );
  });

  it("a′: the inputs are quoted normalised, 06 as 6.00, 05 periods as 5 and 20000 as 20,000.00", () => {
    const zh = answer("zh", withFa38({ rent: "100000", periods: "05", ratePercent: "06" }));
    expect(zh).toContain(
      "每期末收租金 100,000.00，租赁期 5 期，内含利率每期 6.00%，未担保余值 20,000.00，使用寿命 6 期。",
    );
    expect(zh).toContain("租赁期 5 期达到使用寿命 6 期的 75%");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(claimsOf(input));
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoLessorLease teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa38.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa38.inputs, false)).not.toContain("会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", fa38.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.operating.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = lessorLeaseStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-38 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama75.py).
    expect(bounds).toEqual({ "zh+principles": 452, zh: 294, "en+principles": 1129, en: 598 });
    // notMet × met is the task book's widest cell; met × notMet ties it in both languages.
    expect(widest).toEqual({ zh: ["met notMet", "notMet met"], en: ["met notMet", "notMet met"] });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 4 branches and both classifications", () => {
    const entry = searchEntries.find(({ scope }) => scope === "lessorLease");
    if (!entry?.claim) throw new Error("lessorLease is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as LessorLeaseInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
    const classifications = new Set(starts.map((input) => classificationOf(claimsOf(input))));
    expect([...classifications].sort()).toEqual(["finance", "operating"]);
  });
});
