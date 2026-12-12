import type { AiInterpretContext } from "@erp/core/application";
import { calculateDeferredTax } from "@erp/core/application";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoDeferredTax } from "../src/demo-ai-deferred-tax.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  type Fa11SignGroup,
  fa11SignForbidden,
  fa11SignGroupOf,
  fa11SignGroups,
} from "../../core/test/support/fa11-sign-inputs.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { offsetZero, sameSideOffset } from "./support/audit-10-counterexamples.ts";

// FAMA-28 (D1025): the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof calculateDeferredTax>[0];
const answer = (inputs: Inputs) => demoDeferredTax({ result: calculateDeferredTax(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "deferredTax",
  teaching,
  language,
  inputs: fa11.inputs,
  result: calculateDeferredTax(fa11.inputs),
});
const ZERO_ZH = "递延所得税净额为零，所得税费用等于当期所得税";
const TOTALS_EQUAL_ZH =
  "递延所得税资产和负债的期初、期末合计分别相等，递延所得税为零，所得税费用等于当期所得税。";
const TOTALS_EQUAL_EN =
  "The deferred tax asset and liability totals are each the same at the start and the end of the period, so the deferred tax is zero and the income tax expense equals the current tax.";
const closing = (item: string, closingCarrying: string, closingTaxBase: string) => ({
  item,
  openingCarrying: "0.00",
  openingTaxBase: "0.00",
  closingCarrying,
  closingTaxBase,
});
/** Equal movements of both sides: ΔDTA = ΔDTL = +25.00, so the net deferred tax is zero. */
const equalMovements: Inputs = {
  taxRate: "25.00",
  accountingProfit: "1000.00",
  nonDeductibleExpenses: "0.00",
  exemptIncome: "0.00",
  items: [closing("receivable", "0.00", "100.00"), closing("fixedAsset", "100.00", "0.00")],
};

describe("demoDeferredTax", () => {
  it("quotes 1020000.00, 255000.00, -2500.00 and 252500.00 in order, in both languages", () => {
    const { zh, en } = answer(fa11.inputs);
    for (const { text } of [zh, en]) {
      const at = ["1020000.00", "255000.00", "-2500.00", "252500.00"].map((f) => text.indexOf(f));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("所得税费用小于应交所得税");
    expect(zh.text).toContain("按税率计算的理论值 252500.00 元等于所得税费用");
    expect(en.text).toContain("The expense is below the tax payable");
    expect(en.text).toContain("equals the theoretical 252500.00");
  });

  it("says the totals are unchanged, not that nothing moved, when both are 0.00 (case 1)", () => {
    const { zh, en } = answer(fa11Contrasts.noDifferences.inputs);
    expect(zh.text).toContain(TOTALS_EQUAL_ZH);
    expect(zh.text).not.toContain("没有暂时性差异变动");
    expect(en.text).toContain(TOTALS_EQUAL_EN);
  });

  it("says the asset and liability offset when both move by the same 25.00", () => {
    const result = calculateDeferredTax(equalMovements);
    expect(result).toMatchObject({
      deferredTaxAsset: { movement: "25.00" },
      deferredTaxLiability: { movement: "25.00" },
      deferredEffect: "zero",
    });
    const { zh } = answer(equalMovements);
    expect(zh.text).toContain(ZERO_ZH);
    expect(zh.text).toContain("本期都增加 25.00 元，相互抵消");
    expect(zh.text).not.toContain("没有暂时性差异变动");
  });

  it("explains an expense above the tax payable (case 2)", () => {
    const { zh, en } = answer(fa11Contrasts.signFlip.inputs);
    expect(zh.text).toContain("所得税费用大于应交所得税");
    expect(en.text).toContain("The expense is above the tax payable");
  });

  it("explains the rounding difference of -0.0025 (case 5)", () => {
    const { zh, en } = answer(fa11Contrasts.rounding.inputs);
    expect(zh.text).toContain(
      "各项目余额与当期所得税分别舍入到分，所以与按税率计算的理论值差 -0.0025",
    );
    expect(en.text).toContain("each rounded to the cent");
    expect(en.text).toContain("by -0.0025");
  });

  it("adds the principles only in teaching mode, contrasted with FA-10", () => {
    const zh = demoInterpretAnswer(context(true));
    for (const term of ["计税基础", "应纳税暂时性差异", "可抵扣暂时性差异", "资产负债表债务法"])
      expect(zh).toContain(term);
    expect(zh).toContain("永久性差异不产生递延所得税");
    expect(zh).toContain("FA-10 利润分配的起点");
    expect(demoInterpretAnswer(context(true, "en"))).toContain("FA-10");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("keeps only the general text for a tax loss (case 3)", () => {
    const { zh } = answer(fa11Contrasts.taxLoss.inputs);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("-40000.00");
  });
});

// AUDIT-05 (D1152, FA11-2): a benefit names no cause beyond the two movements.
describe("demoDeferredTax, benefit without a cause (AUDIT-05)", () => {
  const dtlReversalOnly: Inputs = {
    taxRate: "25.00",
    accountingProfit: "1000000.00",
    nonDeductibleExpenses: "0.00",
    exemptIncome: "0.00",
    items: [
      {
        item: "fixedAsset",
        openingCarrying: "120000.00",
        openingTaxBase: "100000.00",
        closingCarrying: "100000.00",
        closingTaxBase: "100000.00",
      },
    ],
  };

  it("says only the two directions when only a liability reverses", () => {
    expect(calculateDeferredTax(dtlReversalOnly)).toMatchObject({ deferredEffect: "benefit" });
    const { zh, en } = answer(dtlReversalOnly);
    expect(zh.text).toContain("负债本期减少 5000.00 元，两项变动的净影响即上文的递延所得税");
    expect(en.text).toContain("the liability fell by 5000.00; their net effect");
    expect(zh.text).not.toContain("可抵扣差异增加多于");
    expect(en.text).not.toContain("deductible differences grew");
  });
});

// AUDIT-10 (D1159, FA11-3): a zero net deferred tax, told apart by the two totals' movements.
describe("demoDeferredTax, zero net deferred tax (AUDIT-10)", () => {
  const offsetZh =
    "递延所得税资产与负债本期都增加 5000.00 元，相互抵消，递延所得税净额为零，所得税费用等于当期所得税；两者仍分别确认。";
  const offsetEn =
    "The deferred tax asset and liability both rose by 5000.00, so they offset, the net deferred tax is zero and the income tax expense equals the current tax; each is still recognised.";

  it("speaks only of the totals when items on one side offset", () => {
    const result = calculateDeferredTax(sameSideOffset);
    expect(result).toMatchObject({
      deferredTaxAsset: { movement: "0.00" },
      deferredTaxLiability: { movement: "0.00" },
    });
    const { zh, en } = answer(sameSideOffset);
    expect(zh.text).toContain(TOTALS_EQUAL_ZH);
    expect(en.text).toContain(TOTALS_EQUAL_EN);
    for (const said of ["没有变动", "没有暂时性差异变动"]) expect(zh.text).not.toContain(said);
    expect(TOTALS_EQUAL_EN).not.toContain("moved");
  });

  it("says both totals rose by the 5000.00 that offsets", () => {
    const { zh, en } = answer(offsetZero);
    expect(zh.text).toContain(offsetZh);
    expect(en.text).toContain(offsetEn);
    expect(zh.text).not.toContain(TOTALS_EQUAL_ZH);
  });

  it("keeps the sample's benefit sentence", () => {
    const { zh, en } = answer(fa11.inputs);
    for (const sentence of [TOTALS_EQUAL_ZH, offsetZh]) expect(zh.text).not.toContain(sentence);
    for (const sentence of [TOTALS_EQUAL_EN, offsetEn]) expect(en.text).not.toContain(sentence);
  });
});

// FA11-SIGN (D1172): every direction group, in both languages, with teaching on and off.
const signText = (group: Fa11SignGroup, language: "zh" | "en", teaching: boolean) =>
  demoInterpretAnswer({
    scope: "deferredTax",
    teaching,
    language,
    inputs: group.inputs,
    result: calculateDeferredTax(group.inputs),
  });
const signed = (movement: string) => movement.startsWith("-");
const unsigned = (movement: string) => movement.replace(/^-/, "");
const zhSide = (name: string, movement: string) =>
  movement === "0.00"
    ? `${name}本期合计不变`
    : `${name}本期${signed(movement) ? "减少" : "增加"} ${unsigned(movement)} 元`;
const enSide = (name: string, movement: string) =>
  movement === "0.00"
    ? `the ${name} total was unchanged`
    : `the ${name} ${signed(movement) ? "fell" : "rose"} by ${unsigned(movement)}`;
/** The phrases each group's answer must say, per the task book's wording table. */
function expectedPhrases(group: Fa11SignGroup, language: "zh" | "en"): string[] {
  const { effect, liability, asset } = group;
  if (effect === "zero" && liability === "0.00")
    return [language === "zh" ? TOTALS_EQUAL_ZH : TOTALS_EQUAL_EN];
  if (effect === "zero") {
    const both = signed(asset) ? ["都减少", "both fell by"] : ["都增加", "both rose by"];
    return language === "zh"
      ? [`本期${both[0]} ${unsigned(asset)} 元，相互抵消`]
      : [`${both[1]} ${unsigned(asset)}, so they offset`];
  }
  return language === "zh"
    ? [
        zhSide("递延所得税资产", asset),
        zhSide("负债", liability),
        "两项变动的净影响即上文的递延所得税",
      ]
    : group.effect === "expense"
      ? [enSide("deferred tax liability", liability), enSide("asset", asset), "their net effect"]
      : [enSide("deferred tax asset", asset), enSide("liability", liability), "their net effect"];
}
/** The forbidden phrases for a group: comparisons and signs always, offsets and "no movement" by case. */
function forbiddenPhrases(group: Fa11SignGroup): readonly string[] {
  const { comparison, signed: signedWords, offset, noMovement } = fa11SignForbidden;
  const unchangedSide = group.liability === "0.00" || group.asset === "0.00";
  return [
    ...comparison,
    ...signedWords,
    ...(group.effect === "zero" ? [] : offset),
    ...(unchangedSide ? noMovement : []),
    ...(group.effect === "zero" && group.liability === "0.00"
      ? ["增加", "减少", " rose ", " fell "]
      : []),
  ];
}

describe("FA11-SIGN direction wording", () => {
  describe.each(fa11SignGroups)("$name", (group) => {
    it.each([
      ["zh", false],
      ["zh", true],
      ["en", false],
      ["en", true],
    ] as const)(
      "%s, teaching %s: says each direction and never the signed comparison",
      (language, teaching) => {
        const text = signText(group, language, teaching);
        for (const phrase of expectedPhrases(group, language)) expect(text).toContain(phrase);
        for (const phrase of forbiddenPhrases(group)) expect(text).not.toContain(phrase);
        if (group.effect === "expense") {
          expect(text).toContain(
            language === "zh" ? "所得税费用大于应交所得税" : "The expense is above the tax payable",
          );
        }
      },
    );
  });
});

describe("FA11-SIGN search registration", () => {
  it("starts the length search in every direction group", () => {
    const entry = searchEntries.find(({ scope }) => scope === "deferredTax");
    const reached = new Set(
      startsOf(entry as (typeof searchEntries)[number]).map(({ inputs }) =>
        fa11SignGroupOf(inputs as Inputs),
      ),
    );
    for (const group of fa11SignGroups) expect(reached).toContain(fa11SignGroupOf(group.inputs));
  });
});
