// FAMA-61 (D1233 ②) AC 3: MA-26's field rules — cases n1–n3, the 20-character limit with blanks
// around it, blank equal to empty, each field's bounds — and the strict wire schema, which accepts
// every input the page accepts and rejects extra or missing keys, an attached `result`, a number
// and trimmed text over 20 characters.
import { optimalCashBalanceInputSchema } from "@erp/core/contracts/optimal-cash-balance-schema";
import {
  ma26FieldErrors,
  ma26Inputs,
  ma26OptimalCashBalance as ma26,
  type OptimalCashBalanceSampleInputs,
  withMa26,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/optimal-cash-balance.ts";

type Change = Partial<OptimalCashBalanceSampleInputs>;
const parsed = (input: unknown) => optimalCashBalanceInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);

/** The task book's bounds: each end is legal, one 0.01 outside it is out of range. */
const bounds: readonly [keyof OptimalCashBalanceSampleInputs, string, string, string][] = [
  ["cashRequirement", "0.01", "99999999999.99", "100000000000.00"],
  ["conversionCost", "0.01", "99999999.99", "100000000.00"],
  ["opportunityRate", "0.01", "100.00", "100.01"],
  ["currentBalance", "0.01", "99999999999.99", "100000000000.00"],
];

describe("MA-26 field rules (cases n1–n3)", () => {
  it.each(ma26FieldErrors.map((error) => [JSON.stringify(error.change), error] as const))(
    "%s",
    (_, { change, issues }) => {
      expect(codesOf(withMa26(change))).toEqual(issues);
      expect(messages(withMa26(change)) ?? []).toEqual(issues);
    },
  );

  it.each(bounds)("%s: %s and %s are legal, %s is out of range", (field, low, high, past) => {
    const at = (value: string): Change => ({ [field]: value });
    expect(codesOf(withMa26(at(low)))).toEqual([]);
    expect(codesOf(withMa26(at(high)))).toEqual([]);
    expect(codesOf(withMa26(at(past)))).toEqual([`${field} out_of_range`]);
    expect(codesOf(withMa26(at("0")))).toEqual([`${field} out_of_range`]);
  });

  it("three places, a percent sign or text is invalid", () => {
    expect(codesOf(withMa26({ opportunityRate: "6%" }))).toEqual(["opportunityRate invalid"]);
    expect(codesOf(withMa26({ conversionCost: "300.001" }))).toEqual(["conversionCost invalid"]);
    expect(codesOf(withMa26({ currentBalance: "1e5" }))).toEqual(["currentBalance invalid"]);
  });
});

describe("MA-26 wire schema (D1233 ②)", () => {
  it("accepts every input the page accepts: the sample, leading zeros, 6 for 6.00", () => {
    expect(accepts(ma26.inputs)).toBe(true);
    expect(accepts(withMa26({ opportunityRate: "6", cashRequirement: "0360000" }))).toBe(true);
  });

  it("rejects an extra or missing key, an attached result and a number", () => {
    const { currentBalance: _, ...missing } = ma26Inputs;
    expect(accepts({ ...ma26Inputs, result: ma26.expected })).toBe(false);
    expect(accepts({ ...ma26Inputs, delta: "480.00" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma26Inputs, opportunityRate: 6 })).toBe(false);
  });
});
