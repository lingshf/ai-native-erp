// FAMA-93 (D1348) AC 2 and 3: MA-43's field rules on the page and on the wire, and the two
// whole-set rules judged in order once every field is valid. Each field is judged on its own
// trimmed text (required → invalid → out_of_range), in Tab order; the schema is a strict object of
// exactly the thirteen text keys and reports the same codes.
import {
  calculateSafetyStock as calculate,
  safetyStockFieldIssue as issueOf,
  safetyStockFieldRange,
  safetyStockFields,
  safetyStockFieldText,
} from "@erp/core/contracts/safety-stock";
import { safetyStockInputSchema as schema } from "@erp/core/contracts/safety-stock-schema";
import { describe, expect, it } from "vitest";
import { codesOf, distribution, sample, variant } from "../support/safety-stock.ts";

describe("MA-43 field rules", () => {
  it.each([
    ["n1", "ordersPerYear", "", "required"],
    ["n2", "stockoutCostPerUnit", "   ", "required"],
    ["n3", "demand1", "80.5", "invalid"],
    ["n4", "probability2", "-0", "invalid"],
    ["n5", "carryingCostPerUnit", "1e3", "invalid"],
    ["n6", "demand3", "1".repeat(21), "invalid"],
    ["n7", "ordersPerYear", "0", "out_of_range"],
    ["n8", "probability3", "100.01", "out_of_range"],
    ["n9", "demand5", "10000000", "out_of_range"],
    ["n10", "stockoutCostPerUnit", "1000000", "out_of_range"],
  ] as const)("%s: %s = %j → %s", (_, field, text, code) => {
    expect(issueOf(field, text)).toBe(code);
    expect(codesOf(variant({ [field]: text }))).toEqual([`${field} ${code}`]);
  });

  it.each([
    ["demand1", "0"],
    ["demand5", "9999999"],
    ["probability1", "0.00"],
    ["probability1", "100"],
    ["probability4", " 05.5 "],
    ["ordersPerYear", "0.01"],
    ["ordersPerYear", "9999.99"],
    ["stockoutCostPerUnit", "0"],
    ["carryingCostPerUnit", "999999.99"],
    ["demand2", " 090 "],
  ] as const)("%s = %j is valid", (field, text) => {
    expect(issueOf(field, text)).toBeUndefined();
  });

  it("a demand level is whole: 90.0 is invalid, as are 12.345 orders", () => {
    expect([issueOf("demand2", "90.0"), issueOf("ordersPerYear", "12.345")]).toEqual([
      "invalid",
      "invalid",
    ]);
  });

  it("rejects signs, commas, percents and a lone point", () => {
    for (const text of ["+1", "1,000", "25%", "1.", ".5", "１"])
      expect(issueOf("carryingCostPerUnit", text), text).toBe("invalid");
  });

  it("lists every problem in Tab order", () => {
    const input = variant({ probability5: "x", ordersPerYear: "", demand1: "-1" });
    expect(codesOf(input)).toEqual([
      "ordersPerYear required",
      "demand1 invalid",
      "probability5 invalid",
    ]);
  });

  it("states each range and echoes a valid field", () => {
    expect(safetyStockFieldRange("ordersPerYear")).toEqual(["0.01", "9999.99"]);
    expect(safetyStockFieldRange("carryingCostPerUnit")).toEqual(["0.00", "999999.99"]);
    expect(safetyStockFieldRange("demand3")).toEqual(["0", "9999999"]);
    expect(safetyStockFieldRange("probability3")).toEqual(["0.00", "100.00"]);
    expect([
      safetyStockFieldText("probability4", " 05.5 "),
      safetyStockFieldText("demand2", " 090 "),
    ]).toEqual(["5.50", "90"]);
  });
});

describe("MA-43 wire schema", () => {
  it("accepts exactly the thirteen text keys, in Tab order, that pass the field rules", () => {
    expect(schema.safeParse(sample).success).toBe(true);
    expect(Object.keys(sample)).toEqual([...safetyStockFields]);
  });

  it("refuses a missing, an extra or a non-text key and an attached result", () => {
    const { demand3: _, ...missing } = sample;
    for (const input of [
      missing,
      { ...sample, extra: "1" },
      { ...sample, demand3: 100 },
      { ...sample, result: {} },
    ])
      expect(schema.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });

  it("reports each field issue at its path with the page's code", () => {
    const parsed = schema.safeParse(variant({ ordersPerYear: "0", demand5: "" }));
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["ordersPerYear"], "out_of_range"],
      [["demand5"], "required"],
    ]);
  });

  it("leaves the whole-set rules to the calculation", () => {
    expect(schema.safeParse(variant({ probability5: "4.99" })).success).toBe(true);
  });
});

describe("MA-43 whole-set rules, in order", () => {
  const STEPS = ["80", "90", "100", "110", "120"];
  it.each([
    ["x1", { probability5: "4.99" }, ["probability_sum"]],
    ["x1′", { probability5: "5.01" }, ["probability_sum"]],
    ["x2", { demand4: "100" }, ["levels_not_increasing"]],
    [
      "x2″",
      { ...distribution(STEPS, ["5", "20", "75", "0", "0"]), demand5: "105" },
      ["levels_not_increasing"],
    ],
    [
      "x1+x2",
      distribution(["120", "110", "100", "90", "80"], ["5", "20", "50", "20", "6"]),
      ["probability_sum"],
    ],
  ] as const)("%s → %j", (_, changes, codes) => {
    expect(codesOf(variant(changes))).toEqual(codes);
  });

  it("a broken rule is the issue without a field and nothing else", () => {
    expect(calculate(variant({ probability5: "4.99" }))).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "probability_sum" }],
    });
  });
});
