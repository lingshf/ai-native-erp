// FAMA-72 (D1290) AC 2: MA-31's field rules — cases n1–n3 and n2′, each field's bounds (dividend
// 0.01 to 999,999.99, growth 0 to 50.00, required return 0.01 to 100.00, price 0.01 to
// 999,999,999.99), `-0`, two places at most, the number formats, trimming, the 20-character limit
// and the order required → invalid → out_of_range; then the whole-set rule n4–n4″, judged only
// when every field is valid.
import { calculateStockValuation } from "@erp/core/application";
import {
  ma31Contrasts as contrasts,
  ma31FieldErrors,
  ma31RuleBreaks,
  ma31StockValuation as ma31,
  withMa31,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/stock-valuation.ts";

const at = (field: string, text: string) => codesOf(withMa31({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside; rs stays above g. */
const bounds = [
  ["dividend", "0.01", "999999.99", "0", "1000000.00"],
  ["growthRate", "0", "9.99", "-0.01", "50.01"],
  ["requiredReturn", "5.01", "100", "0", "100.01"],
  ["price", "0.01", "999999999.99", "0.00", "1000000000.00"],
] as const;

describe("MA-31 field rules (cases n1–n3)", () => {
  it.each(ma31FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: D0, g, rs, P", () => {
    const all = { dividend: "x", growthRate: "", requiredReturn: "101", price: " " };
    expect(codesOf(all)).toEqual([
      "dividend invalid",
      "growthRate required",
      "requiredReturn out_of_range",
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

  it("g = 50.00 is legal with rs above it", () => {
    expect(codesOf(withMa31({ growthRate: "50", requiredReturn: "50.01" }))).toEqual([]);
  });

  it("n2′: -0 for g is legal and calculates as 0 (case a); -0 for rs is out of range", () => {
    expect(figuresOf(withMa31({ growthRate: "-0" }))).toEqual(contrasts.zeroGrowth.expected);
    expect(at("requiredReturn", "-0")).toEqual(["requiredReturn out_of_range"]);
  });

  it.each(["2.001", "abc", "1e3", "1,000.00", "+2", "2.", ".5", "2 000", "5%"])(
    "%s is invalid",
    (text) => {
      expect(at("dividend", text)).toEqual(["dividend invalid"]);
    },
  );

  it("one place, leading zeros and whole numbers are legal and change nothing (a′: 05 is 5)", () => {
    const input = withMa31({
      dividend: "02",
      growthRate: "05",
      requiredReturn: "10.0",
      price: "40",
    });
    expect(figuresOf(input)).toEqual(ma31.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withMa31({ requiredReturn: "  10\t" }))).toEqual(ma31.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000040.00";
    expect(twenty).toHaveLength(20);
    expect(at("price", `  ${twenty}  `)).toEqual([]);
    expect(at("price", `0${twenty}`)).toEqual(["price invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateStockValuation(withMa31({ dividend: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "dividend", code: "required" }],
    });
  });
});

describe("MA-31 whole-set rule (cases n4–n4″)", () => {
  it.each(ma31RuleBreaks.map((example) => [example.inputs.growthRate, example] as const))(
    "g = %s with rs = 10: growth_not_below_return, no figures",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
      expect(calculateStockValuation(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "growth_not_below_return" }],
      });
    },
  );

  it("n4″: rs 0.01% above g is legal", () => {
    expect(codesOf(withMa31({ growthRate: "9.99" }))).toEqual([]);
  });

  it("a field issue comes first: the whole-set rule is not judged", () => {
    expect(codesOf(withMa31({ growthRate: "12", price: "" }))).toEqual(["price required"]);
  });
});
