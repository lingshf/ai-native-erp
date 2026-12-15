// FAMA-57 (D1213) AC 3: MA-24's field rules — case n one rule per row, blank equal to empty, each
// field's bounds, the capital rule judged only on valid parts — and the strict wire schema, which
// accepts every input the page accepts (rule 35, leading zeros and 25 / 25.00 included) and
// rejects extra or missing keys, an attached `result` and trimmed text over 20 characters.
import {
  type EconomicValueAddedInput,
  economicValueAddedRanges,
} from "@erp/core/contracts/economic-value-added";
import { economicValueAddedInputSchema } from "@erp/core/contracts/economic-value-added-schema";
import {
  ma24EconomicValueAdded as ma24,
  ma24FieldErrors,
  ma24Inputs,
  withMa24,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/economic-value-added.ts";

const parsed = (input: unknown) => economicValueAddedInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
/** Whole hundredths as a decimal string, signed. */
const decimal = (units: bigint): string =>
  units < 0n ? `-${decimal(-units)}` : `${units / 100n}.${String(units % 100n).padStart(2, "0")}`;
const fields = Object.keys(economicValueAddedRanges) as (keyof EconomicValueAddedInput)[];
const twentyChars = "00000099999999999.99";

describe("MA-24 field rules (case n)", () => {
  it.each(ma24FieldErrors.map((error) => [JSON.stringify(error.change), error] as const))(
    "%s",
    (_, { change, issues }) => {
      expect(codesOf(withMa24(change))).toEqual(issues);
      expect(messages(withMa24(change))).toEqual(issues);
    },
  );

  it.each(fields)("%s: its bounds are legal, one 0.01 outside is out of range", (field) => {
    const [low, high] = economicValueAddedRanges[field];
    const at = (units: bigint) => codesOf(withMa24({ [field]: decimal(units) }));
    expect(at(low)).toEqual([]);
    // The widest construction in progress leaves no capital: only the cross-field rule fires.
    expect(at(high)).toEqual(field === "construction" ? ["construction capital_not_positive"] : []);
    expect(at(low - 1n)).toEqual([`${field} out_of_range`]);
    expect(at(high + 1n)).toEqual([`${field} out_of_range`]);
  });

  it("three places or text is invalid; NI may be negative", () => {
    expect(codesOf(withMa24({ taxRate: "25.001" }))).toEqual(["taxRate invalid"]);
    expect(codesOf(withMa24({ costRate: "5.5%" }))).toEqual(["costRate invalid"]);
    expect(codesOf(withMa24({ netProfit: "-8000000" }))).toEqual([]);
  });

  it("capital 0.01 is legal; capital 0 puts capital_not_positive on construction", () => {
    expect(codesOf(withMa24({ construction: "99999999.99" }))).toEqual([]);
    expect(codesOf(withMa24({ construction: "100000000.00" }))).toEqual([
      "construction capital_not_positive",
    ]);
  });

  it("20 characters after trimming are legal; 21 are invalid", () => {
    expect(codesOf(withMa24({ netProfit: twentyChars }))).toEqual([]);
    expect(codesOf(withMa24({ netProfit: `  ${twentyChars}  ` }))).toEqual([]);
    expect(codesOf(withMa24({ netProfit: `0${twentyChars}` }))).toEqual(["netProfit invalid"]);
  });
});

describe("MA-24 wire schema (D1213 ④)", () => {
  it("accepts every input the page accepts: the sample, leading zeros, 25 for 25.00", () => {
    expect(accepts(ma24.inputs)).toBe(true);
    expect(accepts(withMa24({ taxRate: "25", equity: "0060000000" }))).toBe(true);
    expect(accepts(withMa24({ netProfit: twentyChars }))).toBe(true);
  });

  it("rejects an extra or missing key, an attached result and text over 20 characters", () => {
    const { costRate: _, ...missing } = ma24Inputs;
    expect(accepts({ ...ma24Inputs, result: ma24.expected })).toBe(false);
    expect(accepts({ ...ma24Inputs, goodwill: "0" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts(withMa24({ netProfit: `0${twentyChars}` }))).toBe(false);
    expect(accepts({ ...ma24Inputs, taxRate: 25 })).toBe(false);
  });
});
