import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ProjectSensitivityClaims,
  type ProjectSensitivityInput,
  projectSensitivityClaimValues,
  projectSensitivityVariables,
} from "@erp/core/application";
import {
  ma40Contrasts as cases,
  ma40ProjectSensitivity as ma40,
  withMa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  NEVER,
  projectSensitivityContext,
} from "./support/demo-answer-cases-project-sensitivity.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import {
  claimExpectations,
  methodPattern,
  topPattern,
} from "./support/project-sensitivity-claim-patterns.ts";

// FAMA-87 (D1332) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the eight inputs, the method and price sentences, the two claims — in both languages,
// word for word as recompute-fama87.py prints the sample, b, c and d; each claim value's sentence
// appears only in that value's cases, with and without the teaching paragraph (S63 rule 31). The
// Copilot instruction's side is in http/ai-interpret-ma-s82-project-sensitivity.test.ts.
type Language = "zh" | "en";
type Combination =
  `${ProjectSensitivityClaims["runnerUp"]}/${ProjectSensitivityClaims["adverseTen"]["kind"]}`;
const answer = (language: Language, input: ProjectSensitivityInput, teaching = true) =>
  demoInterpretAnswer({
    ...projectSensitivityContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: ProjectSensitivityInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma40.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, ProjectSensitivityInput][];
/** Every claim pair; a fragile result names all five variables, the widest list. */
const combinations: ProjectSensitivityClaims[] = projectSensitivityClaimValues.runnerUp.flatMap(
  (runnerUp) =>
    projectSensitivityClaimValues.adverseTen.map((kind) => ({
      runnerUp,
      adverseTen: { kind, variables: kind === "fragile" ? [...projectSensitivityVariables] : [] },
    })),
);
const nameOf = ({ runnerUp, adverseTen }: ProjectSensitivityClaims): Combination =>
  `${runnerUp}/${adverseTen.kind}`;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：临界值是使净现值为 0 的变量取值，变动率 = −1 ÷ 敏感系数。敏感系数绝对值越大，净现值对该变量越敏感。净现值为正时，单价总是最敏感。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: A break-even value makes NPV 0; its change = −1 ÷ the coefficient. The larger the coefficient's size, the more sensitive NPV is. With a positive NPV, price always ranks first. Nothing is posted.",
};

const zhMethod =
  "年折旧 120,000.00，年税后营业现金流量 180,000.00，年金现值系数 3.7908，净现值 82,341.62；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。";
const enMethod =
  "Depreciation 120,000.00, after-tax operating cash flow 180,000.00 a year, annuity factor 3.7908, NPV 82,341.62; coefficient = % change in NPV ÷ % change in the variable (each +10% alone).";
const zhTop = "单价的敏感系数 34.53 绝对值最大，临界值 97.10，变动率 -2.90%。";
const enTop = "Price is the most sensitive (coefficient 34.53; break-even 97.10, change -2.90%).";
const zhFourFragile =
  "按本页口径，单价、销量、单位变动成本、年固定付现成本单独不利变动 10% 就会使净现值不为正。";
const enFourFragile =
  "On this page's basis, a 10% adverse change in price, volume, unit variable cost or fixed cash cost alone leaves NPV not positive.";

/** recompute-fama87.py: the sample, b, c and d, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: ma40.inputs,
    lengths: [464, 972],
    zh: [
      "初始投资 600,000.00，寿命 5 年（直线折旧、无残值）；年销量 10,000，单价 100.00，单位变动成本 60.00，年固定付现成本 200,000.00；所得税税率 25.00%，折现率 10.00%。",
      zhMethod,
      zhTop,
      "其次是单位变动成本（敏感系数 -20.72）：单位变动成本 60.00 高于单位边际贡献 40.00。",
      "按本页口径，单价、销量、单位变动成本单独不利变动 10% 就会使净现值不为正。",
    ],
    en: [
      "Investment 600,000.00, 5 years, straight-line, no salvage; volume 10,000 a year, price 100.00, unit variable cost 60.00, fixed cash cost 200,000.00 a year; tax 25.00%, discount rate 10.00%.",
      enMethod,
      enTop,
      "Next is unit variable cost (-20.72): 60.00 exceeds the unit contribution margin 40.00.",
      "On this page's basis, a 10% adverse change in price, volume or unit variable cost alone leaves NPV not positive.",
    ],
  },
  {
    name: "b",
    input: cases.volumeNext.inputs,
    lengths: [467, 999],
    zh: [
      "初始投资 600,000.00，寿命 5 年（直线折旧、无残值）；年销量 10,000，单价 100.00，单位变动成本 40.00，年固定付现成本 400,000.00；所得税税率 25.00%，折现率 10.00%。",
      zhMethod,
      zhTop,
      "其次是销量（敏感系数 20.72）：单位边际贡献 60.00 高于单位变动成本 40.00。",
      zhFourFragile,
    ],
    en: [
      "Investment 600,000.00, 5 years, straight-line, no salvage; volume 10,000 a year, price 100.00, unit variable cost 40.00, fixed cash cost 400,000.00 a year; tax 25.00%, discount rate 10.00%.",
      enMethod,
      enTop,
      "Next is volume (20.72): the unit contribution margin 60.00 exceeds the unit variable cost 40.00.",
      enFourFragile,
    ],
  },
  {
    name: "c",
    input: cases.tied.inputs,
    lengths: [478, 1024],
    zh: [
      "初始投资 600,000.00，寿命 5 年（直线折旧、无残值）；年销量 10,000，单价 100.00，单位变动成本 50.00，年固定付现成本 300,000.00；所得税税率 25.00%，折现率 10.00%。",
      zhMethod,
      zhTop,
      "销量与单位变动成本并列其次（敏感系数 17.26 与 -17.26）：单位边际贡献 50.00 等于单位变动成本。",
      zhFourFragile,
    ],
    en: [
      "Investment 600,000.00, 5 years, straight-line, no salvage; volume 10,000 a year, price 100.00, unit variable cost 50.00, fixed cash cost 300,000.00 a year; tax 25.00%, discount rate 10.00%.",
      enMethod,
      enTop,
      "Volume and unit variable cost tie next (17.26, -17.26): the unit contribution margin 50.00 equals the unit variable cost.",
      enFourFragile,
    ],
  },
  {
    name: "d",
    input: cases.robust.inputs,
    lengths: [453, 938],
    zh: [
      "初始投资 600,000.00，寿命 5 年（直线折旧、无残值）；年销量 10,000，单价 150.00，单位变动成本 80.00，年固定付现成本 200,000.00；所得税税率 25.00%，折现率 10.00%。",
      "年折旧 120,000.00，年税后营业现金流量 405,000.00，年金现值系数 3.7908，净现值 935,268.64；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。",
      "单价的敏感系数 4.56 绝对值最大，临界值 117.10，变动率 -21.93%。",
      "其次是单位变动成本（敏感系数 -2.43）：单位变动成本 80.00 高于单位边际贡献 70.00。",
      "按本页口径，各变量单独不利变动 10%，净现值仍为正。",
    ],
    en: [
      "Investment 600,000.00, 5 years, straight-line, no salvage; volume 10,000 a year, price 150.00, unit variable cost 80.00, fixed cash cost 200,000.00 a year; tax 25.00%, discount rate 10.00%.",
      "Depreciation 120,000.00, after-tax operating cash flow 405,000.00 a year, annuity factor 3.7908, NPV 935,268.64; coefficient = % change in NPV ÷ % change in the variable (each +10% alone).",
      "Price is the most sensitive (coefficient 4.56; break-even 117.10, change -21.93%).",
      "Next is unit variable cost (-2.43): 80.00 exceeds the unit contribution margin 70.00.",
      "On this page's basis, NPV stays positive after any single 10% adverse change.",
    ],
  },
] as const;

/**
 * Every placeholder as wide as the renderer can quote it (D1332 D990): the large amounts
 * 9,999,999.99, the unit amounts 9,999.99, Q 99,999, n 10, percentages 99.99, NPV 99,999,999.90,
 * the cash flow 219,988,999.78, A 9.9945, the coefficients ±10000.00, the price's break-even
 * 109,999.89 and its change -1000.00; a fragile list names all five variables.
 */
function lengthOf(language: Language, teaching: boolean, claims: ProjectSensitivityClaims) {
  const [large, unit, rate] = ["9999999.99", "9999.99", "99.99"];
  const input = {
    ...{ investment: large, life: "10", volume: "99999", price: unit },
    ...{ unitVariableCost: unit, fixedCost: large, taxRate: rate, discountRate: rate },
  };
  const row = (coefficient: string) => ({
    ...{ breakEven: "109999.89", change: "-1000.00", npvAtTenPercent: "0.00", coefficient },
  });
  const result = {
    ...{ contributionMargin: unit, depreciation: large, operatingCashFlow: "219988999.78" },
    ...{ netPresentValue: "99999999.90", annuityFactor: "9.9945" },
    variables: {
      ...{ price: row("10000.00"), volume: row("10000.00"), unitVariableCost: row("-10000.00") },
      ...{ fixedCost: row("-10000.00"), investment: row("-10000.00") },
    },
    claims,
  };
  const context = { scope: "projectSensitivity", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoProjectSensitivity", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("the inputs are quoted normalised: 0100 as 100.00, 05 as 5 years, 600000.0 as 600,000.00", () => {
    const spelled = withMa40({ price: "0100", life: "05", investment: "600000.0" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma40.inputs));
    expect(answer("zh", withMa40({ price: "100.00" }))).toContain(printed[0].zh[0]);
  });

  it("w quotes the widest inputs and figures, grouped", () => {
    expect(answer("en", cases.widest.inputs)).toContain(
      "Investment 9,999,999.99, 10 years, straight-line, no salvage; volume 99,999 a year, price 9,999.99, unit variable cost 9,790.00, fixed cash cost 9,999,999.99 a year; tax 0.00%, discount rate 0.01%.",
    );
    expect(answer("zh", cases.widest.inputs)).toContain(
      "年折旧 1,000,000.00，年税后营业现金流量 10,998,790.02，年金现值系数 9.9945，净现值 99,927,431.05；",
    );
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(projectSensitivityContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(methodPattern);
      expect(text).toMatch(topPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoProjectSensitivity teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma40.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma40.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.volumeNext.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every claim combination at the widest fits in both languages", () => {
    for (const text of everyAnswer(cases.widest.inputs))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, Combination[]> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = combinations.map((claims) => lengthOf(language, teaching, claims));
        bounds[key] = Math.max(...lengths);
        widest[key] = combinations.filter((_, at) => lengths[at] === bounds[key]).map(nameOf);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-40 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama87.py): widest at tie/fragile in both languages;
    // margin 124.
    expect(bounds).toEqual({ "zh+principles": 523, zh: 434, "en+principles": 1076, en: 846 });
    expect(widest).toEqual({
      "zh+principles": ["tie/fragile"],
      zh: ["tie/fragile"],
      "en+principles": ["tie/fragile"],
      en: ["tie/fragile"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(124);
  });

  it("D990: the search's starts cover all 6 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "projectSensitivity");
    if (!entry?.claim) throw new Error("projectSensitivity is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ProjectSensitivityInput);
    const seen = starts.map((input) => nameOf(projectSensitivityContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
