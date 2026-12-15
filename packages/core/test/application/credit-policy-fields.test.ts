// FAMA-60 (D1232) AC 3: MA-25's field rules — cases n1–n3, blank equal to empty, each field's
// bounds, whole days, the cross-field rule judged only on valid parts and d > 0 with p = 0 legal —
// and the strict wire schema, which accepts every input the page accepts and rejects extra or
// missing keys at either level, an attached `result` and trimmed text over 20 characters.
import { creditPolicyInputSchema } from "@erp/core/contracts/credit-policy-schema";
import {
  type CreditPolicySampleChange,
  ma25CreditPolicy as ma25,
  ma25FieldErrors,
  ma25Inputs,
  withMa25,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/credit-policy.ts";

const parsed = (input: unknown) => creditPolicyInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);

/** The task book's bounds, one 0.01 (or one day) inside each end, then just outside it. */
const bounds: readonly [string, CreditPolicySampleChange, CreditPolicySampleChange][] = [
  ["variableCostRate", { variableCostRate: "0" }, { variableCostRate: "100.01" }],
  ["capitalCostRate", { capitalCostRate: "50" }, { capitalCostRate: "-0.01" }],
  [
    "proposed.sales",
    { proposed: { sales: "99999999999.99" } },
    { proposed: { sales: "100000000000" } },
  ],
  [
    "current.collectionDays",
    { current: { collectionDays: "360" } },
    { current: { collectionDays: "-1" } },
  ],
  [
    "current.badDebtRate",
    { current: { badDebtRate: "100" } },
    { current: { badDebtRate: "-0.01" } },
  ],
  [
    "proposed.discountRate",
    { proposed: { discountRate: "10" } },
    { proposed: { discountRate: "-0.01" } },
  ],
  [
    "proposed.discountShare",
    { proposed: { discountShare: "100" } },
    { proposed: { discountShare: "100.01" } },
  ],
  [
    "current.collectionCost",
    { current: { collectionCost: "99999999999.99" } },
    { current: { collectionCost: "100000000000.00" } },
  ],
];

describe("MA-25 field rules (cases n1–n3)", () => {
  it.each(ma25FieldErrors.map((error) => [JSON.stringify(error.change), error] as const))(
    "%s",
    (_, { change, issues }) => {
      expect(codesOf(withMa25(change))).toEqual(issues);
      expect(messages(withMa25(change)) ?? []).toEqual(issues);
    },
  );

  it.each(bounds)("%s: its bound is legal, one step outside is out of range", (path, at, past) => {
    expect(codesOf(withMa25(at))).toEqual([]);
    expect(codesOf(withMa25(past))).toEqual([`${path} out_of_range`]);
  });

  it("days are whole; three places or text is invalid", () => {
    expect(codesOf(withMa25({ current: { collectionDays: "30.00" } }))).toEqual([
      "current.collectionDays invalid",
    ]);
    expect(codesOf(withMa25({ variableCostRate: "60%" }))).toEqual(["variableCostRate invalid"]);
    expect(codesOf(withMa25({ proposed: { badDebtRate: "2.501" } }))).toEqual([
      "proposed.badDebtRate invalid",
    ]);
  });
});

describe("MA-25 wire schema (D1232 ④)", () => {
  it("accepts every input the page accepts: the sample, leading zeros, 60 for 60.00", () => {
    expect(accepts(ma25.inputs)).toBe(true);
    expect(accepts(withMa25({ variableCostRate: "060", current: { sales: "024000000" } }))).toBe(
      true,
    );
  });

  it("rejects an extra or missing key at either level, an attached result and a number", () => {
    const { collectionCost: _, ...shortPlan } = ma25Inputs.current;
    const { capitalCostRate: __, ...missing } = ma25Inputs;
    expect(accepts({ ...ma25Inputs, result: ma25.expected })).toBe(false);
    expect(accepts({ ...ma25Inputs, taxRate: "25" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma25Inputs, current: shortPlan })).toBe(false);
    expect(accepts({ ...ma25Inputs, proposed: { ...ma25Inputs.proposed, creditDays: "60" } })).toBe(
      false,
    );
    expect(accepts({ ...ma25Inputs, variableCostRate: 60 })).toBe(false);
  });
});
