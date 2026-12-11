// FAMA-30 (D1042) AC 1–2: FA-12's hand-calculated figures and contrasts 1–6, every key and its
// order; the exact layer of the half-cent case as fractions; the invariants of every `ok` result;
// and every amount at its limit.
import { describe, expect, it } from "vitest";
import {
  calculateEquityMethod,
  equityMethodAcquisition,
  equityMethodClaims,
  equityMethodExact,
  type EquityMethodInputs,
} from "@erp/core/contracts/equity-method";
import {
  fa12Contrasts,
  fa12EquityMethod as fa12,
  fa12OutOfRange,
  fa12Widest,
} from "@erp/core/textbook";
import { equityMethodClaimsInstruction } from "../../src/application/ai-interpret-scopes/equity-method.ts";

const MAX = "999999999.99";
/** Two-place decimal text as whole cents. */
const cents = (text: string) => BigInt(text.replace(".", ""));
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
/** Millionths of a currency unit as a reduced fraction of a unit. */
const fraction = (millionths: bigint) => {
  const divisor = gcd(millionths, 1_000_000n);
  return { n: millionths / divisor, d: 1_000_000n / divisor };
};
const atLimit: EquityMethodInputs = {
  cost: MAX,
  investeeFairNetAssets: MAX,
  ownershipPercent: "50.00",
  investeeNetIncome: MAX,
  investeeOci: MAX,
  investeeDividends: MAX,
};
const okCases: readonly [string, EquityMethodInputs][] = [
  ["sample", fa12.inputs],
  ...Object.entries(fa12Contrasts).map(([k, c]): [string, EquityMethodInputs] => [k, c.inputs]),
  ["widest", fa12Widest.inputs],
  ["every field at its limit", atLimit],
];

describe("FA-12 equity method", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    const result = calculateEquityMethod(fa12.inputs);
    expect(result).toEqual(fa12.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa12.expected));
  });

  it.each(Object.entries(fa12Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const result = calculateEquityMethod(contrast.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });

  it("matches the widest context in every key", () => {
    expect(JSON.stringify(calculateEquityMethod(fa12Widest.inputs))).toBe(
      JSON.stringify(fa12Widest.expected),
    );
  });

  it("refuses contrast 5 with exactly the whole-set rule's protocol shape", () => {
    expect(calculateEquityMethod(fa12OutOfRange.inputs)).toStrictEqual({
      status: "invalid",
      issues: [{ path: [], code: "negative_before_income" }],
    });
    expect(equityMethodExact(fa12OutOfRange.inputs).carryingBeforeIncome).toBe(-225_000_000n);
  });

  it("shows the acquisition from its three fields alone, equal to the full result's", () => {
    const { cost, investeeFairNetAssets, ownershipPercent } = fa12Contrasts.implicit.inputs;
    expect(equityMethodAcquisition({ cost, investeeFairNetAssets, ownershipPercent })).toEqual({
      shareOfFairValue: "3600000.00",
      goodwillEffect: "implicit",
      bargainGain: "0.00",
      implicitGoodwill: "400000.00",
      initialCarrying: "4000000.00",
    });
    expect(
      equityMethodAcquisition({ cost: "0", investeeFairNetAssets, ownershipPercent }),
    ).toBeUndefined();
  });
});

describe("FA-12 precision and invariants", () => {
  it("case 4, exact layer: S 3/40, shares 1/200, −1/200 and 3/200", () => {
    const { exact } = equityMethodExact(fa12Contrasts.halfCent.inputs);
    expect(fraction(exact.shareOfFairValue)).toEqual({ n: 3n, d: 40n });
    expect(fraction(exact.incomeShare)).toEqual({ n: 1n, d: 200n });
    expect(fraction(exact.ociShare)).toEqual({ n: -1n, d: 200n });
    expect(fraction(exact.dividendShare)).toEqual({ n: 3n, d: 200n });
  });

  it("case 4, public layer: each share rounds half away from zero on its own", () => {
    const result = calculateEquityMethod(fa12Contrasts.halfCent.inputs);
    expect(result).toMatchObject({
      shareOfFairValue: "0.08",
      ociShare: "-0.01",
      dividendShare: "0.02",
      endingCarrying: "0.06",
      profitImpact: "0.04",
    });
  });

  it.each(okCases)("%s: holds every invariant of an ok result", (_, inputs) => {
    const result = calculateEquityMethod(inputs);
    if (result.status !== "ok") throw new Error(`${result.status} result`);
    const ending = cents(result.endingCarrying);
    const { cost, incomeAdjustment, oci } = result.components;
    expect(cents(cost) + cents(incomeAdjustment) + cents(oci)).toBe(ending);
    expect(cents(result.carryingBeforeIncome) + cents(result.recognizedIncome)).toBe(ending);
    expect(
      cents(result.initialCarrying) + cents(result.ociShare) - cents(result.dividendShare),
    ).toBe(cents(result.carryingBeforeIncome));
    expect(cents(result.bargainGain) + cents(result.recognizedIncome)).toBe(
      cents(result.profitImpact),
    );
    expect(cents(result.costMethod.investmentIncome)).toBe(cents(result.dividendShare));
    expect(cents(result.costMethod.carrying)).toBe(cents(inputs.cost));
    expect(ending >= 0n).toBe(true);
    expect(cents(result.recognizedIncome) - cents(result.unrecognizedLoss)).toBe(
      cents(result.incomeShare),
    );
    if (cents(result.unrecognizedLoss) > 0n) expect(ending).toBe(0n);
    for (const { amount } of result.entries) expect(cents(amount) > 0n).toBe(true);
  });

  it("every amount at its limit: no overflow, no lost cent, four entries", () => {
    const result = calculateEquityMethod(atLimit);
    expect(result).toMatchObject({
      status: "ok",
      shareOfFairValue: "500000000.00", // 499,999,999.995 rounds up
      goodwillEffect: "implicit",
      implicitGoodwill: "499999999.99",
      initialCarrying: MAX,
      carryingBeforeIncome: MAX, // 999,999,999.99 + 500,000,000.00 − 500,000,000.00
      recognizedIncome: "500000000.00",
      endingCarrying: "1499999999.99",
      components: { cost: MAX, incomeAdjustment: "0.00", oci: "500000000.00" },
      profitImpact: "500000000.00",
    });
    if (result.status !== "ok") return;
    expect(result.entries.map(({ step }) => step)).toEqual([
      "acquisition",
      "oci",
      "dividends",
      "netIncome",
    ]);
  });
});

describe("FA-12 claims (AUDIT-03, D1145)", () => {
  const claimsOf = (inputs: EquityMethodInputs) => {
    const result = calculateEquityMethod(inputs);
    if (result.status !== "ok") throw new Error(`${result.status} result`);
    return equityMethodClaims(result);
  };

  it("leaves a loss unrecognised only when the unrecognised loss is not 0", () => {
    expect(claimsOf(fa12Contrasts.excessLoss.inputs).lossUnrecognized).toBe(true);
    expect(claimsOf(fa12.inputs).lossUnrecognized).toBe(false);
  });

  it("asks to quote the memorandum amount only when a loss is left unrecognised", () => {
    const excess = equityMethodClaimsInstruction(claimsOf(fa12Contrasts.excessLoss.inputs));
    expect(excess).toContain("quote it as a memorandum amount");
    const none = equityMethodClaimsInstruction(claimsOf(fa12.inputs));
    expect(none).toContain("do not mention a memorandum amount");
  });
});

describe("FA-12 dividend share claim (AUDIT-11, D1160, FA12-3)", () => {
  const claimsOf = (inputs: EquityMethodInputs) => {
    const result = calculateEquityMethod(inputs);
    if (result.status !== "ok") throw new Error(`${result.status} result`);
    return { result, claims: equityMethodClaims(result) };
  };
  const noDividend = { ...fa12.inputs, investeeDividends: "0.00" };
  // 30.00 % of 0.01 is 0.003, which rounds to a 0.00 share although a dividend was declared.
  const tinyDividend = { ...fa12.inputs, investeeDividends: "0.01" };
  const NO_DIVIDEND = "The `dividendShare` is 0.00: say no dividend reduces the carrying amount";

  it("has a dividend share only when the investor's share is not 0.00", () => {
    expect(claimsOf(fa12.inputs).claims.hasDividendShare).toBe(true);
    expect(claimsOf(noDividend).claims.hasDividendShare).toBe(false);
    const tiny = claimsOf(tinyDividend);
    expect(fa12.inputs.ownershipPercent).toBe("30.00");
    expect(tiny.result.dividendShare).toBe("0.00");
    expect(tiny.claims.hasDividendShare).toBe(false);
  });

  it("tells the model to name no dividend entry only without a dividend share", () => {
    for (const inputs of [noDividend, tinyDividend]) {
      const instruction = equityMethodClaimsInstruction(claimsOf(inputs).claims);
      expect(instruction).toContain(`${NO_DIVIDEND} this period and name no dividend entry.`);
      expect(instruction).not.toContain("declared");
    }
    expect(equityMethodClaimsInstruction(claimsOf(fa12.inputs).claims)).not.toContain(NO_DIVIDEND);
  });
});
