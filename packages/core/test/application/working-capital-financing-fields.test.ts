// FAMA-91 (D1341) AC 4: MA-42's field rules on the page and on the wire. Each field is judged on
// its own trimmed text (required → invalid → out_of_range), in Tab order; the schema is a strict
// object of exactly the six text keys and reports the same codes.
import {
  workingCapitalFinancingFieldIssue as issueOf,
  workingCapitalFinancingFieldRange,
  workingCapitalFinancingFields,
  workingCapitalFinancingFieldText,
} from "@erp/core/contracts/working-capital-financing";
import { workingCapitalFinancingInputSchema as schema } from "@erp/core/contracts/working-capital-financing-schema";
import { describe, expect, it } from "vitest";
import { codesOf, sample, variant } from "../support/working-capital-financing.ts";

describe("MA-42 field rules", () => {
  it.each([
    ["n1", "longTermAssets", "", "required"],
    ["n2", "equity", "   ", "required"],
    ["n3", "longTermDebt", "-1", "invalid"],
    ["n4", "volatileCurrentAssets", "1.234", "invalid"],
    ["n5", "operatingCurrentLiabilities", "1e3", "invalid"],
    ["n6", "equity", "1".repeat(21), "invalid"],
    ["n7", "stableCurrentAssets", "0", "out_of_range"],
    ["n8", "longTermAssets", "1000000000", "out_of_range"],
  ] as const)("%s: %s = %j → %s", (_, field, text, code) => {
    expect(issueOf(field, text)).toBe(code);
    expect(codesOf(variant({ [field]: text }))).toEqual([`${field} ${code}`]);
  });

  it.each([
    ["longTermAssets", "0"],
    ["volatileCurrentAssets", "0.00"],
    ["stableCurrentAssets", "0.01"],
    ["equity", "999999999.99"],
    ["longTermDebt", " 0100.5 "],
  ] as const)("%s = %j is valid", (field, text) => {
    expect(issueOf(field, text)).toBeUndefined();
  });

  it("rejects signs, commas, percents and a lone point; -0 is invalid", () => {
    for (const text of ["-0", "+1", "4,000,000", "25%", "1.", ".5", "１"])
      expect(issueOf("equity", text), text).toBe("invalid");
  });

  it("lists every problem in Tab order", () => {
    const input = variant({ operatingCurrentLiabilities: "x", longTermAssets: "", equity: "-1" });
    expect(codesOf(input)).toEqual([
      "longTermAssets required",
      "equity invalid",
      "operatingCurrentLiabilities invalid",
    ]);
  });

  it("states each range and echoes a valid field to two places", () => {
    expect(workingCapitalFinancingFieldRange("stableCurrentAssets")).toEqual([
      "0.01",
      "999999999.99",
    ]);
    expect(workingCapitalFinancingFieldRange("volatileCurrentAssets")).toEqual([
      "0.00",
      "999999999.99",
    ]);
    expect(workingCapitalFinancingFieldText(" 0100.5 ")).toBe("100.50");
  });
});

describe("MA-42 wire schema", () => {
  it("accepts exactly the six text keys that pass the field rules", () => {
    expect(schema.safeParse(sample).success).toBe(true);
    expect(Object.keys(sample)).toEqual([...workingCapitalFinancingFields]);
  });

  it("refuses a missing, an extra or a non-text key and an attached result", () => {
    const { equity: _, ...missing } = sample;
    for (const input of [
      missing,
      { ...sample, extra: "1" },
      { ...sample, equity: 4000000 },
      { ...sample, result: {} },
    ])
      expect(schema.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });

  it("reports each field issue at its path with the page's code", () => {
    const parsed = schema.safeParse(variant({ stableCurrentAssets: "0", equity: "" }));
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["stableCurrentAssets"], "out_of_range"],
      [["equity"], "required"],
    ]);
  });

  it("leaves the whole-set rules to the calculation", () => {
    expect(schema.safeParse(variant({ longTermAssets: "7500000.01" })).success).toBe(true);
  });
});
