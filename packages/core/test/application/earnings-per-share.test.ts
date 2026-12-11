// FAMA-46 (D1135) AC 1–2: FA-23's hand-calculated figures and contrasts 2–10 and 12, every key and
// its order; the field rules (case 11) and the wire shape; and, over 500 seeded random inputs, the
// exact diluted EPS is never above basic and each included item strictly lowers it.
import { describe, expect, it } from "vitest";
import {
  below,
  calculateEarningsPerShare,
  earningsPerShareBasis,
  earningsPerShareExact,
  type EarningsPerShareInput,
} from "@erp/core/contracts/earnings-per-share";
import { earningsPerShareInputSchema } from "@erp/core/contracts/earnings-per-share-schema";
import {
  fa23Bond,
  fa23Contrasts,
  fa23EarningsPerShare as fa23,
  fa23FieldErrors,
  fa23Largest,
  fa23Option,
} from "@erp/core/textbook";

const issuesOf = (input: EarningsPerShareInput) => {
  const result = calculateEarningsPerShare(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const codesOf = (input: EarningsPerShareInput) => issuesOf(input).map(({ code }) => code);
const shownAs = (input: EarningsPerShareInput) => JSON.stringify(calculateEarningsPerShare(input));

describe("FA-23 earnings per share", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(shownAs(fa23.inputs)).toBe(JSON.stringify(fa23.expected));
  });

  it.each(Object.entries(fa23Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(shownAs(contrast.inputs)).toBe(JSON.stringify(contrast.expected));
  });

  it("case 10: every field at its limit keeps BigInt precision", () => {
    expect(shownAs(fa23Largest.inputs)).toBe(JSON.stringify(fa23Largest.expected));
  });
});

describe("FA-23 field rules", () => {
  it("case 11: a buy-back to no shares, and C1 with no shares and a rate over 100", () => {
    expect(issuesOf(fa23FieldErrors.sharesNotPositive)).toEqual([
      { path: ["changes", 0], code: "shares_not_positive" },
    ]);
    expect(issuesOf(fa23FieldErrors.bondOutOfRange)).toEqual([
      { path: ["convertibles", 0, "taxRate"], code: "out_of_range" },
      { path: ["convertibles", 0, "shares"], code: "out_of_range" },
    ]);
  });

  it("profit may be negative; the other amounts may not; empty is required", () => {
    expect(codesOf({ ...fa23.inputs, profit: "-999999999.99" })).toEqual([]);
    expect(codesOf({ ...fa23.inputs, profit: "" })).toEqual(["required"]);
    expect(codesOf({ ...fa23.inputs, profit: "1.001" })).toEqual(["invalid"]);
    expect(codesOf({ ...fa23.inputs, profit: "1000000000.00" })).toEqual(["too_large"]);
    expect(codesOf({ ...fa23.inputs, preferredDividends: "-0.01" })).toEqual(["out_of_range"]);
  });

  it("share counts are whole numbers up to 9,999,999,999; opening shares above 0", () => {
    expect(codesOf({ ...fa23.inputs, openingShares: "0" })).toEqual(["out_of_range"]);
    expect(codesOf({ ...fa23.inputs, openingShares: "1.5" })).toEqual(["invalid"]);
    expect(codesOf({ ...fa23.inputs, openingShares: "10000000000" })).toEqual(["too_large"]);
  });

  it("a change's month is 1–12; the tax rate 0–100 with two places at most", () => {
    const change = (month: number) => ({ ...fa23.inputs, changes: [{ month, shares: "1" }] });
    expect(codesOf(change(0))).toEqual(["out_of_range"]);
    expect(codesOf(change(13))).toEqual(["out_of_range"]);
    const rate = (taxRate: string) => ({
      ...fa23.inputs,
      convertibles: [{ ...fa23Bond, taxRate }],
    });
    expect(codesOf(rate("100"))).toEqual([]);
    expect(codesOf(rate("0.01"))).toEqual([]);
    expect(codesOf(rate("100.01"))).toEqual(["out_of_range"]);
    expect(codesOf(rate("x"))).toEqual(["invalid"]);
  });

  it("the running total is only checked when the shares it adds up are valid", () => {
    expect(
      codesOf({ ...fa23.inputs, openingShares: "", changes: [{ month: 1, shares: "-1" }] }),
    ).toEqual(["required"]);
  });

  it("the wire schema takes no name and no other key, caps the rows and carries the codes", () => {
    const fails = (input: unknown) => !earningsPerShareInputSchema.safeParse(input).success;
    expect(fails({ ...fa23.inputs, name: "某公司" })).toBe(true);
    expect(fails({ ...fa23.inputs, result: fa23.expected })).toBe(true);
    expect(fails({ ...fa23.inputs, options: [{ ...fa23Option, name: "O1" }] })).toBe(true);
    expect(fails({ ...fa23.inputs, changes: Array(5).fill({ month: 1, shares: "1" }) })).toBe(true);
    expect(fails({ ...fa23.inputs, changes: [{ month: "4", shares: "1" }] })).toBe(true);
    expect(fails({ ...fa23.inputs, profit: "1".repeat(21) })).toBe(true);
    const parsed = earningsPerShareInputSchema.safeParse(fa23FieldErrors.sharesNotPositive);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["changes", 0], "shares_not_positive"],
    ]);
    expect(earningsPerShareInputSchema.parse(fa23.inputs)).toEqual(fa23.inputs);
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

const decimal = (hundredths: bigint) =>
  `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}`;

/** Any profit (either sign), opening shares and up to 2 options and 2 bonds, no changes. */
function randomInput(next: (bound: bigint) => bigint): EarningsPerShareInput {
  const amount = (low: bigint) => decimal(next(99_999_999_999n - low + 1n) + low);
  const shares = () => String(next(9_999_999_999n) + 1n);
  const sign = next(2n) === 1n ? "-" : "";
  const option = () => ({ count: shares(), exercisePrice: amount(1n), averagePrice: amount(1n) });
  const bond = () => ({ interest: amount(0n), taxRate: String(next(101n)), shares: shares() });
  return {
    profit: `${sign}${amount(0n)}`,
    preferredDividends: "0.00",
    openingShares: shares(),
    changes: [],
    options: Array.from({ length: Number(next(3n)) }, option),
    convertibles: Array.from({ length: Number(next(3n)) }, bond),
  };
}

describe("FA-23 dilution", () => {
  it("over 500 random inputs: diluted ≤ basic, each included item strictly lowers EPS", () => {
    const next = generator(46);
    for (let n = 0; n < 500; n += 1) {
      const exact = earningsPerShareExact(earningsPerShareBasis(randomInput(next)));
      expect(below(exact.basic, exact.diluted)).toBe(false);
      let current = exact.basic;
      for (const step of exact.steps.filter(({ included }) => included)) {
        if (step.epsAfter === null) throw new Error("an included step has an EPS after it");
        expect(below(step.epsAfter, current)).toBe(true);
        current = step.epsAfter;
      }
      expect(current).toEqual(exact.diluted);
    }
  });
});
