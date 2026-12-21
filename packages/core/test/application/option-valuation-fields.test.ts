// FAMA-78 (D1312) AC 2: MA-35's field rules — cases n1–n3 and x′, each field's bounds (the prices
// 0.01 to 9,999,999.99, the up move 0.01 to 1,000.00, the down move 0.01 to 99.99, the rate 0 to
// 100.00), two places at most, `62%`, `-0`, trimming before the 20-character limit, the order
// required → invalid → out_of_range, the normalised texts (a′: `3.0` and `03` read as 3, `3.001`
// is invalid), the stated ranges, and the strict five-key wire schema, which accepts exactly
// what the page does — a broken whole-set rule included, as it is answered 200 with `invalid`.
import {
  calculateOptionValuation,
  OPTION_VALUATION_MAX_TEXT,
  optionValuationFieldIssue,
  optionValuationFieldRange,
  optionValuationFieldText,
  optionValuationFields,
} from "@erp/core/contracts/option-valuation";
import { optionValuationInputSchema } from "@erp/core/contracts/option-valuation-schema";
import {
  ma35FieldErrors,
  ma35OptionValuation as ma35,
  ma35RuleBreaks,
  withMa35,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, figuresOf } from "../support/option-valuation.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa35({ [field]: text }));
const accepts = (input: unknown) => optionValuationInputSchema.safeParse(input).success;

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["stockPrice", "0.01", "9999999.99", "0", "10000000"],
  ["upMove", "0.01", "1000", "0", "1000.01"],
  ["downMove", "0.01", "99.99", "0", "100"],
  ["strikePrice", "0.01", "9999999.99", "0", "10000000.00"],
  ["riskFreeRate", "0", "100.00", "-0.01", "100.01"],
] as const;

describe("MA-35 field rules (cases n1–n3 and x′)", () => {
  it.each(ma35FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(optionValuationFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateOptionValuation(withMa35({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are not", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    const signed = field === "riskFreeRate" ? "invalid" : "out_of_range";
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} ${signed}`],
      [`${field} out_of_range`],
    ]);
  });

  it("the stated ranges", () => {
    expect(optionValuationFields.map(optionValuationFieldRange)).toEqual([
      ["0.01", "9999999.99"],
      ["0.01", "1000.00"],
      ["0.01", "99.99"],
      ["0.01", "9999999.99"],
      ["0.00", "100.00"],
    ]);
  });

  it("every field at once comes back in Tab order: S0, u, d, K, r", () => {
    const all = {
      stockPrice: "x",
      upMove: "",
      downMove: "100",
      strikePrice: "62%",
      riskFreeRate: "-0",
    };
    expect(codesOf(all)).toEqual([
      "stockPrice invalid",
      "upMove required",
      "downMove out_of_range",
      "strikePrice invalid",
      "riskFreeRate invalid",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(optionValuationFieldIssue("strikePrice", "   ")).toBe("required");
    expect(optionValuationFieldIssue("strikePrice", undefined)).toBe("required");
    expect(optionValuationFieldIssue("strikePrice", "10000000.001")).toBe("invalid");
    expect(optionValuationFieldIssue("strikePrice", "10000000")).toBe("out_of_range");
  });
});

describe("MA-35 field rules: text forms, length and normalising", () => {
  it.each(["62%", "60.001", "-0", "-1", "abc", "1e3", "1,000.00", "+2", "2.", ".5", "2 000", "-"])(
    "%s is invalid for the strike",
    (text) => {
      expect(at("strikePrice", text)).toEqual(["strikePrice invalid"]);
    },
  );

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000060.00";
    expect(twenty).toHaveLength(OPTION_VALUATION_MAX_TEXT);
    expect(at("stockPrice", `  ${twenty}\t`)).toEqual([]);
    expect(at("stockPrice", `0${twenty}`)).toEqual(["stockPrice invalid"]);
  });

  it("a′: r `3.0`, `03` and ` 3 ` read as the sample; `3.001` is invalid", () => {
    for (const riskFreeRate of ["3.0", "03", " 3 ", "3"])
      expect(figuresOf(withMa35({ riskFreeRate }))).toEqual(ma35.expected);
    expect(at("riskFreeRate", "3.001")).toEqual(["riskFreeRate invalid"]);
    expect(optionValuationFieldText("riskFreeRate", "03")).toBe("3.00");
    expect(optionValuationFieldText("stockPrice", " 60 ")).toBe("60.00");
  });

  it("x′: a field issue comes first, the whole-set rule is not judged", () => {
    expect(codesOf(withMa35({ riskFreeRate: "25", strikePrice: "" }))).toEqual([
      "strikePrice required",
    ]);
    expect(codesOf(withMa35({ riskFreeRate: "100", upMove: "0" }))).toEqual([
      "upMove out_of_range",
    ]);
  });
});

describe("MA-35 page and schema accept each other (D1312 ③)", () => {
  const texts = ["", " ", "0", "-0", "3", "3.0", "62%", "99.99", "100", "100.01", "1".repeat(21)];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of optionValuationFields) {
      for (const text of texts) {
        const page = optionValuationFieldIssue(field, text);
        const parsed = optionValuationInputSchema.safeParse(withMa35({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("x is not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of ma35RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { riskFreeRate: _, ...missing } = ma35.inputs;
    expect(accepts(ma35.inputs)).toBe(true);
    expect(accepts({ ...ma35.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma35.inputs, result: ma35.expected })).toBe(false);
    expect(accepts({ ...ma35.inputs, stockPrice: 60 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = optionValuationInputSchema.safeParse(
      withMa35({ stockPrice: "", downMove: "100", strikePrice: "62%" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["stockPrice required", "downMove out_of_range", "strikePrice invalid"],
    );
  });
});
