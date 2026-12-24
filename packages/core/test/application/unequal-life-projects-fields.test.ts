// FAMA-97 (D1362) AC 2 and 3: MA-45's field rules on the page and on the wire, and the one
// whole-set rule judged once every field is valid. Each field is judged on its own trimmed text
// (required → invalid → out_of_range), in Tab order; the schema is a strict object of exactly the
// seven text keys and reports the same codes.
import {
  calculateUnequalLifeProjects as calculate,
  unequalLifeProjectsFieldGroups,
  unequalLifeProjectsFieldIssue as issueOf,
  unequalLifeProjectsFieldRange,
  unequalLifeProjectsFields,
  unequalLifeProjectsFieldText,
  unequalLifeProjectsFieldWhole,
} from "@erp/core/contracts/unequal-life-projects";
import {
  unequalLifeProjectsInputSchema as schema,
} from "@erp/core/contracts/unequal-life-projects-schema";
import { ma45FieldErrors } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, contrast, sample, variant } from "../support/unequal-life-projects.ts";

describe("MA-45 field rules", () => {
  it.each([
    ["n1", "investmentA", "", "required"],
    ["n2", "annualCashFlowB", "   ", "required"],
    ["n3", "lifeA", "3.5", "invalid"],
    ["n4", "investmentB", "-100", "invalid"],
    ["n5", "discountRate", "10%", "invalid"],
    ["n6", "annualCashFlowA", "1".repeat(21), "invalid"],
    ["n7", "investmentA", "0", "out_of_range"],
    ["n8", "lifeB", "21", "out_of_range"],
    ["n9", "discountRate", "0.99", "out_of_range"],
    ["n10", "discountRate", "50.01", "out_of_range"],
    ["n11", "annualCashFlowB", "1.234", "invalid"],
  ] as const)("%s: %s = %j → %s", (_, field, text, code) => {
    expect(issueOf(field, text)).toBe(code);
    expect(codesOf(variant({ [field]: text }))).toEqual([`${field} ${code}`]);
  });

  it("n1–n11 as the textbook lists them", () => {
    for (const { inputs, issues } of ma45FieldErrors) expect(codesOf(inputs)).toEqual(issues);
  });

  it.each([
    ["investmentA", "0.01"],
    ["annualCashFlowB", "9999999.99"],
    ["lifeA", "1"],
    ["lifeB", "20"],
    ["discountRate", "1"],
    ["discountRate", "50"],
    ["investmentB", " 0160000.5 "],
  ] as const)("%s = %j is valid", (field, text) => {
    expect(issueOf(field, text)).toBeUndefined();
  });

  it("lives are whole: 3.0 is invalid, as is a third place on an amount", () => {
    expect([issueOf("lifeA", "3.0"), issueOf("investmentA", "100.001")]).toEqual([
      "invalid",
      "invalid",
    ]);
  });

  it("rejects signs, commas, percents, exponents and a lone point", () => {
    for (const text of ["+1", "1,000", "20%", "1e3", "1.", ".5", "１"])
      expect(issueOf("discountRate", text), text).toBe("invalid");
  });

  it("lists every problem in Tab order", () => {
    const input = variant({ discountRate: "x", investmentA: "", lifeB: "0" });
    expect(codesOf(input)).toEqual([
      "investmentA required",
      "lifeB out_of_range",
      "discountRate invalid",
    ]);
  });

  it("states each range and echoes a valid field", () => {
    expect(unequalLifeProjectsFieldRange("investmentA")).toEqual(["0.01", "9999999.99"]);
    expect(unequalLifeProjectsFieldRange("lifeB")).toEqual(["1", "20"]);
    expect(unequalLifeProjectsFieldRange("discountRate")).toEqual(["1.00", "50.00"]);
    expect([
      unequalLifeProjectsFieldText("discountRate", " 10 "),
      unequalLifeProjectsFieldText("lifeA", " 03 "),
      unequalLifeProjectsFieldText("investmentA", "100000"),
    ]).toEqual(["10.00", "3", "100000.00"]);
  });

  it("groups the fields as the page does: A, B, then discounting; only the lives are whole", () => {
    expect(unequalLifeProjectsFieldGroups).toEqual({
      projectA: ["investmentA", "annualCashFlowA", "lifeA"],
      projectB: ["investmentB", "annualCashFlowB", "lifeB"],
      discounting: ["discountRate"],
    });
    const whole = unequalLifeProjectsFields.filter(unequalLifeProjectsFieldWhole);
    expect(whole).toEqual(["lifeA", "lifeB"]);
  });
});

describe("MA-45 wire schema", () => {
  it("accepts exactly the seven text keys, in Tab order, that pass the field rules", () => {
    expect(schema.safeParse(sample).success).toBe(true);
    expect(Object.keys(sample)).toEqual([...unequalLifeProjectsFields]);
  });

  it("refuses a missing, an extra or a non-text key and an attached result", () => {
    const { discountRate: _, ...missing } = sample;
    for (const input of [
      missing,
      { ...sample, extra: "1" },
      { ...sample, lifeA: 3 },
      { ...sample, result: {} },
    ])
      expect(schema.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });

  it("reports each field issue at its path with the page's code", () => {
    const parsed = schema.safeParse(variant({ investmentA: "0", lifeB: "" }));
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["investmentA"], "out_of_range"],
      [["lifeB"], "required"],
    ]);
  });

  it("leaves the whole-set rule to the calculation", () => {
    expect(schema.safeParse(contrast("x1")).success).toBe(true);
  });
});

describe("MA-45 whole-set rule", () => {
  it.each(["x1", "x1p"] as const)("%s: equal lives are blocked", (name) => {
    expect(calculate(contrast(name))).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "same_life" }],
    });
  });

  it("equal lives written differently are still equal: 3 and 03", () => {
    expect(codesOf(variant({ lifeB: "03" }))).toEqual(["same_life"]);
  });

  it("lives one apart calculate: 3 and 4", () => {
    expect(codesOf(variant({ lifeB: "4" }))).toEqual([]);
  });

  it("field issues come before the rule", () => {
    expect(codesOf(variant({ lifeB: "3", investmentA: "" }))).toEqual(["investmentA required"]);
  });
});
