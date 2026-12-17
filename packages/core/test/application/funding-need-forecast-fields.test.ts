// FAMA-70 (D1278) AC 2: MA-29's field rules — cases n1–n3, each field's bounds (both sales from
// 0.01, the other amounts from 0, all to 999,999,999.99; ratios 0 to 100.00), `-0`, two places at
// most, the number format, trimming, the 20-character limit, the order required → invalid →
// out_of_range, and a field issue hiding the whole-set rule.
import { calculateFundingNeedForecast } from "@erp/core/application";
import {
  ma29FieldErrors,
  ma29FundingNeedForecast as ma29,
  ma29RuleBreaks,
  withMa29,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/funding-need-forecast.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const twentyChars = "00000000010000000.00";
const at = (field: string, text: string) => codesOf(withMa29({ [field]: text }));

/**
 * Each field's lowest and highest legal text and the texts just outside. A legal sales bound may
 * break the whole-set rule against the sample's other sales; that is not a field issue.
 */
const bounds = [
  ["baseSales", "0.01", MAX, "0", OVER],
  ["forecastSales", "0.01", MAX, "0.00", OVER],
  ["operatingAssets", "0", MAX, "-0.01", OVER],
  ["operatingLiabilities", "0.00", MAX, "-0.01", OVER],
  ["netProfitMargin", "0", "100.00", "-0.01", "100.01"],
  ["payoutRatio", "0.00", "100", "-0.01", "100.01"],
  ["financialAssets", "0", MAX, "-0.01", OVER],
] as const;

describe("MA-29 field rules (cases n1–n3)", () => {
  it.each(ma29FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: S0, S1, A0, L0, P, d, F", () => {
    const all = {
      baseSales: "x",
      forecastSales: "",
      operatingAssets: "-1",
      operatingLiabilities: "1.001",
      netProfitMargin: "101",
      payoutRatio: "   ",
      financialAssets: "1e3",
    };
    expect(codesOf(all)).toEqual([
      "baseSales invalid",
      "forecastSales required",
      "operatingAssets out_of_range",
      "operatingLiabilities invalid",
      "netProfitMargin out_of_range",
      "payoutRatio required",
      "financialAssets invalid",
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

  it("-0 is zero: legal where zero is, out of range on the sales", () => {
    const zeros = { operatingAssets: "-0", operatingLiabilities: "-0.00", netProfitMargin: "-0" };
    expect(codesOf(withMa29({ ...zeros, payoutRatio: "-0.0", financialAssets: "-0" }))).toEqual([]);
    expect(at("baseSales", "-0")).toEqual(["baseSales out_of_range"]);
  });

  it("-0 for F calculates as 0 (a′ row: not a new value)", () => {
    expect(figuresOf(withMa29({ financialAssets: "-0" }))).toEqual(
      figuresOf(withMa29({ financialAssets: "0" })),
    );
  });

  it("empty or blank text is required, F included", () => {
    expect(at("baseSales", "")).toEqual(["baseSales required"]);
    expect(at("financialAssets", "   ")).toEqual(["financialAssets required"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000", "5%"])(
    "%s is invalid",
    (text) => {
      expect(at("netProfitMargin", text)).toEqual(["netProfitMargin invalid"]);
    },
  );

  it("one or two places, leading zeros and whole numbers are legal and change nothing", () => {
    const input = withMa29({ operatingAssets: "06000000", operatingLiabilities: "2000000.0" });
    expect(figuresOf(input)).toEqual(ma29.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withMa29({ forecastSales: "  12000000\t" }))).toEqual(ma29.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    expect(twentyChars).toHaveLength(20);
    expect(at("baseSales", `  ${twentyChars}  `)).toEqual([]);
    expect(at("baseSales", `0${twentyChars}`)).toEqual(["baseSales invalid"]);
  });

  it("an invalid text is not also out of range: 21 characters of a negative is invalid", () => {
    expect(at("financialAssets", "-00000000000000001.00")).toEqual(["financialAssets invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateFundingNeedForecast(withMa29({ baseSales: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "baseSales", code: "required" }],
    });
  });

  it("a field issue hides the whole-set rule: n4 without a payout ratio", () => {
    const [n4] = ma29RuleBreaks;
    if (!n4) throw new Error("n4 missing");
    expect(calculateFundingNeedForecast({ ...n4.inputs, payoutRatio: "" })).toEqual({
      status: "fieldIssues",
      issues: [{ field: "payoutRatio", code: "required" }],
    });
  });
});
