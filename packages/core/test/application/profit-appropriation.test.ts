// FAMA-25 (D994) AC 1–2: FA-10's hand-calculated figures and entries, the six contrasts, half-cent
// rounding, the bounds of the calculation and, over seeded inputs, the order of the two reserves.
import { describe, expect, it } from "vitest";
import {
  calculateProfitAppropriation,
  type ProfitAppropriationInputs,
} from "@erp/core/contracts/profit-appropriation";
import { fa10Contrasts, fa10ProfitAppropriation as fa10 } from "@erp/core/textbook";

const cents = (text: string) => BigInt(text.replace(".", ""));
const figuresOf = (inputs: ProfitAppropriationInputs) => {
  const result = calculateProfitAppropriation(inputs);
  if (result.status !== "value") throw new Error(JSON.stringify(result));
  return result;
};

describe("FA-10 profit appropriation", () => {
  it("matches every hand-calculated figure and the five entries, keys in order", () => {
    const result = calculateProfitAppropriation(fa10.inputs);
    expect(result).toEqual(fa10.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa10.expected));
  });

  it.each(Object.entries(fa10Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(calculateProfitAppropriation(contrast.inputs)).toEqual(contrast.expected);
  });

  it("rounds half a cent up: 10% of a 0.05 base is 0.01", () => {
    const inputs = { ...fa10Contrasts.roundingPerStep.inputs, netProfit: "0.05" };
    expect(figuresOf({ ...inputs, statutoryRate: "10", discretionaryRate: "0" })).toMatchObject({
      appropriationBase: "0.05",
      statutoryReserve: "0.01",
    });
    expect(figuresOf({ ...inputs, statutoryRate: "9.99", discretionaryRate: "0" })).toMatchObject({
      statutoryReserve: "0.00",
    });
  });

  it("calculates dividends equal to what the investors may receive and refuses 0.01 more", () => {
    const at = { ...fa10.inputs, dividends: "110500.00" };
    expect(figuresOf(at)).toMatchObject({ endingRetained: "0.00" });
    expect(calculateProfitAppropriation({ ...at, dividends: "110500.01" })).toEqual({
      status: "invalid",
      issues: [{ field: "dividends", code: "dividends_exceed_distributable" }],
    });
  });
});

describe("FA-10 calculation bounds", () => {
  const top = "1000000000000.00";
  const bottom = "-1000000000000.00";

  it("calculates every amount at its upper bound without overflow or lost cents", () => {
    const inputs = {
      openingRetained: top,
      netProfit: top,
      statutoryRate: "100",
      statutoryCapRatio: "100",
      statutoryReserveBalance: "0.01",
      registeredCapital: top,
      discretionaryRate: "100",
      dividends: top,
    };
    expect(figuresOf(inputs)).toMatchObject({
      appropriationBase: "1000000000000.00",
      statutoryRoom: "999999999999.99",
      statutoryReserve: "999999999999.99",
      statutoryCapped: true,
      discretionaryReserve: "0.01",
      discretionaryLimited: true,
      distributable: "2000000000000.00",
      availableToInvestors: "1000000000000.00",
      endingRetained: "0.00",
    });
  });

  it("calculates both amounts at their lower bound: nothing to appropriate", () => {
    const inputs = { ...fa10.inputs, openingRetained: bottom, netProfit: bottom, dividends: "0" };
    expect(figuresOf(inputs)).toMatchObject({
      lossRecovered: "0.00",
      appropriationBase: "0.00",
      distributable: "-2000000000000.00",
      endingRetained: "-2000000000000.00",
      entries: [{ kind: "closeProfit" }],
    });
  });
});

/** A seeded linear congruential generator: the same inputs on every run. */
function seeded(seed: number) {
  let state = BigInt(seed);
  return (bound: bigint) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 16n) % bound;
  };
}
const amountText = (size: bigint) => `${size / 100n}.${String(size % 100n).padStart(2, "0")}`;
const signedText = (size: bigint) => (size < 0n ? `-${amountText(-size)}` : amountText(size));

describe("FA-10 properties over seeded inputs", () => {
  const next = seeded(994);
  const draws = Array.from({ length: 400 }, () => ({
    openingRetained: signedText(next(2_000_000_00n) - 1_000_000_00n),
    netProfit: signedText(next(2_000_000_00n) - 1_000_000_00n),
    statutoryRate: amountText(next(10_001n)),
    statutoryCapRatio: amountText(next(10_001n)),
    statutoryReserveBalance: amountText(next(500_000_00n)),
    registeredCapital: amountText(next(1_000_000_00n) + 1n),
    discretionaryRate: amountText(next(10_001n)),
    dividends: "0.00",
  }));

  it("never lets the two reserves together exceed the base", () => {
    for (const inputs of draws) {
      const result = figuresOf(inputs);
      const reserves = cents(result.statutoryReserve) + cents(result.discretionaryReserve);
      expect(reserves).toBeLessThanOrEqual(cents(result.appropriationBase));
    }
  });

  it("limits the statutory reserve only by its room, never by the discretionary rate", () => {
    for (const inputs of draws) {
      const alone = figuresOf({ ...inputs, discretionaryRate: "0" });
      const both = figuresOf(inputs);
      expect(both.statutoryReserve).toBe(alone.statutoryReserve);
      expect(cents(both.statutoryReserve)).toBeLessThanOrEqual(cents(both.statutoryRoom));
    }
  });
});
