// FAMA-27 (D1017) AC 1–2: MA-14's hand-calculated figures and contrast cases, every key and its
// order; the exact identity seller + buyer = company and the "no harmful transfer" invariant; and
// each field rule's N and N+1 in all three layers (D900).
import { describe, expect, it } from "vitest";
import {
  calculateTransferPricing,
  exactTransferPricing,
  transferPricingFieldIssue,
  transferPricingInputSchema,
  transferPricingMethods,
  type Ratio,
  type TransferPricingField,
  type TransferPricingInputs,
  transferPricingClaims,
} from "@erp/core/contracts/transfer-pricing";
import { ma14Contrasts, ma14TransferPricing as ma14 } from "@erp/core/textbook";

const equal = (a: Ratio, b: Ratio) => a.n * b.d === b.n * a.d;
const sum = (a: Ratio, b: Ratio): Ratio => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
const MAX = "1000000000";
const cases: readonly [string, TransferPricingInputs][] = [
  ["sample", ma14.inputs],
  ...Object.entries(ma14Contrasts).map(([k, c]): [string, TransferPricingInputs] => [k, c.inputs]),
];

describe("MA-14 transfer pricing", () => {
  it("matches every hand-calculated figure and the decisions, keys in order", () => {
    const result = calculateTransferPricing(ma14.inputs);
    expect(result).toEqual(ma14.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma14.expected));
    expect(ma14.expected.costPlus).toMatchObject({ buyerAccepts: false, goalConflict: true });
  });

  it.each(Object.entries(ma14Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const result = calculateTransferPricing(contrast.inputs);
    expect(result).toEqual(contrast.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });

  it.each(cases)("%s: seller + buyer is exactly the company's gain at every price", (_, inputs) => {
    const exact = exactTransferPricing(inputs);
    for (const name of transferPricingMethods) {
      const method = exact[name];
      if (method)
        expect(equal(sum(method.sellerGain, method.buyerGain), exact.range.companyGain)).toBe(true);
    }
  });

  it.each([
    ...cases,
    ["every field at its limit", allAt(MAX, "1000")],
    ["every field at its least", allAt("1", "0")],
  ] as const)("%s: no price transfers when the company loses", (_, inputs) => {
    const exact = exactTransferPricing(inputs);
    for (const name of transferPricingMethods) {
      if (exact[name]?.transfers) expect(exact.range.companyGain.n >= 0n).toBe(true);
    }
  });

  it("accepts at a price equal to the minimum or the maximum, profit unchanged", () => {
    const { market, negotiated } = exactTransferPricing(ma14Contrasts.noIdle.inputs);
    expect([market.versusMinimum, market.versusMaximum]).toEqual([0, 0]);
    expect(ma14Contrasts.noIdle.expected.market).toMatchObject({
      sellerEffect: "zero",
      buyerEffect: "zero",
      transfers: true,
      goalConflict: false,
    });
    expect(negotiated?.transfers).toBe(true);
  });
});

describe("MA-14 precision and limits", () => {
  it("case 7 and 7b: a buyer change shown as 0.00 keeps its exact sign and decision", () => {
    const loss = exactTransferPricing(ma14Contrasts.hiddenLoss.inputs).costPlus;
    // In cents: 50.004 is 50004/10 and the buyer's −0.004 is −4/10.
    expect(equal(loss.price, { n: 50004n, d: 10n })).toBe(true);
    expect(equal(loss.buyerGain, { n: -4n, d: 10n })).toBe(true);
    expect(loss.versusMaximum).toBe(1);
    const gain = exactTransferPricing(ma14Contrasts.hiddenGain.inputs).costPlus;
    expect(equal(gain.buyerGain, { n: 4n, d: 10n })).toBe(true);
    expect(gain.versusMaximum).toBe(-1);
  });

  it("case 6: the thirds stay exact; each side gains exactly 20.00, not 19.99", () => {
    const { range, negotiated } = exactTransferPricing(ma14Contrasts.oneThird.inputs);
    if (!negotiated) throw new Error("case 6 has a range");
    expect(equal(range.minimumPrice, { n: 11000n, d: 3n })).toBe(true);
    expect(equal(negotiated.price, { n: 13000n, d: 3n })).toBe(true);
    expect(equal(negotiated.sellerGain, { n: 2000n, d: 1n })).toBe(true);
    expect(equal(negotiated.buyerGain, { n: 2000n, d: 1n })).toBe(true);
  });

  it("case 8: half cents round away from zero, so the shown sides add up to 0.01 more", () => {
    const { costPlus, negotiated, range } = ma14Contrasts.halfCent.expected;
    expect([costPlus.price, costPlus.sellerGain, costPlus.buyerGain]).toEqual([
      "15.02",
      "5.01",
      "-0.02",
    ]);
    expect([negotiated.price, negotiated.sellerGain, negotiated.buyerGain]).toEqual([
      "12.51",
      "2.50",
      "2.50",
    ]);
    expect(range.companyGain).toBe("4.99");
  });

  it("calculates every field at its upper limit without overflow or lost precision", () => {
    const result = calculateTransferPricing(allAt(MAX, "1000"));
    const zero = { sellerGain: "0.00", buyerGain: "0.00", transfers: true };
    expect(result).toMatchObject({
      range: { displacedUnits: MAX, minimumPrice: `${MAX}.00`, companyGain: "0.00" },
      market: zero,
      costPlus: {
        price: "22000000000.00",
        sellerGain: "21000000000000000000.00",
        buyerGain: "-21000000000000000000.00",
        transfers: false,
        goalConflict: false,
      },
      negotiated: zero,
    });
  });
});

/** Every field at one value, with no idle capacity and the markup on its own. */
function allAt(value: string, markupRate: string): TransferPricingInputs {
  return {
    quantity: value,
    idleCapacity: "0",
    marketPrice: value,
    variableCost: value,
    fixedCostPerUnit: value,
    markupRate,
    buyerOutsidePrice: value,
  };
}

const PAST = "1000000000.01";
/** Each field's N (accepted) and N+1 (refused, with its code), at every bound of D1017. */
const bounds: readonly [TransferPricingField, string, string, string][] = [
  ["quantity", "1", "0", "too_small"],
  ["quantity", MAX, "1000000001", "too_large"],
  ["quantity", "2", "1.5", "invalid_integer"],
  ["idleCapacity", "0", "-1", "too_small"],
  ["idleCapacity", MAX, "1000000001", "too_large"],
  ["marketPrice", "0.01", "0", "too_small"],
  ["marketPrice", MAX, PAST, "too_large"],
  ["buyerOutsidePrice", "0.01", "0.00", "too_small"],
  ["buyerOutsidePrice", MAX, PAST, "too_large"],
  ["variableCost", "0", "-0.01", "too_small"],
  ["variableCost", MAX, PAST, "too_large"],
  ["fixedCostPerUnit", "0", "-0.01", "too_small"],
  ["fixedCostPerUnit", MAX, PAST, "too_large"],
  ["markupRate", "0", "-0.01", "too_small"],
  ["markupRate", "1000", "1000.01", "too_large"],
  ["marketPrice", "1.25", "1.255", "invalid_decimal"],
];

describe("MA-14 field rules (D900)", () => {
  it.each(bounds)("%s: %s is accepted, %s is refused", (field, at, past, code) => {
    expect(transferPricingFieldIssue(field, at)).toBeUndefined();
    expect(transferPricingFieldIssue(field, past)).toBe(code);
    const inputs = (value: string) => ({ ...ma14.inputs, [field]: value });
    expect(transferPricingInputSchema.safeParse(inputs(at)).success).toBe(true);
    const refused = transferPricingInputSchema.safeParse(inputs(past));
    expect(refused.error?.issues).toMatchObject([{ path: [field], message: code }]);
    expect(calculateTransferPricing(inputs(at))).not.toHaveProperty("status");
    expect(calculateTransferPricing(inputs(past))).toEqual({
      status: "invalid",
      issues: [{ field, code }],
    });
  });

  it("refuses an empty field, a sent result and extra fields", () => {
    expect(transferPricingFieldIssue("quantity", "")).toBe("invalid_integer");
    expect(transferPricingFieldIssue("markupRate", "")).toBe("invalid_decimal");
    const sent = { ...ma14.inputs, result: ma14.expected };
    expect(transferPricingInputSchema.safeParse(sent).success).toBe(false);
    const extra = { ...ma14.inputs, note: "x" };
    expect(transferPricingInputSchema.safeParse(extra).success).toBe(false);
  });
});

describe("MA-14 claims (AUDIT-02, D1144)", () => {
  const claimsOf = (inputs: TransferPricingInputs) => {
    const result = calculateTransferPricing(inputs);
    if (result.status === "invalid") throw new Error("the inputs are valid");
    return transferPricingClaims(result);
  };

  it("words each change by its exact effect (the sample)", () => {
    const gains = { seller: "gain", buyer: "gain" };
    expect(claimsOf(ma14.inputs)).toEqual({
      company: "gain",
      market: { seller: "gain", buyer: "zero" },
      costPlus: { seller: "gain", buyer: "loss" },
      negotiated: gains,
    });
  });

  it("calls a change shown as 0.00 that is not zero slight, either way", () => {
    expect(claimsOf(ma14Contrasts.hiddenLoss.inputs).costPlus.buyer).toBe("slightLoss");
    expect(claimsOf(ma14Contrasts.hiddenGain.inputs).costPlus.buyer).toBe("slightGain");
  });

  it("tones the company zero without idle capacity, and a loss with no negotiated tones without a range", () => {
    expect(claimsOf(ma14Contrasts.noIdle.inputs).company).toBe("zero");
    const noRange = claimsOf(ma14Contrasts.noRange.inputs);
    expect(noRange.company).toBe("loss");
    expect(noRange.negotiated).toBeNull();
  });
});
