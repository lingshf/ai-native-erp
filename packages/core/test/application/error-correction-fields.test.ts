// FAMA-67 (D1263) AC 2: FA-35's field rules — cases n1–n3, the materiality's two values and its
// empty choice, each number field's bounds (amounts to 999,999,999.99, rates to 100.00, all from
// 0), `-0`, two places at most, the amount format, trimming, the 20-character limit and the order
// required → invalid → out_of_range.
import { calculateErrorCorrection } from "@erp/core/application";
import { fa35FieldErrors, fa35ErrorCorrection as fa35, withFa35 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/error-correction.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const twentyChars = "00000000000500000.00";
const at = (field: string, text: string) => codesOf(withFa35({ [field]: text }));

/** Each number field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["recordedExpense", "0", MAX, "-0.01", OVER],
  ["correctExpense", "0.00", MAX, "-0.01", OVER],
  ["taxRate", "0", "100.00", "-0.01", "100.01"],
  ["reserveRate", "0.00", "100", "-0.01", "100.01"],
] as const;

describe("FA-35 field rules (cases n1–n3)", () => {
  it.each(fa35FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: material, B, C, r, k", () => {
    const all = {
      material: "",
      recordedExpense: "x",
      correctExpense: "",
      taxRate: "101",
      reserveRate: "1.001",
    };
    expect(codesOf(all)).toEqual([
      "material required",
      "recordedExpense invalid",
      "correctExpense required",
      "taxRate out_of_range",
      "reserveRate invalid",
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

  it("the materiality is exactly yes or no: other text, case or blanks are invalid", () => {
    expect([at("material", "yes"), at("material", "no")]).toEqual([[], []]);
    for (const text of ["maybe", "Yes", " no", "是"])
      expect(at("material", text)).toEqual(["material invalid"]);
  });

  it("-0 is zero and legal on every number field", () => {
    expect(
      codesOf(withFa35({ recordedExpense: "-0", correctExpense: "-0.00", taxRate: "-0" })),
    ).toEqual([]);
  });

  it("empty or blank text is required", () => {
    expect(at("correctExpense", "")).toEqual(["correctExpense required"]);
    expect(at("taxRate", "   ")).toEqual(["taxRate required"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000", "25%"])(
    "%s is invalid",
    (text) => {
      expect(at("reserveRate", text)).toEqual(["reserveRate invalid"]);
    },
  );

  it("one or two places, leading zeros and whole numbers are legal and change nothing", () => {
    expect(figuresOf(withFa35({ correctExpense: "0500000", taxRate: "25.0" }))).toEqual(
      fa35.expected,
    );
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withFa35({ recordedExpense: "  0.00\t" }))).toEqual(fa35.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    expect(twentyChars).toHaveLength(20);
    expect(at("correctExpense", `  ${twentyChars}  `)).toEqual([]);
    expect(at("correctExpense", `0${twentyChars}`)).toEqual(["correctExpense invalid"]);
  });

  it("an invalid text is not also out of range: 21 characters of a negative is invalid", () => {
    expect(at("taxRate", "-00000000000000001.00")).toEqual(["taxRate invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateErrorCorrection(withFa35({ correctExpense: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "correctExpense", code: "required" }],
    });
  });
});
