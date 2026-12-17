// FAMA-69 (D1271) AC 2: FA-36's field rules — cases n1–n3, the practicability's two values and
// its empty choice, each number field's bounds (signed differences within ±999,999,999.99, rates
// from 0 to 100.00), `-0`, two places at most, the amount format, trimming, the 20-character limit,
// the order required → invalid → out_of_range and the earlier periods still checked when the
// change is applied prospectively.
import { calculateAccountingPolicyChange } from "@erp/core/application";
import {
  fa36Contrasts as contrasts,
  fa36AccountingPolicyChange as fa36,
  fa36FieldErrors,
  withFa36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/accounting-policy-change.ts";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const twentyChars = "00000000000700000.00";
const signedTwentyChars = "-0000000000900000.00";
const at = (field: string, text: string) => codesOf(withFa36({ [field]: text }));

/** Each number field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["earlierDifference", `-${MAX}`, MAX, `-${OVER}`, OVER],
  ["priorDifference", `-${MAX}`, MAX, "-1000000000", "1000000000"],
  ["currentDifference", `-${MAX}`, "999999999.9", `-${OVER}`, OVER],
  ["taxRate", "0", "100.00", "-0.01", "100.01"],
  ["reserveRate", "0.00", "100", "-0.01", "100.01"],
] as const;

describe("FA-36 field rules (cases n1–n3)", () => {
  it.each(fa36FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: practicable, A0, A1, A2, r, k", () => {
    const all = {
      practicable: "",
      earlierDifference: "x",
      priorDifference: "",
      currentDifference: "-1000000000",
      taxRate: "101",
      reserveRate: "1.001",
    };
    expect(codesOf(all)).toEqual([
      "practicable required",
      "earlierDifference invalid",
      "priorDifference required",
      "currentDifference out_of_range",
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

  it("the practicability is exactly yes or no: other text, case or blanks are invalid", () => {
    expect([at("practicable", "yes"), at("practicable", "no")]).toEqual([[], []]);
    for (const text of ["maybe", "Yes", " no", "能", "   "])
      expect(at("practicable", text)).toEqual(["practicable invalid"]);
  });

  it("applied prospectively, the earlier differences are still required and checked", () => {
    const prospective = { practicable: "no", earlierDifference: "", priorDifference: "1.001" };
    expect(codesOf(withFa36(prospective))).toEqual([
      "earlierDifference required",
      "priorDifference invalid",
    ]);
  });

  it("-0 is zero and legal on every number field", () => {
    const zeros = { earlierDifference: "-0", priorDifference: "-0.00", currentDifference: "-0" };
    expect(figuresOf(withFa36({ ...zeros, taxRate: "-0", reserveRate: "-0.0" }))).toEqual(
      contrasts.noDifference.expected,
    );
  });

  it("empty or blank text is required", () => {
    expect(at("currentDifference", "")).toEqual(["currentDifference required"]);
    expect(at("taxRate", "   ")).toEqual(["taxRate required"]);
  });

  it.each(["1.001", "abc", "1e3", "1,000.00", "+1", "1.", ".5", "1 000", "25%", "--1", "- 1"])(
    "%s is invalid",
    (text) => {
      expect(at("earlierDifference", text)).toEqual(["earlierDifference invalid"]);
    },
  );

  it("one or two places, leading zeros and whole numbers are legal and change nothing", () => {
    const change = { earlierDifference: "700000.0", priorDifference: "0500000", taxRate: "25" };
    expect(figuresOf(withFa36(change))).toEqual(fa36.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withFa36({ currentDifference: "  200000\t", reserveRate: " 10 " }))).toEqual(
      fa36.expected,
    );
  });

  it("20 characters after trimming are legal, signed too; 21 are invalid within range", () => {
    expect([twentyChars, signedTwentyChars].map((text) => text.length)).toEqual([20, 20]);
    expect(at("earlierDifference", `  ${twentyChars}  `)).toEqual([]);
    expect(at("earlierDifference", signedTwentyChars)).toEqual([]);
    expect(at("earlierDifference", `0${twentyChars}`)).toEqual(["earlierDifference invalid"]);
    expect(at("priorDifference", `-0${signedTwentyChars.slice(1)}`)).toEqual([
      "priorDifference invalid",
    ]);
  });

  it("an invalid text is not also out of range: 21 characters of a negative is invalid", () => {
    expect(at("taxRate", "-00000000000000001.00")).toEqual(["taxRate invalid"]);
    expect(at("currentDifference", "-1000000000.001")).toEqual(["currentDifference invalid"]);
  });

  it("a field issue gives no figures", () => {
    expect(calculateAccountingPolicyChange(withFa36({ priorDifference: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "priorDifference", code: "required" }],
    });
  });
});
