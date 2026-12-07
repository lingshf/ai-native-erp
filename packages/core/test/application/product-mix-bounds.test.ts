// FAMA-24 (D993, D900) AC 2: MA-12's product count, ties, precision at the limits, and each field
// rule's N and N+1, for the calculation and for the request schema.
import { describe, expect, it } from "vitest";
import {
  calculateProductMix,
  productMixFieldIssue,
  productMixInputSchema,
  type ProductMixProduct,
} from "@erp/core/contracts/product-mix";
import { ma12ProductMix as ma12 } from "@erp/core/textbook";

const product = (label: string, fields: Partial<ProductMixProduct> = {}): ProductMixProduct => ({
  label,
  unitPrice: "10.00",
  unitVariableCost: "0.00",
  resourcePerUnit: "1.00",
  maxDemand: "1",
  ...fields,
});
const rows = (count: number) => Array.from({ length: count }, (_, i) => product(`P${i + 1}`));
const withProducts = (products: readonly ProductMixProduct[]) => ({ ...ma12.inputs, products });

describe("MA-12 product count", () => {
  it.each([1, 8])("calculates %i products", (count) => {
    expect(calculateProductMix(withProducts(rows(count)))).toMatchObject({ status: "value" });
  });

  it.each([0, 9])("refuses %i products as products_out_of_range", (count) => {
    expect(calculateProductMix(withProducts(rows(count)))).toEqual({
      status: "invalid",
      issues: [{ code: "products_out_of_range" }],
    });
  });
});

describe("MA-12 calculation bounds", () => {
  it("keeps the input order between two products earning the same 20.00 an hour", () => {
    const a = product("A", { unitPrice: "40.00", resourcePerUnit: "2.00", maxDemand: "2" });
    const b = product("B", { unitPrice: "20.00", resourcePerUnit: "1.00", maxDemand: "2" });
    const plan = (products: ProductMixProduct[]) => {
      const result = calculateProductMix({ ...withProducts(products), capacity: "3.00" });
      if (result.status !== "value") throw new Error("invalid");
      return result.products.map(({ label, rank, quantity }) => [label, rank, quantity]);
    };
    expect(plan([a, b])).toEqual([
      ["A", 1, 1],
      ["B", 2, 1],
    ]);
    expect(plan([b, a])).toEqual([
      ["B", 1, 2],
      ["A", 2, 0],
    ]);
  });

  it("floors the units 0.10 hours allow at 0.03 hours each", () => {
    const tiny = product("T", { resourcePerUnit: "0.03", maxDemand: "100" });
    const result = calculateProductMix({ ...withProducts([tiny]), capacity: "0.10" });
    expect(result).toMatchObject({
      products: [{ quantity: 3, hoursUsed: "0.09", contributionPerHour: "333.33" }],
      totals: { idleHours: "0.01", nextContributionPerHour: "333.33" },
    });
  });

  it("adds eight products at every field's limit without overflow or rounding", () => {
    const top = product("x".repeat(40), {
      unitPrice: "1000000000.00",
      resourcePerUnit: "0.01",
      maxDemand: "1000000",
    });
    const inputs = {
      products: Array(8).fill(top),
      capacity: "1000000.00",
      fixedCosts: "1000000000000.00",
    };
    expect(calculateProductMix(inputs)).toMatchObject({
      products: Array(8).fill({
        contributionPerHour: "100000000000.00",
        quantity: 1000000,
        contribution: "1000000000000000.00",
      }),
      totals: {
        hoursUsed: "80000.00",
        idleHours: "920000.00",
        contribution: "8000000000000000.00",
        profit: "7999000000000000.00",
        nextContributionPerHour: null,
        extraHourContribution: "0.00",
      },
      byUnitContribution: { difference: "0.00" },
    });
  });

  it("still adds the extra hour when the capacity is at its limit", () => {
    const slow = product("S", { resourcePerUnit: "1.00", maxDemand: "1000000" });
    const result = calculateProductMix({ ...withProducts([slow]), capacity: "1000000.00" });
    expect(result).toMatchObject({ totals: { extraHourContribution: "0.00" } });
    const short = calculateProductMix({ ...withProducts([slow]), capacity: "999999.00" });
    expect(short).toMatchObject({ totals: { extraHourContribution: "10.00" } });
  });
});

describe("MA-12 field rules, N and N+1", () => {
  it.each([
    ["label", "x".repeat(40), undefined],
    ["label", "x".repeat(41), "invalid_label"],
    ["label", "x", undefined],
    ["label", "", "invalid_label"],
    ["unitPrice", "1000000000.00", undefined],
    ["unitPrice", "1000000000.01", "too_large"],
    ["unitVariableCost", "0.12", undefined],
    ["unitVariableCost", "0.123", "invalid_decimal"],
    ["resourcePerUnit", "0.01", undefined],
    ["resourcePerUnit", "0", "too_small"],
    ["resourcePerUnit", "10000", undefined],
    ["resourcePerUnit", "10000.01", "too_large"],
    ["maxDemand", "1000000", undefined],
    ["maxDemand", "1000001", "too_large"],
    ["maxDemand", "1.5", "invalid_integer"],
    ["capacity", "1000000.00", undefined],
    ["capacity", "1000000.01", "too_large"],
    ["capacity", "0.00", "too_small"],
    ["fixedCosts", "1000000000000.00", undefined],
    ["fixedCosts", "1000000000000.01", "too_large"],
  ] as const)("%s %j → %s", (field, value, code) => {
    expect(productMixFieldIssue(field, value)).toBe(code);
  });

  it("names the row and field of each problem in the form's order", () => {
    const broken = withProducts([product("A"), product("", { maxDemand: "1.5" })]);
    expect(calculateProductMix({ ...broken, capacity: "0" })).toEqual({
      status: "invalid",
      issues: [
        { field: "capacity", code: "too_small" },
        { row: 2, field: "label", code: "invalid_label" },
        { row: 2, field: "maxDemand", code: "invalid_integer" },
      ],
    });
  });
});

describe("MA-12 request schema", () => {
  const parses = (inputs: object) => productMixInputSchema.safeParse(inputs).success;

  it("accepts 16 products for the calculation to refuse, and refuses 17", () => {
    expect(parses(withProducts(rows(16)))).toBe(true);
    expect(parses(withProducts(rows(17)))).toBe(false);
  });

  it("refuses an unknown key, a result sent along, and a 41-unit label at its path", () => {
    expect(parses({ ...ma12.inputs, result: ma12.expected })).toBe(false);
    expect(parses(withProducts([{ ...product("A"), extra: "1" } as ProductMixProduct]))).toBe(
      false,
    );
    const long = productMixInputSchema.safeParse(withProducts([product("x".repeat(41))]));
    expect(long.error?.issues.map(({ path }) => path)).toContainEqual(["products", 0, "label"]);
  });
});
