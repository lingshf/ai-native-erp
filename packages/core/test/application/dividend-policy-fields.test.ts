// FAMA-68 (D1265) AC 2: MA-28's field rules — cases n1–n3, each field's bounds (amounts to
// 999,999,999.99, ratios to 100.00, all from 0), `-0`, two places at most, the number format,
// trimming, the 20-character limit and the order required → invalid → out_of_range.
import { calculateDividendPolicy } from "@erp/core/application";
import { ma28FieldErrors, ma28DividendPolicy as ma28, withMa28 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/dividend-policy.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const twentyChars = "00000000002000000.00";
const at = (field: string, text: string) => codesOf(withMa28({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["netIncome", "0", MAX, "-0.01", OVER],
  ["investmentRequirement", "0.00", MAX, "-0.01", OVER],
  ["targetEquityRatio", "0", "100.00", "-0.01", "100.01"],
  ["payoutRatio", "0.00", "100", "-0.01", "100.01"],
] as const;

describe("MA-28 field rules (cases n1–n3)", () => {
  it.each(ma28FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: NI, I, e, p", () => {
    const all = {
      netIncome: "x",
      investmentRequirement: "",
      targetEquityRatio: "101",
      payoutRatio: "1.001",
    };
    expect(codesOf(all)).toEqual([
      "netIncome invalid",
      "investmentRequirement required",
      "targetEquityRatio out_of_range",
      "payoutRatio invalid",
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

  it("-0 is zero and legal on every field", () => {
    const zeros = { netIncome: "-0", investmentRequirement: "-0.00" };
    expect(codesOf(withMa28({ ...zeros, targetEquityRatio: "-0", payoutRatio: "-0.0" }))).toEqual(
      [],
    );
  });

  it("empty or blank text is required", () => {
    expect(at("netIncome", "")).toEqual(["netIncome required"]);
    expect(at("payoutRatio", "   ")).toEqual(["payoutRatio required"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000", "40%"])(
    "%s is invalid",
    (text) => {
      expect(at("payoutRatio", text)).toEqual(["payoutRatio invalid"]);
    },
  );

  it("one or two places, leading zeros and whole numbers are legal and change nothing", () => {
    expect(figuresOf(withMa28({ netIncome: "02000000", payoutRatio: "40.0" }))).toEqual(
      ma28.expected,
    );
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withMa28({ investmentRequirement: "  1800000\t" }))).toEqual(ma28.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    expect(twentyChars).toHaveLength(20);
    expect(at("netIncome", `  ${twentyChars}  `)).toEqual([]);
    expect(at("netIncome", `0${twentyChars}`)).toEqual(["netIncome invalid"]);
  });

  it("an invalid text is not also out of range: 21 characters of a negative is invalid", () => {
    expect(at("targetEquityRatio", "-00000000000000001.00")).toEqual(["targetEquityRatio invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateDividendPolicy(withMa28({ netIncome: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "netIncome", code: "required" }],
    });
  });
});
