// FAMA-65 (D1258) AC 3, 5, 6 and 7: the interpret scope's whitelist (exactly seven result keys,
// each plan five, three claims, no status or a_p), the whole-set rule refused before the model is
// asked, the request-scope wiring (registry, server schema, request check), each claim value's
// words against the 三端措辞 table — what it says and what it never says, over every fixed case —
// and the fixed principle's three sentences in Chinese and English.
import { type FinancialLeverageInput, financialLeveragePrinciple } from "@erp/core/application";
import {
  ma27Contrasts as contrasts,
  ma27Edges as edges,
  ma27FinancialLeverage as ma27,
  ma27RuleBreaks,
  withMa27,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  financialLeverageInstructions,
  financialLeverageScope,
} from "../../src/application/ai-interpret-scopes/financial-leverage.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/financial-leverage.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "financialLeverage", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  financialLeverageScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim; `shownTie` = none is the absence of the unrounded note. */
const markers = {
  zh: {
    choice: {
      debt: "增加债务（方案乙）的每股收益更高",
      equity: "增发股票（方案甲）的每股收益更高",
      indifferent: "两方案的每股收益相等",
    },
    shownTie: { eps: "按四位小数显示都是", ebit: "按分显示都是", none: "" },
    leverageDefined: {
      both: "财务杠杆系数：方案甲",
      equityOnly: "方案乙的息税前利润不高于",
      neither: "两方案的息税前利润都不高于",
    },
    unrounded: "未舍入",
  },
  en: {
    choice: {
      debt: "additional debt (plan B) gives the higher EPS",
      equity: "new shares (plan A) give the higher EPS",
      indifferent: "both plans give the same EPS",
    },
    shownTie: { eps: "to four places", ebit: "to the cent", none: "" },
    leverageDefined: {
      both: "Financial leverage: plan A",
      equityOnly: "Under plan B,",
      neither: "Under both plans,",
    },
    unrounded: "unrounded",
  },
} as const;
const never = {
  zh: /最优资本结构|企业价值|加权平均资本成本|风险偏好|股价|财务杠杆风险|破产|财务困境|MM|权衡理论|优序融资|显示值之积|相差 0\.01/u,
  en: /optimal capital structure|firm value|weighted average|risk preference|share price|financial risk|bankrupt|distress|\bMM\b|trade-off|pecking|differ by 0\.01/iu,
};
/** Two figures compared: never said when EBIT and EBIT* show the same. */
const comparedFigures = { zh: /\d (?:高于|低于)/u, en: /\d is (?:above|below)/u };

const cases = [
  ["sample", ma27.inputs],
  ...Object.entries({ ...contrasts, ...edges }).map(([name, example]) => [name, example.inputs]),
] as [string, FinancialLeverageInput][];

describe("MA-27 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const words = markers[language];
      const { leverage, choice } = claimText(language, input);
      for (const [value, phrase] of Object.entries(words.choice))
        expect(choice.includes(phrase), phrase).toBe(value === claims.choice);
      for (const [value, phrase] of Object.entries(words.leverageDefined))
        expect(leverage.includes(phrase), phrase).toBe(value === claims.leverageDefined);
      for (const value of ["eps", "ebit"] as const)
        expect(choice.includes(words.shownTie[value])).toBe(value === claims.shownTie);
      expect(choice.includes(words.unrounded)).toBe(claims.shownTie !== "none");
      if (claims.shownTie === "ebit") expect(choice).not.toMatch(comparedFigures[language]);
      expect(`${leverage}${choice}`).not.toMatch(never[language]);
    }
  });

  it("an EPS tie adds to the choice sentence; an EBIT tie replaces it", () => {
    expect(claimText("zh", contrasts.justAbove.inputs).choice).toBe(
      "预计息税前利润 1,500,000.01 高于每股收益无差别点 1,500,000.00，增加债务（方案乙）的每股收益更高；两方案每股收益按四位小数显示都是 0.7500，差异来自未舍入的值。",
    );
    expect(claimText("zh", edges.ebitTieEquity.inputs).choice).toBe(
      "预计息税前利润与每股收益无差别点按分显示都是 1.00；按未舍入的值，息税前利润略低于无差别点，增发股票（方案甲）的每股收益更高，差异来自未舍入的值。",
    );
  });

  it("the fixed principle is the task book's three sentences, never the forbidden words", () => {
    expect(financialLeveragePrinciple("zh")).toEqual([
      "经营杠杆系数等于边际贡献除以息税前利润；财务杠杆系数等于息税前利润除以扣除利息与税前优先股股利后的余额；总杠杆系数是两者之积。",
      "每股收益无差别点是两种筹资方式每股收益相等时的息税前利润。",
      "预计息税前利润高于无差别点时债务筹资的每股收益更高，低于时股权筹资更高；这只比较每股收益，不考虑风险。",
    ]);
    expect(financialLeveragePrinciple("en")).toEqual([
      "DOL is contribution margin over EBIT; DFL is EBIT over what remains after interest and pre-tax preferred dividends; DTL is their product.",
      "The EPS indifference point is the EBIT at which both financing plans give the same EPS.",
      "Above the point debt financing gives the higher EPS, below it equity does; this compares EPS only, not risk.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(financialLeveragePrinciple(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-27 interpret scope (D1258)", () => {
  it("the context result is the seven-key whitelist, each plan five keys, the claims three", async () => {
    const context = await read(ma27.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma27.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "ebit",
      "operatingLeverage",
      "indifferenceEbit",
      "indifferenceEps",
      "equityPlan",
      "debtPlan",
      "claims",
    ]);
    const planKeys = ["interest", "shares", "eps", "financialLeverage", "totalLeverage"];
    expect([Object.keys(result.equityPlan), Object.keys(result.debtPlan)]).toEqual([
      planKeys,
      planKeys,
    ]);
    expect(Object.keys(result.claims)).toEqual(["choice", "leverageDefined", "shownTie"]);
    const { status: _, ...whitelisted } = ma27.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"threshold"|"a_?[AB]"|"k_?p"/iu);
  });

  it("a plan whose leverage is not applicable sends null for both of its ratios", async () => {
    const { result } = await read(contrasts.debtNotApplicable.inputs);
    if ("status" in result) throw new Error("expected figures");
    expect(result.debtPlan).toMatchObject({ financialLeverage: null, totalLeverage: null });
  });

  it("accepts exactly the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => financialLeverageScope.accepts(request(input) as never);
    expect(accepts(ma27.inputs)).toBe(true);
    expect(accepts({ ...ma27.inputs, result: ma27.expected })).toBe(false);
    expect(accepts(withMa27({ contributionMargin: "" }))).toBe(false);
    expect(accepts(ma27RuleBreaks[0]?.inputs)).toBe(true);
  });

  it.each(ma27RuleBreaks.map((rule) => [rule.inputs.fixedOperatingCost, rule] as const))(
    "F %s: refused with ebit_not_positive, no claims",
    async (_, rule) => {
      const context = await read(rule.inputs);
      expect(financialLeverageScope.refusal(context as never)).toEqual([
        { path: [], code: "ebit_not_positive" },
      ]);
      expect(financialLeverageScope.claims(context as never)).toBe("");
    },
  );

  it("a calculated result is not refused; the Copilot claims instruction reads result.claims", async () => {
    const context = await read(contrasts.debtNotApplicable.inputs, "en");
    expect(financialLeverageScope.refusal(context as never)).toBeUndefined();
    const instruction = financialLeverageScope.claims(context as never);
    expect(instruction).toContain("Under plan B,");
    expect(instruction).toContain("plan A's is 4.00");
    expect(instruction).toContain(markers.en.choice.equity);
    expect(instruction).not.toContain(markers.en.choice.debt);
    for (const sentence of financialLeveragePrinciple("en"))
      expect(financialLeverageInstructions).toContain(sentence);
  });
});

describe("MA-27 request-scope wiring (D1258)", () => {
  it("the registry's financialLeverage entry is this scope", () => {
    expect(interpretScopes.financialLeverage).toBe(financialLeverageScope);
    expect(checkedInterpretRequest(request(ma27.inputs) as never)).toBe(financialLeverageScope);
  });

  it("the request check refuses a field issue or an extra key", () => {
    for (const input of [withMa27({ newShares: "" }), { ...ma27.inputs, note: "" }])
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
  });

  it("the server schema takes the strict eight keys and refuses a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma27.inputs)).toBe(true);
    expect(parses(ma27RuleBreaks[0]?.inputs)).toBe(true);
    expect(parses({ ...ma27.inputs, result: ma27.expected })).toBe(false);
    expect(parses(withMa27({ taxRate: "1.001" }))).toBe(false);
  });
});
