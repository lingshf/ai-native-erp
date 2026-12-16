// FAMA-65 (D1258) AC 2: MA-27's field rules — cases n1–n3 and n3′, each field's bounds (the margin
// and the new interest from 0.01, the shares whole from 1, the tax rate below 100), `-0`, two places
// at most, the formats, trimming and the 20-character limit, the order required → invalid →
// out_of_range, and no whole-set rule judged while a field is wrong.
import { calculateFinancialLeverage } from "@erp/core/application";
import {
  ma27Edges as edges,
  ma27FinancialLeverage as ma27,
  ma27FieldErrors,
  ma27RuleBreaks,
  withMa27,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/financial-leverage.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const MAX_SHARES = "9999999999";
const twentyChars = "00000000003000000.00";
const at = (field: string, text: string) => codesOf(withMa27({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["contributionMargin", "0.01", MAX, "0.00", OVER],
  ["fixedOperatingCost", "0", MAX, "-0.01", OVER],
  ["existingInterest", "0", MAX, "-0.01", OVER],
  ["preferredDividend", "0.00", MAX, "-0.01", OVER],
  ["taxRate", "0", "99.99", "-0.01", "100.00"],
  ["existingShares", "1", MAX_SHARES, "0", "10000000000"],
  ["newShares", "1", MAX_SHARES, "0", "10000000000"],
  ["newInterest", "0.01", MAX, "0", OVER],
] as const;

describe("MA-27 field rules (cases n1–n3, n3′)", () => {
  it.each(ma27FieldErrors.map((issueCase, index) => [`case ${index + 1}`, issueCase] as const))(
    "%s: every issue in Tab order",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("n3′: a margin of exactly 20 characters calculates the sample", () => {
    expect(edges.twentyCharacters.inputs.contributionMargin).toHaveLength(20);
    expect(JSON.stringify(figuresOf(edges.twentyCharacters.inputs))).toBe(
      JSON.stringify(ma27.expected),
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

  it("-0 is zero: legal where zero is, out of range on the margin and the new interest", () => {
    expect(codesOf(withMa27({ preferredDividend: "-0", taxRate: "-0.00" }))).toEqual([]);
    expect(at("contributionMargin", "-0")).toEqual(["contributionMargin out_of_range"]);
    expect(at("newInterest", "-0.00")).toEqual(["newInterest out_of_range"]);
  });

  it("empty or blank text is required", () => {
    expect(at("newShares", "")).toEqual(["newShares required"]);
    expect(at("taxRate", "   ")).toEqual(["taxRate required"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000"])(
    "%s is an invalid amount",
    (text) => {
      expect(at("existingInterest", text)).toEqual(["existingInterest invalid"]);
    },
  );

  it.each(["1.0", "1.5", "-1", "+1", "1e3", "1,000"])("%s is an invalid share count", (text) => {
    expect(at("existingShares", text)).toEqual(["existingShares invalid"]);
  });

  it("one or two places, leading zeros and whole numbers are legal", () => {
    expect(codesOf(withMa27({ contributionMargin: "3000000", taxRate: "025.0" }))).toEqual([]);
    expect(figuresOf(withMa27({ taxRate: "025.0", existingShares: "01000000" }))).toEqual(
      ma27.expected,
    );
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withMa27({ contributionMargin: "  3000000.00\t" }))).toEqual(ma27.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    expect(at("contributionMargin", `  ${twentyChars}  `)).toEqual([]);
    expect(at("contributionMargin", `0${twentyChars}`)).toEqual(["contributionMargin invalid"]);
  });

  it("an invalid text is not also out of range: 21 characters of a negative is invalid", () => {
    expect(at("fixedOperatingCost", "-00000000000000001.00")).toEqual([
      "fixedOperatingCost invalid",
    ]);
  });

  it("a field issue hides the whole-set rule: ri with no new shares reports the field only", () => {
    const [ri] = ma27RuleBreaks;
    if (!ri) throw new Error("ri missing");
    expect(calculateFinancialLeverage({ ...ri.inputs, newShares: "" })).toEqual({
      status: "fieldIssues",
      issues: [{ field: "newShares", code: "required" }],
    });
  });
});
