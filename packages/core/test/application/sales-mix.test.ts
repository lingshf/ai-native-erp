// FAMA-53 (D1174) AC 1–3: MA-22's hand-calculated figures and contrasts 2–9 and 11–17 in every key
// and its order; case 2's revenue rounded once; case 10's field rules and the strict wire schema;
// and each claim value against its counterexample, the unreachable combinations included. The
// claim words are in sales-mix-claims.test.ts, properties over random input in
// sales-mix-properties.test.ts.
import { calculateSalesMix, type SalesMixInput, salesMixInputSchema } from "@erp/core/application";
import {
  ma22Contrasts as contrasts,
  ma22FieldErrors,
  ma22Inputs,
  ma22OneProduct,
  ma22SalesMix as ma22,
  ma22SevenProducts,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

const codesOf = (input: SalesMixInput) => {
  const result = calculateSalesMix(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
};
const claimsOf = (name: keyof typeof contrasts | "sample") => {
  const inputs = name === "sample" ? ma22.inputs : contrasts[name].inputs;
  const result = calculateSalesMix(inputs);
  if (result.status !== "calculated") throw new Error(`no figures for ${name}`);
  return result.claims;
};
const cents = (value: string) => BigInt(value.replace(".", ""));

describe("MA-22 sales mix", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateSalesMix(ma22.inputs))).toBe(JSON.stringify(ma22.expected));
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateSalesMix(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("2: the revenue is Q·S rounded once, not the shown units times their prices", () => {
    const { breakEven } = contrasts.mix.expected;
    const prices = contrasts.mix.inputs.products.map(({ price }) => cents(price));
    // Units in hundredths times prices in cents: ten-thousandths of a yuan.
    const fromShown = breakEven.units.reduce(
      (total, units, at) => total + cents(units) * (prices[at] ?? 0n),
      0n,
    );
    expect(fromShown).toBe(3_858_759_000n);
    expect(cents(breakEven.revenue) * 100n).toBe(3_858_750_000n);
  });
});

describe("MA-22 field rules", () => {
  it("10: the count, a mix of 0 and of 1,000, a price of three places", () => {
    expect(codesOf(ma22OneProduct)).toEqual(["products out_of_range"]);
    expect(codesOf(ma22SevenProducts)).toEqual(["products out_of_range"]);
    expect(codesOf(ma22FieldErrors)).toEqual([
      "products.0.price invalid",
      "products.1.mix out_of_range",
      "products.2.mix out_of_range",
    ]);
  });

  it("each field by its own rule; a blank target is sent as null", () => {
    const product = (cells: object) => ({
      ...ma22Inputs,
      products: [{ ...ma22Inputs.products[0], ...cells }, ma22Inputs.products[1]],
    });
    expect(codesOf(product({ price: "" }))).toEqual(["products.0.price required"]);
    expect(codesOf(product({ variableCost: "1000000.00" }))).toEqual([
      "products.0.variableCost out_of_range",
    ]);
    expect(codesOf(product({ variableCost: "999999.99" }))).toEqual([]);
    expect(codesOf(product({ mix: "" }))).toEqual(["products.0.mix required"]);
    expect(codesOf(product({ mix: "2.0" }))).toEqual(["products.0.mix invalid"]);
    expect(codesOf(product({ mix: "02" }))).toEqual(["products.0.mix invalid"]);
    expect(codesOf({ ...ma22Inputs, fixedCosts: "1000000000.00" })).toEqual([
      "fixedCosts out_of_range",
    ]);
    expect(codesOf({ ...ma22Inputs, targetProfit: "1000000000.00" })).toEqual([
      "targetProfit out_of_range",
    ]);
    expect(codesOf({ ...ma22Inputs, targetProfit: " " })).toEqual(["targetProfit invalid"]);
    expect(codesOf({ ...ma22Inputs, targetProfit: "-1.00" })).toEqual([
      "targetProfit out_of_range",
    ]);
  });

  it("the wire schema takes exactly the three inputs and carries the codes", () => {
    const fails = (input: unknown) => !salesMixInputSchema.safeParse(input).success;
    const { targetProfit: _, ...withoutTarget } = ma22Inputs;
    expect(fails({ ...ma22Inputs, result: ma22.expected })).toBe(true);
    expect(fails(withoutTarget)).toBe(true);
    expect(fails({ ...ma22Inputs, products: [{ ...ma22Inputs.products[0], name: "A" }] })).toBe(
      true,
    );
    expect(fails({ ...ma22Inputs, fixedCosts: "1".repeat(21) })).toBe(true);
    expect(fails(ma22OneProduct)).toBe(true);
    expect(fails(ma22SevenProducts)).toBe(true);
    expect(salesMixInputSchema.parse(ma22Inputs)).toEqual(ma22Inputs);
    const none = { ...ma22Inputs, targetProfit: null };
    expect(salesMixInputSchema.parse(none)).toEqual(none);
    const messages = salesMixInputSchema
      .safeParse(ma22FieldErrors)
      .error?.issues.map(({ path, message }) => [path, message]);
    expect(messages?.[0]).toEqual([["products", 0, "price"], "invalid"]);
  });
});

describe("MA-22 claims (S63 rules 23, 27 and 31)", () => {
  // Each value with the cases the task book gives as its own.
  it.each([
    ["breakEven", "positive", "sample"],
    ["breakEven", "zeroFixed", "zeroFixed"],
    ["breakEven", "flatLoss", "flatLoss"],
    ["breakEven", "growingLoss", "growingLoss"],
    ["breakEven", "everyVolume", "everyVolume"],
    ["breakEven", "everyVolume", "everyVolumeZeroTarget"],
    ["breakEven", "onlyAtZero", "onlyAtZero"],
    ["breakEven", "onlyAtZero", "onlyAtZeroZeroTarget"],
    ["margins", "allPositive", "sample"],
    ["margins", "someZero", "zeroMargin"],
    ["margins", "someNegative", "negativeMargin"],
    ["ratio", "shown", "sample"],
    ["ratio", "roundsToZero", "widest"],
    ["ratio", "notApplicable", "growingLoss"],
    ["target", "notEntered", "notEntered"],
    ["target", "entered", "sample"],
    ["target", "entered", "zeroTarget"],
    ["target", "equalsBreakEven", "everyVolumeZeroTarget"],
    ["target", "equalsBreakEven", "onlyAtZeroZeroTarget"],
    ["target", "unreachable", "growingLoss"],
    ["target", "unreachable", "flatLoss"],
    ["target", "unreachable", "everyVolume"],
    ["target", "unreachable", "onlyAtZero"],
    ["target", "unreachable", "growingLossZeroTarget"],
  ] as const)("%s is %s in %s", (claim, value, name) => {
    expect(claimsOf(name)[claim]).toBe(value);
  });

  it("11: a shown 0.00% is a positive ratio, and both margin lists are given", () => {
    expect(contrasts.widest.expected.ratio).toBe("0.00");
    expect(claimsOf("widest")).toMatchObject({
      ratio: "roundsToZero",
      zeroMarginProducts: [3, 4, 5, 6],
      negativeMarginProducts: [2],
    });
  });
});
