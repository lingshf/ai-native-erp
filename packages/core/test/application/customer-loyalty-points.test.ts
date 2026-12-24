// FAMA-92 (D1347) AC 1 and 3: FA-45's calculation. The sample's two tables (15 values) and every
// contrast (t, a–h, q, x1′, x3′, r1, r2, u, w) equal the recompute output key for key; the sample
// and a–h witness the nine claim combinations, c (P = S), b (R = E), a (R = 0) and q (Q = C) on
// their boundaries; the claim gate compares exact values, not shown ones; and the three whole-set
// rules come in order, the first broken one alone, rule 3 against the exact cumulative revenue.
import {
  calculateCustomerLoyaltyPoints as calculate,
  customerLoyaltyPointsClaimValues,
} from "@erp/core/contracts/customer-loyalty-points";
import { describe, expect, it } from "vitest";
import {
  fa45CustomerLoyaltyPoints,
  fa45RuleBreaks,
  withFa45,
} from "../../src/textbook/fa45-customer-loyalty-points.ts";
import { fa45Contrasts } from "../../src/textbook/fa45-customer-loyalty-points-contrasts.ts";

const sample = fa45CustomerLoyaltyPoints.inputs;
const refused = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
const claimsOf = (change: Parameters<typeof withFa45>[0]) => {
  const result = calculate(withFa45(change));
  return result.status === "calculated" ? result.claims : result;
};

describe("FA-45 sample", () => {
  it("the two tables' 15 values, every key in order", () => {
    const result = calculate(sample);
    expect(JSON.stringify(result)).toBe(
      JSON.stringify({
        status: "calculated",
        pointsStandalonePrice: "9500.00",
        standaloneTotal: "109500.00",
        goodsAllocated: "91324.20",
        pointsAllocated: "8675.80",
        ratios: { goods: "91.32", points: "8.68" },
        cumulativeRevenue: "4109.59",
        currentRevenue: "4109.59",
        contractLiability: "4566.21",
        claims: { allocation: "discounted", redemption: "partial" },
      }),
    );
    expect(result).toEqual(fa45CustomerLoyaltyPoints.expected);
  });

  it.each(Object.entries(fa45Contrasts))("%s equals the recompute output", (_, contrast) => {
    expect(calculate(contrast.inputs)).toEqual(contrast.expected);
  });
});

describe("FA-45 claims", () => {
  it("the sample and a–h witness all nine combinations, each once", () => {
    const witnesses = [
      sample,
      ...["a", "b", "c", "d", "e", "f", "g", "h"].map((name) => fa45Contrasts[name]?.inputs),
    ];
    const seen = witnesses.map((inputs) => {
      const result = inputs && calculate(inputs);
      return result?.status === "calculated"
        ? `${result.claims.allocation}/${result.claims.redemption}`
        : "";
    });
    const { allocation, redemption } = customerLoyaltyPointsClaimValues;
    const all = allocation.flatMap((a) => redemption.map((r) => `${a}/${r}`));
    expect([...seen].sort()).toEqual([...all].sort());
  });

  it("each boundary: P = S, R = E, R = 0 and Q = C", () => {
    expect(claimsOf({ contractPrice: "109500.00" })).toMatchObject({ allocation: "atStandalone" });
    expect(claimsOf({ contractPrice: "109499.99" })).toMatchObject({ allocation: "discounted" });
    expect(claimsOf({ contractPrice: "109500.01" })).toMatchObject({ allocation: "premium" });
    expect(claimsOf({ pointsRedeemed: "9500" })).toMatchObject({ redemption: "complete" });
    expect(claimsOf({ pointsRedeemed: "9499" })).toMatchObject({ redemption: "partial" });
    expect(claimsOf({ pointsRedeemed: "0" })).toMatchObject({ redemption: "none" });
    expect(claimsOf({ pointsRedeemed: "1" })).toMatchObject({ redemption: "partial" });
    expect(calculate(fa45Contrasts.q?.inputs ?? sample)).toMatchObject({ currentRevenue: "0.00" });
  });

  it("the gate compares P with the exact S, not the shown one", () => {
    // Sp = 1 × 0.01 × 50% = 0.005: S is exactly 100,000.005 and shows 100,000.01.
    const half = { pointsGranted: "1", pointValue: "0.01", expectedRedemptionRate: "50.00" };
    const at = (contractPrice: string) =>
      calculate(
        withFa45({ ...half, contractPrice, pointsRedeemed: "1", expectedTotalRedemption: "1" }),
      );
    expect(at("100000.01")).toMatchObject({
      standaloneTotal: "100000.01",
      claims: { allocation: "premium" },
    });
    expect(at("100000.00")).toMatchObject({ claims: { allocation: "discounted" } });
  });
});

describe("FA-45 whole-set rules", () => {
  it.each(fa45RuleBreaks.map((rule) => [JSON.stringify(rule.inputs), rule] as const))(
    "%s: the first broken rule alone",
    (_, { inputs, issues }) => {
      expect(calculate(inputs)).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    },
  );

  it("in order: E > N before R > E before Q > C", () => {
    const all = {
      expectedTotalRedemption: "10001",
      pointsRedeemed: "10002",
      priorPointsRevenue: "999999.00",
    };
    expect(calculate(withFa45(all))).toEqual(refused("expected_exceeds_granted"));
    const { expectedTotalRedemption: _, ...two } = all;
    expect(calculate(withFa45(two))).toEqual(refused("redeemed_exceeds_expected"));
  });

  it("E = N, R = E and Q just below the exact C are allowed", () => {
    for (const change of [
      { expectedTotalRedemption: "10000" },
      { pointsRedeemed: "9500" },
      { priorPointsRevenue: "4109.58" },
      { pointsRedeemed: "0", priorPointsRevenue: "0.00" },
    ])
      expect(calculate(withFa45(change)).status, JSON.stringify(change)).toBe("calculated");
  });

  it("rule 3 uses the exact C: Q = the shown 4,109.59 exceeds 4,109.589…", () => {
    expect(calculate(withFa45({ priorPointsRevenue: "4109.59" }))).toEqual(
      refused("prior_exceeds_cumulative"),
    );
  });
});
