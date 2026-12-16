// FAMA-63 (D1251) AC 4–5: FA-32's field rules — cases n1–n3, each field's bounds, `-0`, four
// places for a rate, 20 characters after trimming — and the strict nine-key wire schema, which
// accepts exactly what the page accepts and rejects extra or missing keys and a non-string value.
import { fxStatementTranslationInputSchema } from "@erp/core/contracts/fx-statement-translation-schema";
import {
  fa32FieldErrors,
  fa32Inputs,
  fa32FxStatementTranslation as fa32,
  withFa32,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf } from "../support/fx-statement-translation.ts";

const parsed = (input: unknown) => fxStatementTranslationInputSchema.safeParse(input);
const accepts = (input: unknown) => parsed(input).success;
const messages = (input: unknown) =>
  parsed(input).error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`);
const twentyChars = "00000000001000000.00";
const [n1, n2, n3] = fa32FieldErrors;

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["totalAssets", "0.01", "999999999.99", "0.00", "1000000000.00"],
  ["totalLiabilities", "0.01", "999999999.99", "-0.01", "1000000000.00"],
  ["paidInCapital", "0.01", "999999999.99", "0", "1000000000.00"],
  ["netProfit", "-999999999.99", "999999999.99", "-1000000000.00", "1000000000.00"],
  ["openingRetainedEarnings", "-999999999.99", "999999999.99", "-1000000000", "1000000000"],
  ["openingTranslationDifference", "-999999999.99", "999999999.99", "-1000000000", "1000000000"],
  ["closingRate", "0.0001", "99.9999", "0.0000", "100.0000"],
  ["capitalRate", "0.0001", "99.9999", "0", "100"],
  ["averageRate", "0.0001", "99.9999", "-0.0001", "100"],
] as const;

describe("FA-32 field rules (cases n1–n3)", () => {
  it.each([
    ["n1", n1],
    ["n2", n2],
    ["n3", n3],
  ] as const)("%s: every issue in Tab order, the same in the schema", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
    expect(messages(inputs)).toEqual(issues);
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    const at = (text: string) => codesOf(withFa32({ [field]: text }));
    expect([at(low), at(high)]).toEqual([[], []]);
    expect([at(under), at(over)]).toEqual([[`${field} out_of_range`], [`${field} out_of_range`]]);
  });

  it("-0 is zero on a signed field and out of range on a positive field or a rate", () => {
    expect(codesOf(withFa32({ netProfit: "-0", openingRetainedEarnings: "-0.00" }))).toEqual([]);
    expect(codesOf(withFa32({ totalAssets: "-0", closingRate: "-0.0000" }))).toEqual([
      "totalAssets out_of_range",
      "closingRate out_of_range",
    ]);
  });

  it("a rate takes four places, not five; an amount two, not three; letters are invalid", () => {
    expect(codesOf(withFa32({ closingRate: "7.1000" }))).toEqual([]);
    expect(codesOf(withFa32({ closingRate: "7.10000" }))).toEqual(["closingRate invalid"]);
    expect(codesOf(withFa32({ netProfit: "150000.001" }))).toEqual(["netProfit invalid"]);
    expect(codesOf(withFa32({ averageRate: "7e0" }))).toEqual(["averageRate invalid"]);
  });

  it("20 characters after trimming are legal; 21 are invalid", () => {
    expect(codesOf(withFa32({ paidInCapital: twentyChars }))).toEqual([]);
    expect(codesOf(withFa32({ paidInCapital: `  ${twentyChars}  ` }))).toEqual([]);
    expect(codesOf(withFa32({ paidInCapital: `0${twentyChars}` }))).toEqual([
      "paidInCapital invalid",
    ]);
  });

  it("negative net assets and unrelated foreign figures are no error", () => {
    expect(codesOf(withFa32({ totalAssets: "0.01", netProfit: "999999999.99" }))).toEqual([]);
  });
});

describe("FA-32 wire schema (D1251)", () => {
  it("accepts every input the page accepts: leading zeros, whole numbers, blanks, 20 characters", () => {
    expect(accepts(fa32.inputs)).toBe(true);
    expect(accepts(withFa32({ closingRate: "07.1", totalAssets: "2000000" }))).toBe(true);
    expect(accepts(withFa32({ paidInCapital: twentyChars }))).toBe(true);
    expect(accepts(withFa32({ paidInCapital: `  ${twentyChars}  ` }))).toBe(true);
  });

  it("rejects a missing key, extra keys, a result, a number and 21 characters", () => {
    const { averageRate: _, ...missing } = fa32Inputs;
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa32Inputs, result: fa32.expected })).toBe(false);
    expect(accepts({ ...fa32Inputs, note: "" })).toBe(false);
    expect(accepts({ ...fa32Inputs, closingRate: 7.1 })).toBe(false);
    expect(accepts(withFa32({ paidInCapital: `0${twentyChars}` }))).toBe(false);
  });
});
