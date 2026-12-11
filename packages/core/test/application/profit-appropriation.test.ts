// FAMA-25 (D994) AC 1–2: FA-10's hand-calculated figures and entries, the six contrasts, half-cent
// rounding, the bounds of the calculation and, over seeded inputs, the order of the two reserves.
import { describe, expect, it } from "vitest";
import {
  calculateProfitAppropriation,
  type ProfitAppropriationInputs,
  profitAppropriationAnswerClaims,
  profitAppropriationClaims,
} from "@erp/core/contracts/profit-appropriation";
import {
  profitAppropriationClaimsInstruction,
  profitAppropriationReservesInstruction,
} from "../../src/application/ai-interpret-scopes/profit-appropriation.ts";
import { fa10Contrasts, fa10ProfitAppropriation as fa10 } from "@erp/core/textbook";
import { capAlreadyFull, capExact } from "../../../infra/test/support/audit-10-counterexamples.ts";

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

describe("FA-10 claims (AUDIT-03, D1145 ③)", () => {
  const claimsOf = (inputs: ProfitAppropriationInputs) =>
    profitAppropriationClaims(figuresOf(inputs));

  it("has recovered a loss only when the amount made good is not 0", () => {
    expect(claimsOf(fa10.inputs).lossRecovered).toBe(true);
    expect(claimsOf(fa10Contrasts.profitForward.inputs).lossRecovered).toBe(false);
  });

  it("has a loss not yet made good only when the amount for investors is negative", () => {
    expect(claimsOf(fa10Contrasts.lossForward.inputs).unrecoveredLoss).toBe(true);
    expect(claimsOf(fa10.inputs).unrecoveredLoss).toBe(false);
  });

  it("asks to say the loss made good first only when one is", () => {
    const recovered = profitAppropriationClaimsInstruction(claimsOf(fa10.inputs));
    expect(recovered).toContain("First say that `lossRecovered` makes good a loss brought forward");
    const none = profitAppropriationClaimsInstruction(claimsOf(fa10Contrasts.profitForward.inputs));
    expect(none).toContain("do not say one is; start from the `appropriationBase`");
    expect(none).not.toContain("makes good a loss brought forward");
  });

  it("names the negative amount for investors a loss not yet made good only when it is", () => {
    const phrase = "a loss not yet made good";
    const lossForward = claimsOf(fa10Contrasts.lossForward.inputs);
    expect(profitAppropriationClaimsInstruction(lossForward)).toContain(phrase);
    expect(profitAppropriationClaimsInstruction(claimsOf(fa10.inputs))).not.toContain(phrase);
  });
});

// AUDIT-05 (D1152, FA10-2, FA10-4): the reserves drawn and whether a dividend is declared.
describe("FA-10 answer claims (AUDIT-05)", () => {
  const claimsOf = (inputs: ProfitAppropriationInputs) =>
    profitAppropriationAnswerClaims(figuresOf(inputs));
  const reserves = {
    both: fa10.inputs,
    statutoryOnly: { ...fa10.inputs, discretionaryRate: "0" },
    discretionaryOnly: { ...fa10.inputs, statutoryReserveBalance: "200000.00" },
    none: fa10Contrasts.lossYear.inputs,
  } as const;

  it("names each reserve drawn, from its cents", () => {
    for (const [expected, inputs] of Object.entries(reserves))
      expect(claimsOf(inputs).reservesDrawn, expected).toBe(expected);
    expect(
      claimsOf({ ...fa10.inputs, statutoryRate: "0", discretionaryRate: "0" }).reservesDrawn,
    ).toBe("none");
  });

  it("asks for an order of reserves only when both are drawn", () => {
    for (const [name, inputs] of Object.entries(reserves)) {
      const text = profitAppropriationReservesInstruction(claimsOf(inputs));
      expect(text.includes("drawn first"), name).toBe(name === "both");
    }
    expect(profitAppropriationReservesInstruction({ reservesDrawn: "none" })).toContain(
      "do not describe an order of drawing reserves",
    );
  });

  it("has a dividend declared only when it is not 0", () => {
    expect(claimsOf(fa10.inputs).dividendsDeclared).toBe("declared");
    expect(claimsOf({ ...fa10.inputs, dividends: "0.00" }).dividendsDeclared).toBe("none");
  });
});

// AUDIT-10 (D1159, FA10-3): the statutory reserve exactly filling the room left under the cap.
describe("FA-10 statutoryReachesCap (AUDIT-10)", () => {
  const reachesCap = (inputs: ProfitAppropriationInputs) =>
    profitAppropriationClaims(figuresOf(inputs)).statutoryReachesCap;
  const claim = "the statutory reserve reaches its cap this year";

  it("is true when the reserve drawn is exactly the room: 13000.00", () => {
    const figures = figuresOf(capExact);
    expect([figures.statutoryReserve, figures.statutoryRoom, figures.statutoryCapped]).toEqual([
      "13000.00",
      "13000.00",
      false,
    ]);
    expect(reachesCap(capExact)).toBe(true);
  });

  it("is false when capped, when room is left and when room and reserve are both 0", () => {
    expect(reachesCap(fa10Contrasts.capped.inputs)).toBe(false);
    expect(reachesCap(fa10.inputs)).toBe(false);
    const full = figuresOf(capAlreadyFull);
    expect([full.statutoryReserve, full.statutoryRoom, full.statutoryCapped]).toEqual([
      "0.00",
      "0.00",
      false,
    ]);
    expect(reachesCap(capAlreadyFull)).toBe(false);
  });

  it("adds the claim, with later years only while at the cap, only when true", () => {
    const text = profitAppropriationClaimsInstruction(
      profitAppropriationClaims(figuresOf(capExact)),
    );
    expect(text).toContain(
      " The `statutoryReserve` exactly fills the `statutoryRoom`: the statutory reserve reaches its cap this year, and need not be drawn in later years while it remains at the cap.",
    );
    for (const inputs of [fa10.inputs, fa10Contrasts.capped.inputs, capAlreadyFull])
      expect(
        profitAppropriationClaimsInstruction(profitAppropriationClaims(figuresOf(inputs))),
      ).not.toContain(claim);
  });
});
