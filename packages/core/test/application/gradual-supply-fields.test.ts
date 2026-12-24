// FAMA-95 (D1353) AC 2 and 3: MA-44's field rules on the page and on the wire, and the one
// whole-set rule judged once every field is valid. Each field is judged on its own trimmed text
// (required → invalid → out_of_range), in Tab order; the schema is a strict object of exactly the
// eight text keys and reports the same codes.
import {
  calculateGradualSupply as calculate,
  gradualSupplyFieldIssue as issueOf,
  gradualSupplyFieldRange,
  gradualSupplyFields,
  gradualSupplyFieldText,
} from "@erp/core/contracts/gradual-supply";
import { gradualSupplyInputSchema as schema } from "@erp/core/contracts/gradual-supply-schema";
import { describe, expect, it } from "vitest";
import { codesOf, contrast, sample, variant } from "../support/gradual-supply.ts";

describe("MA-44 field rules", () => {
  it.each([
    ["n1", "annualDemand", "", "required"],
    ["n2", "setupCost", "   ", "required"],
    ["n3", "annualDemand", "3600.5", "invalid"],
    ["n4", "dailyUsage", "-0", "invalid"],
    ["n5", "makeUnitCost", "1e3", "invalid"],
    ["n6", "orderCost", "1".repeat(21), "invalid"],
    ["n7", "buyUnitPrice", "0", "out_of_range"],
    ["n8", "carryingRate", "100.01", "out_of_range"],
    ["n9", "annualDemand", "10000000", "out_of_range"],
    ["n10", "dailyOutput", "1000000", "out_of_range"],
  ] as const)("%s: %s = %j → %s", (_, field, text, code) => {
    expect(issueOf(field, text)).toBe(code);
    expect(codesOf(variant({ [field]: text }))).toEqual([`${field} ${code}`]);
  });

  it.each([
    ["annualDemand", "1"],
    ["annualDemand", "9999999"],
    ["carryingRate", "0.01"],
    ["carryingRate", "100"],
    ["dailyUsage", " 010.5 "],
    ["setupCost", "0.01"],
    ["buyUnitPrice", "999999.99"],
  ] as const)("%s = %j is valid", (field, text) => {
    expect(issueOf(field, text)).toBeUndefined();
  });

  it("annual demand is whole: 3600.0 is invalid, as is a third place", () => {
    expect([issueOf("annualDemand", "3600.0"), issueOf("setupCost", "600.001")]).toEqual([
      "invalid",
      "invalid",
    ]);
  });

  it("rejects signs, commas, percents and a lone point", () => {
    for (const text of ["+1", "1,000", "20%", "1.", ".5", "１"])
      expect(issueOf("carryingRate", text), text).toBe("invalid");
  });

  it("lists every problem in Tab order", () => {
    const input = variant({ buyUnitPrice: "x", annualDemand: "", dailyOutput: "0" });
    expect(codesOf(input)).toEqual([
      "annualDemand required",
      "dailyOutput out_of_range",
      "buyUnitPrice invalid",
    ]);
  });

  it("states each range and echoes a valid field", () => {
    expect(gradualSupplyFieldRange("annualDemand")).toEqual(["1", "9999999"]);
    expect(gradualSupplyFieldRange("carryingRate")).toEqual(["0.01", "100.00"]);
    expect(gradualSupplyFieldRange("dailyOutput")).toEqual(["0.01", "999999.99"]);
    expect([
      gradualSupplyFieldText("carryingRate", " 20 "),
      gradualSupplyFieldText("annualDemand", " 03600 "),
    ]).toEqual(["20.00", "3600"]);
  });
});

describe("MA-44 wire schema", () => {
  it("accepts exactly the eight text keys, in Tab order, that pass the field rules", () => {
    expect(schema.safeParse(sample).success).toBe(true);
    expect(Object.keys(sample)).toEqual([...gradualSupplyFields]);
  });

  it("refuses a missing, an extra or a non-text key and an attached result", () => {
    const { orderCost: _, ...missing } = sample;
    for (const input of [
      missing,
      { ...sample, extra: "1" },
      { ...sample, orderCost: 10 },
      { ...sample, result: {} },
    ])
      expect(schema.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });

  it("reports each field issue at its path with the page's code", () => {
    const parsed = schema.safeParse(variant({ annualDemand: "0", buyUnitPrice: "" }));
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["annualDemand"], "out_of_range"],
      [["buyUnitPrice"], "required"],
    ]);
  });

  it("leaves the whole-set rule to the calculation", () => {
    expect(schema.safeParse(contrast("x1")).success).toBe(true);
  });
});

describe("MA-44 whole-set rule", () => {
  it.each(["x1", "x2"] as const)("%s: daily output not above daily usage is blocked", (name) => {
    expect(calculate(contrast(name))).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "output_not_above_usage" }],
    });
  });

  it("x3: daily output just above daily usage calculates", () => {
    expect(codesOf(contrast("x3"))).toEqual([]);
  });

  it("field issues come before the rule", () => {
    expect(codesOf(variant({ dailyOutput: "10", setupCost: "" }))).toEqual(["setupCost required"]);
  });
});
