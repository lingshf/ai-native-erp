// FAMA-76 (D1310) AC 2: MA-33's field rules — n1 (every field required), n2 (each bound just
// outside is out_of_range, each bound itself legal), n3 (60.001, `30%`, `10000.0`, `-0` and 21
// characters are invalid), trimming before the 20-character limit, the order required → invalid →
// out_of_range, the texts that read as the sample, and the strict nine-key wire schema (n3′),
// which accepts exactly what the fields accept. There is no whole-set rule.
import {
  calculateProductPricing,
  productPricingFieldRange,
  productPricingFieldText,
  productPricingFields,
} from "@erp/core/contracts/product-pricing";
import { productPricingInputSchema } from "@erp/core/contracts/product-pricing-schema";
import { describe, expect, it } from "vitest";
import {
  codesOf,
  figuresOf,
  productPricingCases,
  sampleInput,
  withSample,
} from "../support/product-pricing.ts";

const at = (field: string, text: string) => codesOf(withSample({ [field]: text }));
const accepts = (input: unknown) => productPricingInputSchema.safeParse(input).success;

/** Each field's lowest and highest legal text and n2's texts just outside. */
const bounds = [
  ["directMaterials", "0.01", "999999.99", "0", "1000000"],
  ["directLabour", "0", "999999.99", "-0.01", "1000000"],
  ["variableOverhead", "0", "999999.99", "-0.01", "1000000.00"],
  ["fixedOverhead", "0", "999999999.99", "-0.01", "1000000000"],
  ["quantity", "1", "9999999", "0", "10000000"],
  ["fullCostMarkup", "0", "500", "-0.01", "500.01"],
  ["variableCostMarkup", "0", "1000.00", "-0.01", "1000.01"],
  ["targetPrice", "0.01", "9999999.99", "0", "10000000"],
  ["targetMargin", "0", "99.99", "-0.01", "100"],
] as const;

/** n3: each invalid text and the field it is typed into. */
const invalid = [
  ["directMaterials", "60.001"],
  ["fullCostMarkup", "30%"],
  ["quantity", "10000.0"],
  ["directLabour", "-0"],
  ["fixedOverhead", "000000000000400000.00"],
] as const;

describe("MA-33 field rules (cases n1–n3)", () => {
  it.each(productPricingFields)("n1: %s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateProductPricing(withSample({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("n2: %s %s and %s are legal, %s and %s out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    const outside = field === "directMaterials" || field === "quantity" || field === "targetPrice";
    expect(at(field, under)).toEqual([`${field} ${outside ? "out_of_range" : "invalid"}`]);
    expect(at(field, over)).toEqual([`${field} out_of_range`]);
  });

  it("n2: the book's list, all at once, comes back out_of_range in Tab order", () => {
    const n2 = {
      directMaterials: "0",
      directLabour: "1000000",
      variableOverhead: "10",
      fixedOverhead: "1000000000",
      quantity: "0",
      fullCostMarkup: "500.01",
      variableCostMarkup: "1000.01",
      targetPrice: "0",
      targetMargin: "100",
    };
    const fields = productPricingFields.filter((field) => field !== "variableOverhead");
    expect(codesOf(n2)).toEqual(fields.map((field) => `${field} out_of_range`));
    expect(at("quantity", "10000000")).toEqual(["quantity out_of_range"]);
  });

  it.each(invalid)("n3: %s %s is invalid, no result", (field, text) => {
    expect(at(field, text)).toEqual([`${field} invalid`]);
  });

  it("the stated ranges", () => {
    expect(productPricingFields.map(productPricingFieldRange)).toEqual([
      ["0.01", "999999.99"],
      ["0.00", "999999.99"],
      ["0.00", "999999.99"],
      ["0.00", "999999999.99"],
      ["1", "9999999"],
      ["0.00", "500.00"],
      ["0.00", "1000.00"],
      ["0.01", "9999999.99"],
      ["0.00", "99.99"],
    ]);
  });
});

describe("MA-33 field rules: text forms, length and order", () => {
  it.each(["abc", "1e3", "1,000.00", "+2", "2.", ".5", "2 000", "--1", "-"])(
    "%s is invalid",
    (text) => {
      expect(at("directMaterials", text)).toEqual(["directMaterials invalid"]);
    },
  );

  it("the text is trimmed before its length: 20 characters with blanks are legal", () => {
    const twenty = "00000000000400000.00";
    expect(twenty).toHaveLength(20);
    expect(at("fixedOverhead", `  ${twenty}\t`)).toEqual([]);
    expect(at("fixedOverhead", `0${twenty}`)).toEqual(["fixedOverhead invalid"]);
  });

  it("required → invalid → out_of_range: each field reports its first problem, in Tab order", () => {
    const all = {
      directMaterials: "0",
      directLabour: "x",
      variableOverhead: "",
      fixedOverhead: "1000000000.001",
      quantity: "10000.0",
      fullCostMarkup: "30%",
      variableCostMarkup: " ",
      targetPrice: "0",
      targetMargin: "100",
    };
    expect(codesOf(all)).toEqual([
      "directMaterials out_of_range",
      "directLabour invalid",
      "variableOverhead required",
      "fixedOverhead invalid",
      "quantity invalid",
      "fullCostMarkup invalid",
      "variableCostMarkup required",
      "targetPrice out_of_range",
      "targetMargin out_of_range",
    ]);
  });

  it('"010000", "030" and "30.0" read as the sample', () => {
    const input = withSample({ quantity: "010000", fullCostMarkup: "030", targetMargin: "25.0" });
    const { rows } = productPricingCases.sample;
    expect(figuresOf(input)).toEqual(figuresOf(sampleInput));
    expect(figuresOf(input).fullCostPlusPrice).toBe(rows[3]);
    expect(productPricingFieldText("quantity", "010000")).toBe("10000");
    expect(productPricingFieldText("fullCostMarkup", "030")).toBe("30.00");
    expect(productPricingFieldText("fullCostMarkup", "30.0")).toBe("30.00");
  });
});

describe("MA-33 wire schema (D1310 ③)", () => {
  const texts = [
    ...bounds.flatMap(([field, ...values]) => values.map((text) => [field, text] as const)),
    ...invalid,
    ["quantity", "010000"],
    ["fullCostMarkup", "030"],
    ["fullCostMarkup", "30.0"],
    ["targetPrice", ""],
    ["targetMargin", " 25 "],
  ] as const;

  it.each(texts)("%s %j: the schema accepts exactly what the fields accept", (field, text) => {
    const input = withSample({ [field]: text });
    expect(accepts(input)).toBe(codesOf(input).length === 0);
  });

  it("n3′: rejects an extra key, a missing key, a result and a number", () => {
    const { targetMargin: _, ...missing } = sampleInput;
    expect(accepts(sampleInput)).toBe(true);
    expect(accepts({ ...sampleInput, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...sampleInput, result: figuresOf(sampleInput) })).toBe(false);
    expect(accepts({ ...sampleInput, quantity: 10000 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = productPricingInputSchema.safeParse(
      withSample({ directMaterials: "", fullCostMarkup: "30%", targetMargin: "100" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["directMaterials required", "fullCostMarkup invalid", "targetMargin out_of_range"],
    );
  });
});
