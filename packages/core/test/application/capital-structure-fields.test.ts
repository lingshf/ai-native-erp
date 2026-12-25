// FAMA-99 (D1365) AC 2 and 3: MA-46's field rules on the page and on the wire, and the two
// whole-set rules judged, in order, once every field is valid. Each field is judged on its own
// trimmed text of at most 20 characters (required → invalid → out_of_range), in Tab order; the
// schema is a strict object of exactly the thirteen text keys and reports the same codes.
import {
  CAPITAL_STRUCTURE_MAX_TEXT,
  calculateCapitalStructure as calculate,
  capitalStructureFieldGroups,
  capitalStructureFieldIssue as issueOf,
  capitalStructureFieldRange as rangeOf,
  capitalStructureFields,
  capitalStructureFieldText as textOf,
} from "@erp/core/contracts/capital-structure";
import { capitalStructureInputSchema } from "@erp/core/contracts/capital-structure-schema";
import { ma46FieldErrors, ma46RuleBreaks } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, contrast, sample, variant } from "../support/capital-structure.ts";

const schema = capitalStructureInputSchema;

describe("MA-46 field rules", () => {
  it.each([
    ["n1", "ebit", "", "required"],
    ["n2", "beta2", "   ", "required"],
    ["n3", "taxRate", "25%", "invalid"],
    ["n4", "debt3", "-100", "invalid"],
    ["n5", "beta1", "1.205", "invalid"],
    ["n6", "debt2", "1".repeat(21), "invalid"],
    ["n7", "ebit", "0", "out_of_range"],
    ["n8", "beta3", "0", "out_of_range"],
    ["n9", "riskFree", "20.01", "out_of_range"],
    ["n10", "debtRate1", "30.01", "out_of_range"],
    ["n11", "taxRate", "50.01", "out_of_range"],
    ["n12", "marketReturn", "40.01", "out_of_range"],
  ] as const)("%s: %s = %j → %s", (_, field, text, code) => {
    expect(issueOf(field, text)).toBe(code);
    expect(codesOf(variant({ [field]: text }))).toEqual([`${field} ${code}`]);
  });

  it("n1–n12 as the textbook lists them", () => {
    expect(ma46FieldErrors).toHaveLength(12);
    for (const { inputs, issues } of ma46FieldErrors) expect(codesOf(inputs)).toEqual(issues);
  });

  it.each([
    ["ebit", "0.01"],
    ["ebit", "999999999.99"],
    ["debt1", "0"],
    ["debt3", "999999999.99"],
    ["taxRate", "0"],
    ["taxRate", "50"],
    ["riskFree", "0"],
    ["marketReturn", "40"],
    ["beta1", "0.01"],
    ["beta2", "5"],
    ["debtRate2", "30"],
    ["debt2", " 01000000.5 "],
  ] as const)("%s = %j is valid", (field, text) => {
    expect(issueOf(field, text)).toBeUndefined();
  });

  it("just past the bounds is out of range: EBIT 1,000,000,000 and beta 5.01", () => {
    expect([issueOf("ebit", "1000000000"), issueOf("beta2", "5.01")]).toEqual([
      "out_of_range",
      "out_of_range",
    ]);
  });

  it("rejects signs, commas, percents, exponents, a third place and a lone point", () => {
    for (const text of ["+1", "-0", "1,000", "6%", "1e3", "1.234", "1.", ".5", "１"])
      expect(issueOf("riskFree", text), text).toBe("invalid");
  });

  it("trims before the length check: 20 characters pass, 21 are invalid", () => {
    const twenty = "0".repeat(CAPITAL_STRUCTURE_MAX_TEXT - 1).concat("1");
    expect([issueOf("ebit", ` ${twenty} `), issueOf("ebit", `0${twenty}`)]).toEqual([
      undefined,
      "invalid",
    ]);
  });

  it("lists every problem in Tab order", () => {
    const input = variant({ beta3: "x", ebit: "", debtRate2: "31" });
    expect(codesOf(input)).toEqual(["ebit required", "debtRate2 out_of_range", "beta3 invalid"]);
  });

  it("states each range and echoes a valid field to two places", () => {
    expect(rangeOf("ebit")).toEqual(["0.01", "999999999.99"]);
    expect(rangeOf("debt2")).toEqual(["0.00", "999999999.99"]);
    expect(rangeOf("taxRate")).toEqual(["0.00", "50.00"]);
    expect(rangeOf("riskFree")).toEqual(["0.00", "20.00"]);
    expect(rangeOf("marketReturn")).toEqual(["0.00", "40.00"]);
    expect(rangeOf("debtRate3")).toEqual(["0.00", "30.00"]);
    expect(rangeOf("beta1")).toEqual(["0.01", "5.00"]);
    expect([textOf(" 01000000.5 "), textOf("1.2"), textOf("25")]).toEqual([
      "1000000.50",
      "1.20",
      "25.00",
    ]);
  });

  it("groups the fields as the page does: company and market, then plans 1 to 3", () => {
    expect(capitalStructureFieldGroups).toEqual({
      market: ["ebit", "taxRate", "riskFree", "marketReturn"],
      plan1: ["debt1", "debtRate1", "beta1"],
      plan2: ["debt2", "debtRate2", "beta2"],
      plan3: ["debt3", "debtRate3", "beta3"],
    });
    expect(capitalStructureFields).toEqual(Object.values(capitalStructureFieldGroups).flat());
  });
});

describe("MA-46 wire schema", () => {
  it("accepts exactly the thirteen text keys, in Tab order, that pass the field rules", () => {
    expect(schema.safeParse(sample).success).toBe(true);
    expect(Object.keys(sample)).toEqual([...capitalStructureFields]);
  });

  it("refuses a missing, an extra or a non-text key and an attached result", () => {
    const { beta3: _, ...missing } = sample;
    for (const input of [
      missing,
      { ...sample, extra: "1" },
      { ...sample, ebit: 5000000 },
      { ...sample, result: {} },
    ])
      expect(schema.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });

  it("reports each field issue at its path with the page's code", () => {
    const parsed = schema.safeParse(variant({ ebit: "0", beta2: "" }));
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["ebit"], "out_of_range"],
      [["beta2"], "required"],
    ]);
  });

  it("refuses every field error n1–n12", () => {
    for (const { inputs, issues } of ma46FieldErrors)
      expect(schema.safeParse(inputs).success, issues.join(", ")).toBe(false);
  });

  it("leaves the whole-set rules to the calculation", () => {
    for (const { inputs } of ma46RuleBreaks) expect(schema.safeParse(inputs).success).toBe(true);
  });
});

describe("MA-46 whole-set rules", () => {
  it.each([
    ["x1", "market_not_above_risk_free"],
    ["x2", "market_not_above_risk_free"],
    ["x3", "interest_not_below_ebit"],
    ["x4", "interest_not_below_ebit"],
    ["x5", "market_not_above_risk_free"],
  ] as const)("%s: blocked by %s", (name, code) => {
    expect(calculate(contrast(name))).toEqual({ status: "invalid", issues: [{ path: [], code }] });
  });

  it("x1–x5 as the textbook lists them", () => {
    expect(ma46RuleBreaks).toHaveLength(5);
    for (const { inputs, issues } of ma46RuleBreaks) expect(codesOf(inputs)).toEqual(issues);
  });

  it("an equal market return written differently is still equal: 6 and 6.00", () => {
    expect(codesOf(variant({ marketReturn: "6.00" }))).toEqual(["market_not_above_risk_free"]);
  });

  it("a market return one hundredth above the risk-free rate calculates", () => {
    expect(codesOf(variant({ marketReturn: "6.01" }))).toEqual([]);
  });

  it("any plan's interest at EBIT breaks the rule, plan 1's too; x3′ just below does not", () => {
    const plan1AtEbit = variant({ debt1: "50000000", debtRate1: "10" });
    expect(codesOf(plan1AtEbit)).toEqual(["interest_not_below_ebit"]);
    expect(codesOf(contrast("x3p"))).toEqual([]);
  });

  it("field issues come before the rules", () => {
    expect(codesOf(variant({ marketReturn: "6", ebit: "" }))).toEqual(["ebit required"]);
  });
});
