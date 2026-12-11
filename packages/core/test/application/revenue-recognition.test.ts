// FAMA-41 (D1103) AC 1–2: FA-21's hand-calculated figures and contrasts 2–8, every key and its
// order; the field rules; and, over 1,000 seeded random contracts (T × ssp well past 2⁵³), the
// allocation sums to T, no share is more than a cent off its exact proportion, and a cent goes
// to an earlier obligation before a later one with the same remainder.
import { describe, expect, it } from "vitest";
import {
  allocateByLargestRemainder,
  calculateRevenueRecognition,
  type RevenueObligationInput,
  type RevenueRecognitionInput,
  revenueRecognitionClaims,
} from "@erp/core/contracts/revenue-recognition";
import { revenueRecognitionInputSchema } from "@erp/core/contracts/revenue-recognition-schema";
import { fa21Contrasts, fa21RevenueRecognition as fa21, fa21With } from "@erp/core/textbook";
import { revenueRecognitionClaimsInstruction } from "../../src/application/ai-interpret-scopes/revenue-recognition.ts";

const issuesOf = (input: RevenueRecognitionInput) => {
  const result = calculateRevenueRecognition(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const point: RevenueObligationInput = {
  ssp: "1.00",
  method: "point",
  satisfied: true,
  progress: "",
};
const over: RevenueObligationInput = {
  ssp: "1.00",
  method: "over",
  satisfied: false,
  progress: "50",
};

describe("FA-21 revenue recognition", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateRevenueRecognition(fa21.inputs))).toBe(
      JSON.stringify(fa21.expected),
    );
  });

  it.each(Object.entries(fa21Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateRevenueRecognition(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });
});

describe("FA-21 field rules", () => {
  it("progress over 100.00 is too large; 100.00 is accepted", () => {
    const row = (progress: string) => fa21With({ obligations: [{ ...over, progress }] });
    expect(issuesOf(row("100.00"))).toEqual([]);
    expect(issuesOf(row("100.01"))).toEqual([
      { path: ["obligations", 0, "progress"], code: "too_large" },
    ]);
  });

  it("progress on a point row and satisfied on an over row are not applicable", () => {
    const input = fa21With({
      obligations: [
        { ...point, progress: "10" },
        { ...over, satisfied: true },
      ],
    });
    expect(issuesOf(input)).toEqual([
      { path: ["obligations", 0, "progress"], code: "not_applicable" },
      { path: ["obligations", 1, "satisfied"], code: "not_applicable" },
    ]);
  });

  it("empty fields are required; a point row may leave progress empty", () => {
    const input = {
      transactionPrice: "",
      obligations: [{ ...over, ssp: " ", progress: "" }, point],
      received: "",
    };
    expect(issuesOf(input)).toEqual([
      { path: ["transactionPrice"], code: "required" },
      { path: ["obligations", 0, "ssp"], code: "required" },
      { path: ["obligations", 0, "progress"], code: "required" },
      { path: ["received"], code: "required" },
    ]);
  });

  it("0 and 6 obligations are each refused; 1 and 5 are accepted", () => {
    const rows = (count: number) => fa21With({ obligations: Array(count).fill(point) });
    expect(issuesOf(rows(0))).toEqual([{ path: ["obligations"], code: "too_small" }]);
    expect(issuesOf(rows(6))).toEqual([{ path: ["obligations"], code: "too_large" }]);
    expect(issuesOf(rows(1))).toEqual([]);
    expect(issuesOf(rows(5))).toEqual([]);
  });

  it("amounts: T and ssp from 0.01, received from 0.00, all to 999,999,999.99", () => {
    const at = (transactionPrice: string, ssp: string, received: string) =>
      issuesOf({ transactionPrice, obligations: [{ ...point, ssp }], received }).map(
        ({ code }) => code,
      );
    expect(at("0.01", "0.01", "0.00")).toEqual([]);
    expect(at("999999999.99", "999999999.99", "999999999.99")).toEqual([]);
    expect(at("0.00", "0.00", "-0.01")).toEqual(["too_small", "too_small", "too_small"]);
    expect(at("1000000000.00", "1.001", "x")).toEqual([
      "too_large",
      "invalid_decimal",
      "invalid_decimal",
    ]);
  });

  it("the wire schema takes no name and no other key, and carries the same codes", () => {
    const named = { ...fa21.inputs, obligations: [{ ...point, name: "设备" }] };
    expect(revenueRecognitionInputSchema.safeParse(named).success).toBe(false);
    expect(revenueRecognitionInputSchema.safeParse({ ...fa21.inputs, note: "x" }).success).toBe(
      false,
    );
    const parsed = revenueRecognitionInputSchema.safeParse(fa21With({ obligations: [] }));
    expect(parsed.error?.issues.map(({ message }) => message)).toEqual(["too_small"]);
    expect(revenueRecognitionInputSchema.parse(fa21.inputs)).toEqual(fa21.inputs);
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

describe("largest remainder allocation", () => {
  it("over 1,000 random contracts: Σ = T, each share within a cent, ties in input order", () => {
    const next = generator(41);
    const max = 99_999_999_999n;
    for (let n = 0; n < 1000; n += 1) {
      const total = next(max) + 1n;
      const weights = Array.from({ length: Number(next(5n)) + 1 }, () => next(max) + 1n);
      const sum = weights.reduce((a, b) => a + b, 0n);
      const shares = allocateByLargestRemainder(total, weights);
      expect(shares.reduce((a, b) => a + b, 0n)).toBe(total);
      for (const [i, weight] of weights.entries()) {
        const floor = (total * weight) / sum;
        expect((shares[i] ?? 0n) - floor).toBeGreaterThanOrEqual(0n);
        expect((shares[i] ?? 0n) - floor).toBeLessThanOrEqual(1n);
      }
    }
  });

  it("past 2⁵³: 999,999,999.99 over two prices of 999,999,999.99 and 0.01", () => {
    const total = 99_999_999_999n;
    expect(total * total).toBeGreaterThan(2n ** 53n);
    expect(allocateByLargestRemainder(total, [total, 1n])).toEqual([99_999_999_998n, 1n]);
  });

  it("equal remainders give the cent to the earlier obligation", () => {
    expect(allocateByLargestRemainder(2n, [1n, 1n, 1n])).toEqual([1n, 1n, 0n]);
    expect(allocateByLargestRemainder(1n, [3n, 1n, 1n])).toEqual([1n, 0n, 0n]);
  });
});

describe("FA-21 claims (AUDIT-03, D1145)", () => {
  const pricingOf = (input: RevenueRecognitionInput) => {
    const result = calculateRevenueRecognition(input);
    if (result.status === "fieldIssues") throw new Error(JSON.stringify(result.issues));
    return revenueRecognitionClaims(result).pricing;
  };

  it("is a discount, a premium or neither by the sign of the stand-alone total's excess", () => {
    expect(pricingOf(fa21.inputs)).toBe("discount");
    expect(pricingOf(fa21Contrasts.premium.inputs)).toBe("premium");
    expect(pricingOf(fa21Contrasts.noDiscount.inputs)).toBe("none");
  });

  it("allows in the instruction only the claim the sign gives", () => {
    const instruction = (input: RevenueRecognitionInput) =>
      revenueRecognitionClaimsInstruction({ pricing: pricingOf(input) });
    expect(instruction(fa21.inputs)).toContain("say this discount is shared");
    expect(instruction(fa21Contrasts.premium.inputs)).toContain("the excess is shared");
    expect(instruction(fa21Contrasts.noDiscount.inputs)).toContain(
      "mention neither a discount nor an excess",
    );
  });
});
