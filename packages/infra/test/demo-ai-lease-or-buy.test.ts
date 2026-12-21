import {
  type AiInterpretContext,
  aiInterpretLimits,
  type LeaseOrBuyInput,
  leaseOrBuyClaimValues,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  inputOf,
  type LeaseOrBuyCaseName,
  leaseOrBuyCases,
  sampleInput,
  withSample,
} from "../../core/test/support/lease-or-buy.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { NEVER, leaseOrBuyContext } from "./support/demo-answer-cases-lease-or-buy.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/lease-or-buy-claim-patterns.ts";

// FAMA-77 (D1311) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s78-lease-or-buy.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: LeaseOrBuyInput, teaching = true) =>
  demoInterpretAnswer({
    ...leaseOrBuyContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: LeaseOrBuyInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const names = Object.keys(leaseOrBuyCases) as LeaseOrBuyCaseName[];
const named = names.map((name) => [name, inputOf(name)] as [string, LeaseOrBuyInput]);

/** The four D990 branches (D1311 ⑤): decision × residualTax, all reachable. */
const { decision: decisions, residualTax: residualTaxes } = leaseOrBuyClaimValues;
const everyBranch = decisions.flatMap((decision) =>
  residualTaxes.map((residualTax) => `${decision} ${residualTax}`),
);

/** The task book's sample answers with the teaching paragraph (recompute-fama77.out.txt). */
const sampleAnswers = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。设备购置成本 1,200,000.00，税法折旧年限 8 年，租期 6 年，期末残值变现 200,000.00，每年年末租金 230,000.00；所得税税率 25.00%，税前借款利率 8.00%，残值折现率 12.00%。净租赁优势 53,382.00 为正：税后租金现值 848,234.25 低于购买的净成本现值 901,616.25，租赁更划算。期末残值变现 200,000.00 不高于账面价值 300,000.00，没有利得要交税（损失可抵税），税后残值现金流 225,000.00。折旧抵税现值 184,398.75，残值现值 113,985.00；税后借款利率 6.00%，年金现值系数 4.9173，复利现值系数 0.5066。\n\n管理会计原理：租赁或购买决策比较两种方式税后现金流出的现值：净租赁优势 = 购买的净成本现值 − 税后租金现值，为正时租赁更划算。租金和折旧抵税的风险与借款相当，用税后借款利率折现；期末残值风险较大，用项目要求的报酬率折现。残值变现高于账面价值的利得要交所得税，低于账面价值的损失可以抵税。本页只计算，不记账。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis. Cost 1,200,000.00, tax life 8 years, lease term 6 years, residual proceeds 200,000.00, year-end rent 230,000.00; tax rate 25.00%, pre-tax borrowing rate 8.00%, residual discount rate 12.00%. Net advantage of leasing 53,382.00 is positive: after-tax rent costs 848,234.25 in present value, less than the 901,616.25 net cost of buying. Residual proceeds 200,000.00 do not exceed book value 300,000.00, so no gain is taxed (a loss saves tax); after tax the residual brings 225,000.00. PV of tax shields 184,398.75; PV of residual 113,985.00; after-tax borrowing rate 6.00%, annuity factor 4.9173, discount factor 0.5066.\n\nManagement accounting principles: Lease or buy compares the present value of after-tax outflows: net advantage of leasing = net cost of buying − PV of after-tax rent; lease if it is positive. Rent and tax shields are as risky as debt and use the after-tax borrowing rate; the residual is riskier and uses the project's required return. A gain over book value on disposal is taxed; a loss saves tax. Nothing is posted.",
};

/**
 * Every placeholder as wide as the renderer can quote it (D1311 D990, recompute-fama77.py): P, R
 * and every other amount at 99,999,999.99, T and n at 50, L and LA at 9,999,999.99, t at 99.99,
 * rd, rp and r at 100.00, AF 50.0000 and DF 1.0000; G −99,999,999.99, TG −99,989,999.99, PC
 * −100,000,000.25, PVL 499,999,999.50 and NAL −599,999,999.75 — under each of the four branches.
 */
const AMOUNT_MAX = "99999999.99";
const widestInput = {
  purchaseCost: AMOUNT_MAX,
  taxLife: "50",
  leaseTerm: "50",
  annualRent: "9999999.99",
  residualProceeds: AMOUNT_MAX,
  taxRate: "99.99",
  borrowingRate: "100.00",
  residualRate: "100.00",
};
const widestResult = {
  afterTaxBorrowingRate: "100.00",
  annuityFactor: "50.0000",
  discountFactor: "1.0000",
  annualDepreciation: AMOUNT_MAX,
  depreciationTaxShield: AMOUNT_MAX,
  pvTaxShields: AMOUNT_MAX,
  bookValueAtEnd: AMOUNT_MAX,
  disposalGain: "-99999999.99",
  gainTax: "-99989999.99",
  afterTaxResidual: AMOUNT_MAX,
  pvResidual: AMOUNT_MAX,
  netCostOfBuying: "-100000000.25",
  afterTaxRent: "9999999.99",
  pvAfterTaxRent: "499999999.50",
  netAdvantageOfLeasing: "-599999999.75",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [decision, residualTax] = branch.split(" ") as [never, never];
  const context = {
    scope: "leaseOrBuy",
    language,
    teaching: teachingOn,
    input: widestInput,
    result: { ...widestResult, claims: { decision, residualTax } },
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches, and the widest. */
function leaseOrBuyStructuralBounds() {
  const bounds: Record<string, number> = {};
  const widest: Record<string, string> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false]) {
      const key = `${language}${teachingOn ? "+principles" : ""}`;
      const lengths = everyBranch.map((branch) => lengthOf(language, teachingOn, branch));
      bounds[key] = Math.max(...lengths);
      widest[language] = everyBranch[lengths.indexOf(bounds[key])] ?? "";
    }
  return { bounds, widest };
}

describe("demoLeaseOrBuy", () => {
  it("the sample: facts, claims and the detail sentence, then the teaching paragraph", () => {
    expect(answer("zh", sampleInput)).toBe(sampleAnswers.zh);
    expect(sampleAnswers.zh).toHaveLength(513);
    expect(answer("en", sampleInput)).toBe(sampleAnswers.en);
    expect(sampleAnswers.en).toHaveLength(1119);
  });

  it("the inputs are quoted normalised: 08 as 8, 025 as 25.00 and 1200000.0 as 1,200,000.00", () => {
    const zh = answer(
      "zh",
      withSample({ taxLife: "08", taxRate: "025", purchaseCost: "1200000.0" }),
    );
    expect(zh).toContain("设备购置成本 1,200,000.00，税法折旧年限 8 年，");
    expect(zh).toContain("所得税税率 25.00%，");
  });

  it("d quotes a negative NAL with U+2212; w1 groups amounts, never the rates or factors", () => {
    expect(answer("zh", inputOf("d"))).toContain("净租赁优势 \u221222,608.00 不为正");
    const w1 = answer("en", inputOf("w1"));
    expect(w1).toContain("Net advantage of leasing \u2212599,999,999.48 is not positive");
    expect(w1).toContain(
      "tax rate 0.00%, pre-tax borrowing rate 0.00%, residual discount rate 0.00%.",
    );
    expect(w1).toContain("annuity factor 50.0000, discount factor 1.0000.");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = leaseOrBuyContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoLeaseOrBuy teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", sampleInput, false)).toBe(sampleAnswers.zh.split("\n\n")[0]);
    expect(answer("en", sampleInput, false)).toBe(sampleAnswers.en.split("\n\n")[0]);
    expect(answer("en", inputOf("c"), false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const name of ["w1", "w2", "w3"] as const)
      for (const text of everyAnswer(inputOf(name)))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = leaseOrBuyStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-34 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama77.py).
    expect(bounds).toEqual({ "zh+principles": 585, zh: 428, "en+principles": 1171, en: 752 });
    expect(widest).toEqual({
      zh: "leaseNotBetter gainTaxed",
      en: "leaseNotBetter noGainTax",
    });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 4 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "leaseOrBuy");
    if (!entry?.claim) throw new Error("leaseOrBuy is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as LeaseOrBuyInput);
    expect(starts).toHaveLength(names.length);
    const branches = [...new Set(starts.map(cellOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
