// FAMA-73 (D1299) AC 2: MA-32's field rules — cases n1–n3 and n2′, each field's bounds (the first
// two years' cash flows −999,999.99 to 999,999.99, the third 0.01 to 999,999.99, the cost of
// capital 0.01 to 100.00, the growth rate 0 to 50.00, net debt −999,999,999.99 to
// 999,999,999.99), `-0`, two places at most, `10%` and `--1`, trimming, the 20-character limit and
// the order required → invalid → out_of_range; then the whole-set rule n4–n4″, judged only when
// every field is valid.
import { calculateEnterpriseValuation } from "@erp/core/application";
import {
  ma32Contrasts as contrasts,
  ma32EnterpriseValuation as ma32,
  ma32FieldErrors,
  ma32RuleBreaks,
  withMa32,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/enterprise-valuation.ts";

const at = (field: string, text: string) => codesOf(withMa32({ [field]: text }));

/** Each field's lowest and highest legal text and the texts just outside; w stays above g. */
const bounds = [
  ["fcf1", "-999999.99", "999999.99", "-1000000", "1000000.00"],
  ["fcf2", "-999999.99", "999999.99", "-1000000.00", "1000000"],
  ["fcf3", "0.01", "999999.99", "0", "1000000"],
  ["wacc", "5.01", "100", "0", "100.01"],
  ["growthRate", "0", "9.99", "-0.01", "50.01"],
  ["netDebt", "-999999999.99", "999999999.99", "-1000000000", "1000000000.00"],
] as const;

describe("MA-32 field rules (cases n1–n3)", () => {
  it.each(ma32FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: F1, F2, F3, w, g, ND", () => {
    const all = {
      fcf1: "x",
      fcf2: "",
      fcf3: "0",
      wacc: "10%",
      growthRate: " ",
      netDebt: "1000000000",
    };
    expect(codesOf(all)).toEqual([
      "fcf1 invalid",
      "fcf2 required",
      "fcf3 out_of_range",
      "wacc invalid",
      "growthRate required",
      "netDebt out_of_range",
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

  it("n2′: F1 −999999.99, F2 0 and ND −999999999.99 together are legal", () => {
    const lowest = withMa32({ fcf1: "-999999.99", fcf2: "0", netDebt: "-999999999.99" });
    expect(codesOf(lowest)).toEqual([]);
  });

  it("n2′: -0 for g reads as 0; -0 for F3 or w is out of range", () => {
    expect(figuresOf(withMa32({ growthRate: "-0" }))).toEqual(contrasts.negativeZero.expected);
    expect(figuresOf(withMa32({ growthRate: "0" }))).toEqual(contrasts.negativeZero.expected);
    expect(at("fcf3", "-0")).toEqual(["fcf3 out_of_range"]);
    expect(at("wacc", "-0")).toEqual(["wacc out_of_range"]);
  });

  it("-0 for a signed amount reads as 0: ND -0 is ND 0", () => {
    expect(figuresOf(withMa32({ netDebt: "-0" }))).toEqual(figuresOf(withMa32({ netDebt: "0" })));
  });
});

describe("MA-32 field rules: text forms and length", () => {
  it.each(["600.001", "abc", "1e3", "1,000.00", "+2", "2.", ".5", "2 000", "10%", "--1", "-"])(
    "%s is invalid",
    (text) => {
      expect(at("fcf1", text)).toEqual(["fcf1 invalid"]);
    },
  );

  it("`10%` is invalid for a rate; `-1000000` is out of range, `--1` invalid", () => {
    expect(at("wacc", "10%")).toEqual(["wacc invalid"]);
    expect(at("fcf2", "-1000000")).toEqual(["fcf2 out_of_range"]);
    expect(at("netDebt", "--1")).toEqual(["netDebt invalid"]);
  });

  it("one place, leading zeros and whole numbers are legal and change nothing (a′)", () => {
    const input = withMa32({
      fcf1: "600",
      fcf2: "0700",
      fcf3: "800.0",
      wacc: "010",
      growthRate: "5.0",
      netDebt: "3000",
    });
    expect(figuresOf(input)).toEqual(ma32.expected);
    expect(figuresOf(withMa32({ wacc: "10.0" }))).toEqual(ma32.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withMa32({ wacc: "  10\t" }))).toEqual(ma32.expected);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000003000.00";
    expect(twenty).toHaveLength(20);
    expect(at("netDebt", `  ${twenty}  `)).toEqual([]);
    expect(at("netDebt", `0${twenty}`)).toEqual(["netDebt invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateEnterpriseValuation(withMa32({ fcf1: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "fcf1", code: "required" }],
    });
  });
});

describe("MA-32 whole-set rule (cases n4–n4″)", () => {
  it.each(ma32RuleBreaks.map((example) => [example.inputs.growthRate, example] as const))(
    "g = %s with w = 10: growth_not_below_wacc, no figures",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
      expect(calculateEnterpriseValuation(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "growth_not_below_wacc" }],
      });
    },
  );

  it("n4″: w 0.01% above g is legal", () => {
    expect(codesOf(withMa32({ growthRate: "9.99" }))).toEqual([]);
    expect(codesOf(withMa32({ wacc: "50.01", growthRate: "50" }))).toEqual([]);
  });

  it("n4′: a field issue comes first: the whole-set rule is not judged", () => {
    expect(codesOf(withMa32({ growthRate: "12", netDebt: "" }))).toEqual(["netDebt required"]);
  });
});
