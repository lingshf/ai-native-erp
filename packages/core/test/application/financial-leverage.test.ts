// FAMA-65 (D1258) AC 1, 3, 4, 5 and 7: MA-27's hand-calculated sample, contrasts b–x0 and h, the
// rounding edges h2, z, z+, q1–q3 and n3′ and the width witnesses, to the last place in every key
// and its order (each title names what its case catches), the whole-set rule ri and ri+, a fixed
// witness for each of the twelve reachable branches, the strict eight-key wire schema and the
// Claim 渲染清单 row by row in Chinese and English, figures grouped as the page shows them.
import { calculateFinancialLeverage, financialLeverageInputSchema } from "@erp/core/application";
import {
  ma27Contrasts as contrasts,
  ma27Edges as edges,
  ma27FinancialLeverage as ma27,
  ma27Inputs,
  ma27RuleBreaks,
  withMa27,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  branchOf,
  claimText,
  everyBranch,
  figuresOf,
  ruleCodesOf,
} from "../support/financial-leverage.ts";

const examples = { ...contrasts, ...edges };
type Name = "sample" | keyof typeof examples;
const guards: Record<Name, string> = {
  sample: "sample: debt, both plans' leverage applies",
  indifferent: "b: EBIT = EBIT* is indifferent, EPS equal",
  equity: "c: EBIT below EBIT* chooses equity",
  justAbove: "c+: one cent above EBIT* is debt though the EPS show the same",
  justBelow: "c−: one cent below EBIT* is equity though the EPS show the same",
  debtNotApplicable: "d: plan B's leverage is not applicable, its EPS negative",
  debtAtEdge: "e: EBIT = a_B is still not applicable",
  debtJustApplicable: "e+: one cent above a_B applies",
  neitherAtEdge: "f: EBIT = a_A, neither applies",
  equityJustApplicable: "f+: one cent above a_A applies",
  neither: "g: neither plan's leverage applies",
  noPreferred: "p0: no preferred dividends",
  noPreferredNoTax: "p0t: with PD 0 the tax rate leaves EBIT* unchanged",
  noTax: "t0: T 0 does not gross up the preferred dividends",
  noFixedCharges: "x0: no fixed costs or charges, every leverage 1.00",
  productDiffers: "h: total leverage is rounded from the exact value, not DOL × DFL shown",
  productDiffersWidely: "h2: the gap to DOL × DFL shown is not limited to 0.01",
  ebitTieEquity: "z: EBIT and EBIT* both show 1.00, equity",
  ebitTieDebt: "z+: EBIT and EBIT* both show 1.00, debt",
  epsTieEquityOnly: "q1: both EPS show 0.0000, plan B not applicable",
  ebitTieEquityOnly: "q2: EBIT* shows as EBIT, plan B not applicable",
  epsTieNeither: "q3: both EPS show −0.0100, neither applies",
  twentyCharacters: "n3′: 20 characters calculate the sample",
  widestOperatingLeverage: "wDOL: DOL 17 characters",
  widestEquityLeverage: "wA: plan A's leverage 22 characters",
  widestDebtLeverage: "wB: plan B's leverage 22 characters",
  widestIndifference: "wS: EBIT* 29 characters",
  widestEps: "wE: the widest positive EPS",
  lowestEps: "wN: the widest negative EPS, 19 characters",
};
const cases = [["sample", ma27] as const, ...Object.entries(examples)].map(
  ([name, example]) => [guards[name as Name], example] as const,
);
const accepts = (input: unknown) => financialLeverageInputSchema.safeParse(input).success;

describe("MA-27 financial leverage and the EPS indifference point", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(figuresOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it.each(ma27RuleBreaks.map((rule, index) => [index ? "ri+ (F = M + 0.01)" : "ri (F = M)", rule]))(
    "%s: EBIT not positive is the whole-set rule, without a field",
    (_, rule) => {
      expect(ruleCodesOf(rule.inputs)).toEqual(["ebit_not_positive"]);
      expect(calculateFinancialLeverage(rule.inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "ebit_not_positive" }],
      });
    },
  );

  it("one cent of EBIT calculates: the rule is EBIT ≤ 0, not a margin", () => {
    expect(figuresOf(withMa27({ fixedOperatingCost: "2999999.99" })).ebit).toBe("0.01");
  });

  it("the sample, c+, z+, b, c, c−, z, d, q1, q2, g and q3 witness the twelve reachable branches", () => {
    const witnesses = [
      ma27,
      contrasts.justAbove,
      edges.ebitTieDebt,
      contrasts.indifferent,
      contrasts.equity,
      contrasts.justBelow,
      edges.ebitTieEquity,
      contrasts.debtNotApplicable,
      edges.epsTieEquityOnly,
      edges.ebitTieEquityOnly,
      contrasts.neither,
      edges.epsTieNeither,
    ];
    expect(witnesses.map(({ inputs }) => branchOf(inputs))).toEqual(everyBranch);
  });

  it("at EBIT* both plans give EPS*, and plan B's financial leverage is the higher", () => {
    const { equityPlan, debtPlan, indifferenceEps } = figuresOf(contrasts.indifferent.inputs);
    expect([equityPlan.eps, debtPlan.eps]).toEqual([indifferenceEps, indifferenceEps]);
    expect(Number(debtPlan.financialLeverage)).toBeGreaterThan(
      Number(equityPlan.financialLeverage),
    );
  });

  it("the widths are reached: DOL 17, leverage 22, EBIT* 29 and EPS 19 characters grouped", () => {
    const width = (value: string | null) => value?.replace(/\B(?=(\d{3})+\.)/gu, ",").length;
    const { widestOperatingLeverage, widestEquityLeverage, widestIndifference, lowestEps } = edges;
    expect(width(widestOperatingLeverage.expected.operatingLeverage)).toBe(17);
    expect(width(widestEquityLeverage.expected.equityPlan.totalLeverage)).toBe(22);
    expect(width(widestIndifference.expected.indifferenceEbit)).toBe(29);
    expect(width(lowestEps.expected.debtPlan.eps)).toBe(19);
  });
});

describe("MA-27 wire schema (D1258)", () => {
  it("accepts every input the page accepts: leading zeros, whole numbers, blanks, 20 characters", () => {
    expect(accepts(ma27.inputs)).toBe(true);
    expect(accepts(withMa27({ contributionMargin: "3000000", taxRate: "025.0" }))).toBe(true);
    expect(accepts(edges.twentyCharacters.inputs)).toBe(true);
    expect(accepts(withMa27({ contributionMargin: "  00000000003000000.00  " }))).toBe(true);
  });

  it("accepts a broken whole-set rule: that is answered 200 with invalid, not 400", () => {
    expect(accepts(ma27RuleBreaks[0]?.inputs)).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number, a field issue and 21 characters", () => {
    const { newInterest: _, ...missing } = ma27Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma27Inputs, result: ma27.expected })).toBe(false);
    expect(accepts({ ...ma27Inputs, note: "" })).toBe(false);
    expect(accepts({ ...ma27Inputs, existingShares: 1000000 })).toBe(false);
    expect(accepts(withMa27({ contributionMargin: "" }))).toBe(false);
    expect(accepts(withMa27({ contributionMargin: "000000000003000000.00" }))).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = financialLeverageInputSchema.safeParse(
      withMa27({ contributionMargin: "-0", newShares: "1.5" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["contributionMargin out_of_range", "newShares invalid"],
    );
  });
});

describe("MA-27 Claim 渲染清单 (D1253 ②)", () => {
  const zh = (input: typeof ma27.inputs) => claimText("zh", input);
  const en = (input: typeof ma27.inputs) => claimText("en", input);

  it("debt, none (sample): EBIT* 1,500,000.00 and additional debt, no unrounded note", () => {
    expect(zh(ma27.inputs).choice).toContain("1,500,000.00");
    expect(zh(ma27.inputs).choice).toContain("增加债务");
    expect(zh(ma27.inputs).choice).not.toContain("未舍入");
    expect(en(ma27.inputs).choice).toContain("additional debt (plan B)");
    expect(en(ma27.inputs).choice).not.toContain("unrounded");
  });

  it("equity (c): new shares, never additional debt", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.equity.inputs).choice);
    expect(cn).toContain("增发股票");
    expect(cn).not.toContain("增加债务");
    expect(english).toContain("new shares (plan A)");
    expect(english).not.toContain("additional debt");
  });

  it("indifferent (b): equal EPS of 0.7500, neither plan higher", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.indifferent.inputs).choice);
    expect(cn).toContain("每股收益相等");
    expect(cn).toContain("0.7500");
    expect(cn).not.toContain("更高");
    expect(english).toContain("the same EPS, 0.7500");
    expect(english).not.toContain("higher");
  });

  it("eps tie (c+): both EPS show 0.7500 and the difference is unrounded", () => {
    expect(zh(contrasts.justAbove.inputs).choice).toContain("显示都是 0.7500");
    expect(zh(contrasts.justAbove.inputs).choice).toContain("未舍入");
    expect(en(contrasts.justAbove.inputs).choice).toContain("shows as 0.7500 to four places");
  });

  it("ebit tie (z, z+): both show 1.00, slightly below or above, never 1.00 compared to 1.00", () => {
    const z = zh(edges.ebitTieEquity.inputs).choice;
    expect(z).toContain("按分显示都是 1.00");
    expect(z).toContain("略低于");
    expect(z).not.toContain("1.00 低于 1.00");
    const zPlus = zh(edges.ebitTieDebt.inputs).choice;
    expect(zPlus).toContain("略高于");
    expect(zPlus).toContain("增加债务");
    expect(en(edges.ebitTieEquity.inputs).choice).toContain("slightly below the point");
    expect(en(edges.ebitTieEquity.inputs).choice).not.toMatch(/1\.00 is (?:above|below)/u);
  });

  it("both (sample): the four leverage figures 1.23, 1.45, 2.31 and 2.73", () => {
    expect(zh(ma27.inputs).leverage).toBe(
      "财务杠杆系数：方案甲 1.23，方案乙 1.45；总杠杆系数：方案甲 2.31，方案乙 2.73。",
    );
    expect(en(ma27.inputs).leverage).not.toContain("not applicable");
  });

  it("equityOnly (d): plan B not applicable, no plan B figure", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.debtNotApplicable.inputs).leverage);
    expect(cn).toContain("方案乙");
    expect(cn).toContain("不适用");
    expect(cn).toContain("方案甲为 4.00");
    expect(english).toContain("plan A's is 4.00");
    for (const text of [cn, english]) expect(text).not.toContain("30.00");
  });

  it("neither (g): both not applicable, no leverage figure at all", () => {
    const [cn, english] = [zh, en].map((say) => say(contrasts.neither.inputs).leverage);
    expect(cn).toContain("都不适用");
    expect(english).toContain("not applicable to either");
    for (const text of [cn, english]) expect(text).not.toMatch(/\d/u);
  });

  it("the sample's two sentences in full", () => {
    expect(zh(ma27.inputs).choice).toBe(
      "预计息税前利润 1,600,000.00 高于每股收益无差别点 1,500,000.00，增加债务（方案乙）的每股收益更高。",
    );
  });
});
