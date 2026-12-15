// FAMA-58 (D1217) AC 3–4: FA-29's field rules — cases n1–n4, each field's bounds, whole counts,
// the year rows sized by n, the cross-field rules judged only on valid parts and re-judged on
// change — and the strict wire schema, which accepts every input the page accepts (rule 35,
// leading zeros and 12 / 12.00 included) and rejects wrong row counts, extra or missing keys, an
// attached `result` and trimmed text over 20 characters.
import { shareBasedPaymentInputSchema } from "@erp/core/contracts/share-based-payment-schema";
import {
  fa29FieldErrors,
  fa29Inputs,
  fa29ShareBasedPayment as fa29,
  withFa29,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/share-based-payment.ts";

const parsed = (input: unknown) => shareBasedPaymentInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
const twentyChars = "00000000000099999.99";
const times = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);

/** One year, nobody left and no exercise: every scalar bound is reachable without a cross rule. */
const free = (change: Record<string, string>) =>
  withFa29({
    grantees: "10000",
    vestingYears: "1",
    left: ["0"],
    expected: [],
    exercisedPersons: "0",
    ...change,
  });
/** Each scalar field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["fairValue", "0.01", "99999.99", "0.00", "100000.00"],
  ["optionsPerPerson", "1", "100000", "0", "100001"],
  ["grantees", "1", "10000", "0", "10001"],
  ["vestingYears", "1", "1", "0", "6"],
  ["exercisePrice", "0.00", "99999.99", "-0.01", "100000.00"],
  ["parValue", "0.01", "100.00", "0.00", "100.01"],
  ["exercisedPersons", "0", "10000", "-1", "10001"],
] as const;

describe("FA-29 field rules (cases n1–n4)", () => {
  it.each(fa29FieldErrors.map((error) => [JSON.stringify(error.change), error] as const))(
    "%s",
    (_, { change, issues }) => {
      expect(codesOf(withFa29(change))).toEqual(issues);
      expect(messages(withFa29(change))).toEqual(issues);
    },
  );

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    const at = (text: string) => codesOf(free({ [field]: text }));
    expect([at(low), at(high)]).toEqual([[], []]);
    expect([at(under), at(over)]).toEqual(times(2, [`${field} out_of_range`]));
  });

  it("n is 1 to 5; a year row's count is 0 to G", () => {
    const fiveYears = { left: ["0", "0", "0", "0", "0"], expected: ["0", "0", "0", "0"] };
    expect(codesOf(withFa29({ vestingYears: "5", ...fiveYears }))).toEqual([]);
    expect(codesOf(withFa29({ vestingYears: "0" }))).toEqual(["vestingYears out_of_range"]);
    expect(codesOf(withFa29({ left: ["-1", "18", "24"] }))).toEqual(["left.0 out_of_range"]);
  });

  it("counts are whole: 1.0 and 1.5 are invalid; amounts take at most two places", () => {
    expect(codesOf(withFa29({ optionsPerPerson: "200.0" }))).toEqual(["optionsPerPerson invalid"]);
    expect(codesOf(withFa29({ expected: ["25", "22.5"] }))).toEqual(["expected.1 invalid"]);
    expect(codesOf(withFa29({ fairValue: "12.001" }))).toEqual(["fairValue invalid"]);
  });

  it("a missing year row is required; extra rows beyond n are not judged", () => {
    expect(codesOf(withFa29({ left: ["10", "18"] }))).toEqual(["left.2 required"]);
    expect(codesOf(withFa29({ vestingYears: "2", left: ["10", "18", "x"] }))).toEqual([]);
  });

  it("a cross-field rule waits for every field it involves to be valid on its own", () => {
    expect(codesOf(withFa29({ grantees: "x9" }))).toEqual(["grantees invalid"]);
    expect(codesOf(withFa29({ left: ["10", "18", ""], exercisedPersons: "999" }))).toEqual([
      "left.2 required",
    ]);
    expect(codesOf(withFa29({ parValue: "20.00", exercisePrice: "" }))).toEqual([
      "exercisePrice required",
    ]);
    expect(codesOf(withFa29({ left: ["", "8", "24"], expected: ["5", "22"] }))).toEqual([
      "left.0 required",
    ]);
  });

  it("n3 clears when M is 0; n4 clears when G is back to 150", () => {
    expect(codesOf(withFa29({ parValue: "20.00", exercisedPersons: "0" }))).toEqual([]);
    expect(codesOf(withFa29({ grantees: "150" }))).toEqual([]);
  });

  it("20 characters after trimming are legal; 21 are invalid", () => {
    expect(codesOf(withFa29({ fairValue: twentyChars }))).toEqual([]);
    expect(codesOf(withFa29({ fairValue: `  ${twentyChars}  ` }))).toEqual([]);
    expect(codesOf(withFa29({ fairValue: `0${twentyChars}` }))).toEqual(["fairValue invalid"]);
  });
});

describe("FA-29 wire schema (D1217)", () => {
  it("accepts every input the page accepts: the sample, leading zeros, 12 for 12.00", () => {
    expect(accepts(fa29.inputs)).toBe(true);
    expect(accepts(withFa29({ fairValue: "12", grantees: "0150" }))).toBe(true);
    expect(accepts(withFa29({ fairValue: twentyChars }))).toBe(true);
  });

  it("rejects year rows whose count does not match n", () => {
    expect(messages(withFa29({ left: ["10", "18", "24", "24"] }))).toEqual(["left length"]);
    expect(messages(withFa29({ expected: ["25"] }))).toEqual([
      "expected.1 required",
      "expected length",
    ]);
  });

  it("rejects an extra or missing key, an attached result and text over 20 characters", () => {
    const { exercisedPersons: _, ...missing } = fa29Inputs;
    expect(accepts({ ...fa29Inputs, result: fa29.expected })).toBe(false);
    expect(accepts({ ...fa29Inputs, vestedPersons: "126" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts(withFa29({ fairValue: `0${twentyChars}` }))).toBe(false);
    expect(accepts({ ...fa29Inputs, grantees: 150 })).toBe(false);
  });
});
