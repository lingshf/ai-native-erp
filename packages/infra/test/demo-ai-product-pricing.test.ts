import {
  type AiInterpretContext,
  aiInterpretLimits,
  calculateProductPricing,
  type ProductPricingInput,
  productPricingClaimValues,
} from "@erp/core/application";
import { ma33Contrasts as cases, ma33ProductPricing as ma33, withMa33 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { NEVER, productPricingContext } from "./support/demo-answer-cases-product-pricing.ts";
import { claimExpectations } from "./support/product-pricing-claim-patterns.ts";

// FAMA-76 (D1310) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s77-product-pricing.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: ProductPricingInput, teaching = true) =>
  demoInterpretAnswer({
    ...productPricingContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: ProductPricingInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma33.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, ProductPricingInput][];

/** The four D990 branches (D1310 ⑤): gap × fullPrice, all reachable. */
const { gap: gaps, fullPrice: fullPrices } = productPricingClaimValues;
const everyBranch = gaps.flatMap((gap) => fullPrices.map((price) => `${gap} ${price}`));
function branchOf(input: ProductPricingInput) {
  const result = calculateProductPricing(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return `${result.claims.gap} ${result.claims.fullPrice}`;
}

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "完全成本加成法以单位制造成本为基数加成定价，加成要弥补销售和管理费用并提供利润。",
    "变动成本加成法以单位变动成本为基数加成定价，加成要弥补全部固定成本并提供利润。",
    "目标成本法从市场可接受的目标价格出发，减去目标利润得到目标成本，单位成本高于目标成本的部分就是要降低的成本。",
  ],
  en: [
    "Full-cost-plus pricing adds a markup to unit manufacturing cost; the markup must cover selling and administrative costs and give a profit.",
    "Variable-cost-plus pricing adds a markup to unit variable cost; the markup must cover all fixed costs and give a profit.",
    "Target costing starts from the price the market will accept and deducts the target profit to get the target cost; any unit cost above it must be cut.",
  ],
};

/**
 * Every placeholder as wide as the renderer can quote it (D1310 D990, recompute-fama76.py): DM,
 * DL and VOH at 999,999.99, FOH at 999,999,999.99, Q at 9,999,999, m1 at 500.00, m2 at 1000.00,
 * TP at 9,999,999.99 and tm at 99.99; VMC 12 characters, FOHu 14, UMC, gap and P1 16, P2 13, TPr
 * and TC 12 — under each of the four branches.
 */
const COST_MAX = "999999.99";
const widestInput = {
  directMaterials: COST_MAX,
  directLabour: COST_MAX,
  variableOverhead: COST_MAX,
  fixedOverhead: "999999999.99",
  quantity: "9999999",
  fullCostMarkup: "500.00",
  variableCostMarkup: "1000.00",
  targetPrice: "9999999.99",
  targetMargin: "99.99",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [gap, fullPrice] = branch.split(" ") as [never, never];
  const result = {
    unitVariableCost: "2999999.97",
    unitFixedOverhead: "999999999.99",
    unitManufacturingCost: "1002999999.96",
    fullCostPlusPrice: "6017999999.76",
    variableCostPlusPrice: "32999999.67",
    unitTargetProfit: "9999999.99",
    targetCost: "9999999.99",
    costGap: "1002999999.96",
    claims: { gap, fullPrice },
  };
  const context = {
    scope: "productPricing",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches, and the widest. */
function productPricingStructuralBounds() {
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

describe("demoProductPricing", () => {
  it("the sample: facts, claims and the detail sentence, then the teaching paragraph", () => {
    const zh = answer("zh", ma33.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "单位直接材料 60.00、直接人工 30.00、变动制造费用 10.00，固定制造费用 400,000.00，产量 10,000 件；完全成本加成率 30.00%，变动成本加成率 70.00%；目标价格 175.00，目标利润率 25.00%。",
        "单位制造成本 140.00 高于目标成本 131.25，要降低 8.75 才能达到目标利润。",
        "完全成本加成价格 182.00 高于目标价格 175.00。",
        "单位变动成本 100.00，变动成本加成价格 170.00。",
        "\n\n管理会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    expect(zh).toHaveLength(412);
    const en = answer("en", ma33.inputs);
    expect(en).toBe(
      [
        "Demo interpretation: a template with these numbers filled in, not a real analysis.",
        "Unit direct materials 60.00, direct labour 30.00, variable overhead 10.00; fixed overhead 400,000.00 for 10,000 units; full-cost markup 30.00%, variable-cost markup 70.00%; target price 175.00, target margin 25.00%.",
        "The unit manufacturing cost of 140.00 is above the target cost of 131.25, so it must fall by 8.75 to reach the target profit.",
        "The full-cost-plus price of 182.00 is above the target price of 175.00.",
        "Unit variable cost 100.00; variable-cost-plus price 170.00.\n\nManagement accounting principles:",
        ...teaching.en,
        "Nothing is posted.",
      ].join(" "),
    );
    expect(en).toHaveLength(1020);
  });

  it("a′: the inputs are quoted normalised, 030 as 30.00, 60 as 60.00 and 010000 as 10,000", () => {
    const zh = answer(
      "zh",
      withMa33({ directMaterials: "60", fullCostMarkup: "030", quantity: "010000" }),
    );
    expect(zh).toContain(
      "单位直接材料 60.00、直接人工 30.00、变动制造费用 10.00，固定制造费用 400,000.00，产量 10,000 件；完全成本加成率 30.00%，",
    );
  });

  it("e and w2 quote a negative cost gap signed; w1 groups amounts, never the rates", () => {
    expect(answer("zh", cases.noFixedOverhead.inputs)).toContain(
      "单位制造成本 100.00 不高于目标成本 131.25，按目标价格能达到目标利润。",
    );
    const w1 = answer("en", cases.w1.inputs);
    expect(w1).toContain(
      "fixed overhead 999,999,999.99 for 1 units; full-cost markup 500.00%, variable-cost markup 1000.00%;",
    );
    expect(w1).toContain("The full-cost-plus price of 6,017,999,999.76 is above");
    expect(w1).toContain("must fall by 992,999,999.97");
    expect(answer("zh", cases.w2.inputs)).toContain("目标价格 9,999,999.99，目标利润率 0.00%。");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { claims } = productPricingContext(input).result;
    const { said, unsaid } = claimExpectations(claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoProductPricing teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma33.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma33.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma33.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.lowerFullMarkup.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = productPricingStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-33 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama76.py).
    expect(bounds).toEqual({ "zh+principles": 501, zh: 349, "en+principles": 1112, en: 648 });
    expect(widest).toEqual({
      zh: "aboveTarget notAboveMarket",
      en: "aboveTarget notAboveMarket",
    });
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 4 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "productPricing");
    if (!entry?.claim) throw new Error("productPricing is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ProductPricingInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
