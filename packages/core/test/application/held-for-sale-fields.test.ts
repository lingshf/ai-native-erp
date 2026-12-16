// FAMA-64 (D1256) AC 2: FA-33's field rules — cases n1–n3 and n3′, each field's bounds (the cost
// from 0.01, every other field from 0), `-0`, two places at most, the amount format, trimming and
// the 20-character limit, the order required → invalid → out_of_range, and no whole-set rule
// judged while a field is wrong.
import { calculateHeldForSale } from "@erp/core/application";
import {
  fa33Contrasts as contrasts,
  fa33HeldForSale as fa33,
  fa33FieldErrors,
  fa33RuleBreaks,
  withFa33,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/held-for-sale.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const twentyChars = "00000000001000000.00";
const [n1, n2, n3] = fa33FieldErrors;
const at = (field: string, text: string) => codesOf(withFa33({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["cost", "0.01", MAX, "0.00", OVER],
  ["accumulatedDepreciation", "0", MAX, "-0.01", OVER],
  ["priorImpairment", "0.00", MAX, "-0.01", OVER],
  ["classificationFairValue", "0", MAX, "-0.01", OVER],
  ["classificationCostsToSell", "0", MAX, "-0.01", OVER],
  ["closingFairValue", "0", MAX, "-0.01", OVER],
  ["closingCostsToSell", "0", MAX, "-0.01", OVER],
] as const;

describe("FA-33 field rules (cases n1–n3, n3′)", () => {
  it.each([
    ["n1", n1],
    ["n2", n2],
    ["n3", n3],
  ] as const)("%s: every issue in Tab order", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
  });

  it("n3′: a cost of exactly 20 characters calculates the sample", () => {
    expect(contrasts.twentyCharacters.inputs.cost).toHaveLength(20);
    expect(JSON.stringify(figuresOf(contrasts.twentyCharacters.inputs))).toBe(
      JSON.stringify(fa33.expected),
    );
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} out_of_range`],
      [`${field} out_of_range`],
    ]);
  });

  it("-0 is zero: legal where zero is, out of range on the cost", () => {
    expect(codesOf(withFa33({ priorImpairment: "-0", closingCostsToSell: "-0.00" }))).toEqual([]);
    expect(at("cost", "-0")).toEqual(["cost out_of_range"]);
    expect(at("cost", "-0.00")).toEqual(["cost out_of_range"]);
  });

  it("empty or blank text is required", () => {
    expect(at("closingFairValue", "")).toEqual(["closingFairValue required"]);
    expect(at("closingFairValue", "   ")).toEqual(["closingFairValue required"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000"])(
    "%s is invalid",
    (text) => {
      expect(at("classificationFairValue", text)).toEqual(["classificationFairValue invalid"]);
    },
  );

  it("one or two places, leading zeros and whole numbers are legal", () => {
    expect(codesOf(withFa33({ cost: "1000000", closingFairValue: "0540000.0" }))).toEqual([]);
    expect(figuresOf(withFa33({ closingFairValue: "0540000.0" }))).toEqual(fa33.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withFa33({ cost: "  1000000.00\t" }))).toEqual(fa33.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    expect(at("cost", `  ${twentyChars}  `)).toEqual([]);
    expect(at("cost", `0${twentyChars}`)).toEqual(["cost invalid"]);
  });

  it("an invalid text is not also out of range: 21 characters of a negative is invalid", () => {
    expect(at("accumulatedDepreciation", "-00000000000000001.00")).toEqual([
      "accumulatedDepreciation invalid",
    ]);
  });

  it("a field issue hides the whole-set rules: rall with an empty cost reports the field only", () => {
    const rall = fa33RuleBreaks[3];
    if (!rall) throw new Error("rall missing");
    expect(calculateHeldForSale({ ...rall.inputs, cost: "" })).toEqual({
      status: "fieldIssues",
      issues: [{ field: "cost", code: "required" }],
    });
  });
});
