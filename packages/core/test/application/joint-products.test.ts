// FAMA-44 (D1130) AC 1–2: MA-18's hand-calculated figures and contrasts 2–8, every key and its
// order; case 9's field errors, the other field codes and the wire shape; and, over 500 seeded
// random inputs (amounts up to their limits, two or three products), every method adds up to the
// joint cost and doubling the joint cost leaves every decision unchanged.
import { describe, expect, it } from "vitest";
import {
  calculateJointProducts,
  type JointProductsInput,
} from "@erp/core/contracts/joint-products";
import { jointProductsInputSchema } from "@erp/core/contracts/joint-products-schema";
import {
  ma18Contrasts,
  ma18FieldErrors,
  ma18JointProducts as ma18,
  ma18Product as product,
} from "@erp/core/textbook";

const issuesOf = (input: JointProductsInput) => {
  const result = calculateJointProducts(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const [productA, productB] = ma18.inputs.products;
const withA = (a: ReturnType<typeof product>, jointCost = "120000.00") => ({
  jointCost,
  products: [a, productB ?? product("", "")],
});
const codesOfA = (a: ReturnType<typeof product>) => issuesOf(withA(a)).map(({ code }) => code);

describe("MA-18 joint products", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateJointProducts(ma18.inputs))).toBe(JSON.stringify(ma18.expected));
  });

  it.each(Object.entries(ma18Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateJointProducts(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });
});

describe("MA-18 field rules", () => {
  it("case 9: half a plan, a plan worth nothing, no units; no figures are shown", () => {
    expect(calculateJointProducts(ma18FieldErrors.furtherIncomplete).status).toBe("fieldIssues");
    expect(issuesOf(ma18FieldErrors.furtherIncomplete)).toEqual([
      { path: ["products", 0, "further", "finalPrice"], code: "further_incomplete" },
    ]);
    expect(issuesOf(ma18FieldErrors.nrvNotPositive)).toEqual([
      { path: ["products", 0], code: "nrv_not_positive" },
    ]);
    expect(issuesOf(ma18FieldErrors.noQuantity)).toEqual([
      { path: ["products", 1, "quantity"], code: "out_of_range" },
    ]);
  });

  it("an empty field is required and a value past its limit too large", () => {
    expect(issuesOf(withA(product("6000", "20.00"), " "))).toEqual([
      { path: ["jointCost"], code: "required" },
    ]);
    expect(codesOfA(product("100000000", "20.00"))).toEqual(["too_large"]);
    expect(codesOfA(product("6000", "1000000.00"))).toEqual(["too_large"]);
    expect(codesOfA(product("6000", "20.00", "1000000000.00", "28.00"))).toEqual(["too_large"]);
  });

  it("units are whole numbers from 1; prices from 0.01; costs from 0.00", () => {
    expect(codesOfA(product("99999999", "999999.99"))).toEqual([]);
    expect(codesOfA(product("6000.5", "20.00"))).toEqual(["out_of_range"]);
    expect(codesOfA(product("6000", "0.00"))).toEqual(["out_of_range"]);
    expect(codesOfA(product("6000", "20.00", "0.00", "0.00"))).toEqual(["out_of_range"]);
    expect(codesOfA(product("6000", "20.00", "-1.00", "28.00"))).toEqual(["out_of_range"]);
    expect(codesOfA(product("6000", "20.001"))).toEqual(["invalid_decimal"]);
    expect(codesOfA(product("6000", "20.00", "0.00", "28.00"))).toEqual([]);
  });

  it("the wire schema takes no name and no other key, checks the count, and carries the codes", () => {
    const fails = (input: unknown) => jointProductsInputSchema.safeParse(input).success === false;
    expect(fails({ ...ma18.inputs, products: [{ ...productA, name: "甲" }, productB] })).toBe(true);
    expect(fails({ ...ma18.inputs, note: "x" })).toBe(true);
    expect(fails({ ...ma18.inputs, products: [productA] })).toBe(true);
    expect(fails({ ...ma18.inputs, products: [productA, productB, productB, productB] })).toBe(
      true,
    );
    const flat = {
      quantity: "6000",
      splitPrice: "20.00",
      furtherCost: "1.00",
      finalPrice: "28.00",
    };
    expect(fails({ ...ma18.inputs, products: [flat, productB] })).toBe(true);
    const extra = { ...productA, further: { cost: "1.00", finalPrice: "28.00", name: "甲" } };
    expect(fails({ ...ma18.inputs, products: [extra, productB] })).toBe(true);
    const half = { ...productA, further: { cost: "1.00", finalPrice: "" } };
    const halfParsed = jointProductsInputSchema.safeParse({
      ...ma18.inputs,
      products: [half, productB],
    });
    expect(halfParsed.error?.issues.map(({ message }) => message)).toEqual(["further_incomplete"]);
    const parsed = jointProductsInputSchema.safeParse(ma18FieldErrors.nrvNotPositive);
    expect(parsed.error?.issues.map(({ message }) => message)).toEqual(["nrv_not_positive"]);
    expect(jointProductsInputSchema.parse(ma18.inputs)).toEqual(ma18.inputs);
  });
});

/** A seeded linear congruential generator: the same cases on every run. */
function generator(seed: number) {
  let state = BigInt(seed);
  return (bound: bigint) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 11n) % bound;
  };
}

const decimal = (cents: bigint) => `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
const cents = (amount: string) => BigInt(amount.replace(".", ""));
const sum = (amounts: readonly string[]) => amounts.reduce((a, v) => a + cents(v), 0n);

/** Two or three products up to every limit; about half are processed at a price above 0. */
function randomInput(next: (bound: bigint) => bigint): JointProductsInput {
  const count = Number(next(2n)) + 2;
  const products = Array.from({ length: count }, () => {
    const quantity = next(99_999_999n) + 1n;
    const splitPrice = decimal(next(99_999_999n) + 1n);
    if (next(2n) === 0n) return product(`${quantity}`, splitPrice);
    const finalPrice = next(99_999_999n) + 1n;
    const cost = next(
      quantity * finalPrice < 99_999_999_999n ? quantity * finalPrice : 99_999_999_999n,
    );
    return product(`${quantity}`, splitPrice, decimal(cost), decimal(finalPrice));
  });
  return { jointCost: decimal(next(50_000_000_000n)), products };
}

describe("MA-18 identities", () => {
  it("over 500 random inputs: each method adds up to C, and 2C keeps every decision", () => {
    const next = generator(44);
    for (let n = 0; n < 500; n += 1) {
      const input = randomInput(next);
      const result = calculateJointProducts(input);
      const doubled = calculateJointProducts({
        ...input,
        jointCost: decimal(cents(input.jointCost) * 2n),
      });
      if (result.status === "fieldIssues" || doubled.status === "fieldIssues")
        throw new Error(JSON.stringify(input));
      const jointCost = cents(input.jointCost);
      expect(sum(result.physical)).toBe(jointCost);
      expect(sum(result.salesValue)).toBe(jointCost);
      expect(sum(result.netRealisable)).toBe(jointCost);
      expect(doubled.decisions).toEqual(result.decisions);
    }
  });
});
