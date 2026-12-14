// FAMA-56 (D1195) AC 3: MA-23's field rules — case n one rule per row, blank equal to empty, each
// field's bounds, Rm = Rf legal and a change to Rf re-judging Rm — and the strict wire schema,
// which accepts every input the page accepts (rule 35, leading zeros and 1.2 / 1.20 included) and
// rejects extra or missing keys, an attached `result` and text over 20 characters.
import { type CostOfCapitalInput, costOfCapitalRanges } from "@erp/core/contracts/cost-of-capital";
import { costOfCapitalInputSchema } from "@erp/core/contracts/cost-of-capital-schema";
import {
  ma23CostOfCapital as ma23,
  ma23FieldErrors,
  ma23Inputs,
  withMa23,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/cost-of-capital.ts";

const parsed = (input: unknown) => costOfCapitalInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
/** Whole hundredths as a decimal string, signed. */
const decimal = (units: bigint): string =>
  units < 0n ? `-${decimal(-units)}` : `${units / 100n}.${String(units % 100n).padStart(2, "0")}`;
const fields = Object.keys(costOfCapitalRanges) as (keyof CostOfCapitalInput)[];

describe("MA-23 field rules (case n)", () => {
  it.each(ma23FieldErrors.map((error) => [JSON.stringify(error.change), error] as const))(
    "%s",
    (_, { change, issues }) => {
      expect(codesOf(withMa23(change))).toEqual(issues);
      expect(messages(withMa23(change))).toEqual(issues);
    },
  );

  it.each(fields)("%s: its bounds are legal, one 0.01 outside is out of range", (field) => {
    const [low, high] = costOfCapitalRanges[field];
    const widest = { riskFree: "0.00", marketReturn: "40.00" };
    const at = (units: bigint) => codesOf(withMa23({ ...widest, [field]: decimal(units) }));
    expect(at(low)).toEqual([]);
    expect(at(high)).toEqual([]);
    expect(at(low - 1n)).toEqual([`${field} out_of_range`]);
    expect(at(high + 1n)).toEqual([`${field} out_of_range`]);
  });

  it("whitespace only is left empty; three places or text is invalid", () => {
    expect(codesOf(withMa23({ beta: "  " }))).toEqual(["beta required"]);
    expect(codesOf(withMa23({ beta: "1.200" }))).toEqual(["beta invalid"]);
    expect(codesOf(withMa23({ growth: "5%" }))).toEqual(["growth invalid"]);
  });

  it("Rm = Rf is legal; raising Rf above Rm puts below_risk_free on Rm", () => {
    expect(codesOf(withMa23({ marketReturn: "3.00" }))).toEqual([]);
    expect(codesOf(withMa23({ riskFree: "10.00" }))).toEqual(["marketReturn below_risk_free"]);
  });

  it("Rm is not judged against Rf when either is invalid on its own", () => {
    expect(codesOf(withMa23({ riskFree: "20.01", marketReturn: "2.00" }))).toEqual([
      "riskFree out_of_range",
    ]);
    expect(codesOf(withMa23({ riskFree: "3.00", marketReturn: "1.234" }))).toEqual([
      "marketReturn invalid",
    ]);
  });
});

describe("MA-23 wire schema (D1195 ④)", () => {
  it("accepts every input the page accepts: the sample, leading zeros, 1.2 for 1.20", () => {
    expect(accepts(ma23.inputs)).toBe(true);
    expect(accepts(withMa23({ beta: "1.2", debtValue: "0004000000" }))).toBe(true);
    expect(codesOf(withMa23({ beta: "1.2", debtValue: "0004000000" }))).toEqual([]);
  });

  it("rejects an extra or missing key, an attached result and text over 20 characters", () => {
    const { equityValue: _, ...missing } = ma23Inputs;
    expect(accepts({ ...ma23Inputs, result: ma23.expected })).toBe(false);
    expect(accepts({ ...ma23Inputs, preferred: "0" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma23Inputs, debtValue: `${"0".repeat(11)}4000000.00` })).toBe(false);
    expect(accepts({ ...ma23Inputs, beta: 1.2 })).toBe(false);
  });
});
