// FAMA-71 (D1285) AC 2: MA-30's field rules — cases n1–n3 and n2′, each field's bounds (face
// value and price from 0.01 to 999,999,999.99, rates 0 to 100.00, the term a whole 1 to 30),
// `-0`, two places at most, the number formats, trimming, the 20-character limit and the order
// required → invalid → out_of_range. A price above face value is legal (p1).
import { calculateBondValuation } from "@erp/core/application";
import {
  ma30BondValuation as ma30,
  ma30Contrasts as contrasts,
  ma30FieldErrors,
  withMa30,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/bond-valuation.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const at = (field: string, text: string) => codesOf(withMa30({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["faceValue", "0.01", MAX, "0", OVER],
  ["couponRate", "0", "100.00", "-0.01", "100.01"],
  ["discountRate", "0.00", "100", "-0.01", "100.01"],
  ["years", "1", "30", "0", "31"],
  ["price", "0.01", MAX, "0.00", OVER],
] as const;

describe("MA-30 field rules (cases n1–n3)", () => {
  it.each(ma30FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: M, c, r, n, P", () => {
    const all = { faceValue: "x", couponRate: "", discountRate: "101", years: "5.0", price: " " };
    expect(codesOf(all)).toEqual([
      "faceValue invalid",
      "couponRate required",
      "discountRate out_of_range",
      "years invalid",
      "price required",
    ]);
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are out of range", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} out_of_range`],
      [`${field} out_of_range`],
    ]);
  });

  it("n2′: -0 for r is legal and calculates as 0 (case d); -0 years is out of range", () => {
    expect(figuresOf(withMa30({ discountRate: "-0" }))).toEqual(contrasts.noDiscount.expected);
    expect(at("years", "-0")).toEqual(["years out_of_range"]);
  });

  it("the term takes whole numbers only, leading zeros included (a′: 05 is 5)", () => {
    expect(figuresOf(withMa30({ years: "05" }))).toEqual(ma30.expected);
    expect(at("years", "5.0")).toEqual(["years invalid"]);
    expect(at("years", "5.5")).toEqual(["years invalid"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000", "5%"])(
    "%s is invalid",
    (text) => {
      expect(at("couponRate", text)).toEqual(["couponRate invalid"]);
    },
  );

  it("one place, leading zeros and whole numbers are legal and change nothing", () => {
    const input = withMa30({ faceValue: "01000", couponRate: "8.0", price: "920" });
    expect(figuresOf(input)).toEqual(ma30.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withMa30({ discountRate: "  10\t" }))).toEqual(ma30.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000920.00";
    expect(twenty).toHaveLength(20);
    expect(at("price", `  ${twenty}  `)).toEqual([]);
    expect(at("price", `0${twenty}`)).toEqual(["price invalid"]);
  });

  it("p1: a price above face value is legal", () => {
    expect(codesOf(contrasts.abovePar.inputs)).toEqual([]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateBondValuation(withMa30({ faceValue: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "faceValue", code: "required" }],
    });
  });
});
