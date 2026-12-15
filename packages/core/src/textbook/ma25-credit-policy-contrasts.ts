// MA-25 (FAMA-60, D1232): the task book's contrasts a, b, c, v100, h, w1 and w2 (n1–n3 are the
// field errors in ma25-credit-policy.ts), every value by hand (D841). With the sample they witness
// all three decisions: adopt (sample, c, h, w1), indifferent (a) and keep (b, v100, w2).
import type { CreditPolicyContrast, CreditPolicyExpectation } from "./credit-policy-types.ts";
import { ma25Column as column, ma25CreditPolicy, withMa25 } from "./ma25-credit-policy.ts";

const sample = ma25CreditPolicy.expected;
const MAX = "99999999999.99";
const WIDEST = "259999999999.98";
const zero = column("0.00", "0.00", "0.00", "0.00", "0.00", "0.00");
/** w1's current plan: every cost at its widest. */
const widest = { sales: MAX, collectionDays: "360", badDebtRate: "100", discountRate: "10" };
const widestPlan = { ...widest, discountShare: "100", collectionCost: MAX };
const smallest = {
  sales: "0.01",
  collectionDays: "1",
  badDebtRate: "0",
  discountRate: "0",
  discountShare: "0",
  collectionCost: "0",
};
const widestColumn = column("0.00", "50000000000.00", MAX, "10000000000.00", MAX, `-${WIDEST}`);
const negated = column("0.00", "-50000000000.00", `-${MAX}`, "-10000000000.00", `-${MAX}`, WIDEST);

const expect = (
  change: Partial<Omit<CreditPolicyExpectation, "status" | "claims">>,
  decision: CreditPolicyExpectation["claims"]["decision"],
): CreditPolicyExpectation => ({ ...sample, ...change, claims: { decision } });

export const ma25Contrasts = {
  // a. Proposed C 1,964,000.00: the two profits are equal, the explicit indifferent witness.
  equal: {
    inputs: withMa25({ proposed: { collectionCost: "1964000.00" } }),
    expected: expect(
      {
        proposed: { ...sample.proposed, collectionCost: "1964000.00", result: "8776000.00" },
        delta: { ...sample.delta, collectionCost: "1764000.00", result: "0.00" },
      },
      "indifferent",
    ),
  },
  // b. One cent more collection cost: keep by a cent.
  oneCentWorse: {
    inputs: withMa25({ proposed: { collectionCost: "1964000.01" } }),
    expected: expect(
      {
        proposed: { ...sample.proposed, collectionCost: "1964000.01", result: "8775999.99" },
        delta: { ...sample.delta, collectionCost: "1764000.01", result: "-0.01" },
      },
      "keep",
    ),
  },
  // c. k 0: no interest on either plan.
  freeCapital: {
    inputs: withMa25({ capitalCostRate: "0" }),
    expected: expect(
      {
        current: { ...sample.current, interest: "0.00", result: "8920000.00" },
        proposed: { ...sample.proposed, interest: "0.00", result: "10650000.00" },
        delta: { ...sample.delta, interest: "0.00", result: "1730000.00" },
      },
      "adopt",
    ),
  },
  // v100. v 100: more sales, yet keep the current policy (the core teaching point).
  noMargin: {
    inputs: withMa25({ variableCostRate: "100" }),
    expected: expect(
      {
        current: column("0.00", "240000.00", "480000.00", "0.00", "200000.00", "-920000.00"),
        proposed: column("0.00", "350000.00", "750000.00", "300000.00", "300000.00", "-1700000.00"),
        delta: column("0.00", "110000.00", "270000.00", "300000.00", "100000.00", "-780000.00"),
      },
      "keep",
    ),
  },
  // h. Half cents round away from zero: 0.005 → 0.01, 0.025 → 0.03.
  halfCents: {
    inputs: withMa25({
      variableCostRate: "50",
      capitalCostRate: "0",
      current: smallest,
      proposed: { ...smallest, sales: "0.05", badDebtRate: "10" },
    }),
    expected: expect(
      {
        current: column("0.01", "0.00", "0.00", "0.00", "0.00", "0.01"),
        proposed: column("0.03", "0.00", "0.01", "0.00", "0.00", "0.02"),
        delta: column("0.02", "0.00", "0.01", "0.00", "0.00", "0.01"),
      },
      "adopt",
    ),
  },
  // w1. The widest current plan against the smallest: the widest positive Δ (BigInt).
  widestAdopt: {
    inputs: withMa25({
      variableCostRate: "100",
      capitalCostRate: "50",
      current: widestPlan,
      proposed: smallest,
    }),
    expected: expect({ current: widestColumn, proposed: zero, delta: negated }, "adopt"),
  },
  // w2. w1 with the plans swapped: the widest negative Δ.
  widestKeep: {
    inputs: withMa25({
      variableCostRate: "100",
      capitalCostRate: "50",
      current: smallest,
      proposed: widestPlan,
    }),
    expected: expect({ current: zero, proposed: widestColumn, delta: widestColumn }, "keep"),
  },
} as const satisfies Record<string, CreditPolicyContrast>;
