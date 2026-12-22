// FAMA-81 (D1319) AC 2: MA-37's field rules — cases n1–n4, each field's bounds (d 0.01–99.99%,
// D 0–365 days, N 1–365 days, r 0.01–100.00%, k 0–99.99%), two places at most for the rates, whole
// days without a decimal point (`30.5` and `30.0` invalid), `12%`, `-0`, trimming before the
// 20-character limit, the order required → invalid → out_of_range, the normalised texts (a′: r
// `12.0` and `012` read as 12, `12.001` is invalid; N `030` reads as 30), the stated ranges, and
// the strict five-key wire schema, which accepts exactly what the page does — a broken whole-set
// rule included, as it is answered 200 with `invalid`.
import {
  calculateShortTermFinancing,
  SHORT_TERM_FINANCING_MAX_TEXT,
  shortTermFinancingFieldIssue,
  shortTermFinancingFieldRange,
  shortTermFinancingFieldText,
  shortTermFinancingFields,
} from "@erp/core/contracts/short-term-financing";
import { shortTermFinancingInputSchema } from "@erp/core/contracts/short-term-financing-schema";
import {
  ma37FieldErrors,
  ma37RuleBreaks,
  ma37ShortTermFinancing as ma37,
  withMa37,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, figuresOf } from "../support/short-term-financing.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa37({ [field]: text }));
const accepts = (input: unknown) => shortTermFinancingInputSchema.safeParse(input).success;

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["discountRate", "0.01", "99.99", "0", "100"],
  ["discountDays", "0", "365", "-1", "366"],
  ["creditDays", "1", "365", "0", "366"],
  ["loanRate", "0.01", "100", "0", "100.01"],
  ["compensatingBalance", "0", "99.99", "-0.01", "100"],
] as const;

describe("MA-37 field rules (cases n1–n4)", () => {
  it.each(ma37FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(shortTermFinancingFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateShortTermFinancing(withMa37({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s and %s are not", (field, ...texts) => {
    const [low, high, under, over] = texts;
    expect([at(field, low), at(field, high)]).toEqual([[], []]);
    const signed = under.startsWith("-") ? "invalid" : "out_of_range";
    expect([at(field, under), at(field, over)]).toEqual([
      [`${field} ${signed}`],
      [`${field} out_of_range`],
    ]);
  });

  it("the stated ranges", () => {
    expect(shortTermFinancingFields.map(shortTermFinancingFieldRange)).toEqual([
      ["0.01", "99.99"],
      ["0", "365"],
      ["1", "365"],
      ["0.01", "100.00"],
      ["0.00", "99.99"],
    ]);
  });

  it("every field at once comes back in Tab order: d, D, N, r, k", () => {
    const all = {
      discountRate: "x",
      discountDays: "",
      creditDays: "30.0",
      loanRate: "12%",
      compensatingBalance: "100",
    };
    expect(codesOf(all)).toEqual([
      "discountRate invalid",
      "discountDays required",
      "creditDays invalid",
      "loanRate invalid",
      "compensatingBalance out_of_range",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(shortTermFinancingFieldIssue("loanRate", "   ")).toBe("required");
    expect(shortTermFinancingFieldIssue("loanRate", undefined)).toBe("required");
    expect(shortTermFinancingFieldIssue("loanRate", "100.001")).toBe("invalid");
    expect(shortTermFinancingFieldIssue("loanRate", "101")).toBe("out_of_range");
    expect(shortTermFinancingFieldIssue("creditDays", "400.5")).toBe("invalid");
  });
});

describe("MA-37 field rules: text forms, length and normalising", () => {
  it.each(["12%", "12.001", "-0", "-1", "abc", "1e1", "1,0", "+2", "2.", ".5", "2 0", "-"])(
    "%s is invalid for the loan rate",
    (text) => {
      expect(at("loanRate", text)).toEqual(["loanRate invalid"]);
    },
  );

  it.each(["30.5", "30.0", "30.", "-0", "+30", "3e1", "30天"])(
    "%s is invalid for the credit period: whole days only",
    (text) => {
      expect(at("creditDays", text)).toEqual(["creditDays invalid"]);
    },
  );

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000020.00";
    expect(twenty).toHaveLength(SHORT_TERM_FINANCING_MAX_TEXT);
    expect(at("compensatingBalance", `  ${twenty}\t`)).toEqual([]);
    expect(at("compensatingBalance", `0${twenty}`)).toEqual(["compensatingBalance invalid"]);
    expect(at("creditDays", `${"0".repeat(18)}30`)).toEqual([]);
    expect(at("creditDays", `${"0".repeat(19)}30`)).toEqual(["creditDays invalid"]);
  });

  it("a′: r `12.0`, `012` and ` 12 ` and N `030` read as the sample; `12.001` is invalid", () => {
    for (const loanRate of ["12.0", "012", " 12 ", "12"])
      expect(figuresOf(withMa37({ loanRate }))).toEqual(ma37.expected);
    expect(figuresOf(withMa37({ creditDays: "030" }))).toEqual(ma37.expected);
    expect(at("loanRate", "12.001")).toEqual(["loanRate invalid"]);
    expect(shortTermFinancingFieldText("loanRate", "012")).toBe("12.00");
    expect(shortTermFinancingFieldText("creditDays", " 030 ")).toBe("30");
  });

  it("a field issue comes first, the whole-set rule is not judged", () => {
    expect(codesOf(withMa37({ creditDays: "10", loanRate: "" }))).toEqual(["loanRate required"]);
    expect(codesOf(withMa37({ creditDays: "10", discountRate: "0" }))).toEqual([
      "discountRate out_of_range",
    ]);
  });
});

describe("MA-37 page and schema accept each other (D1319 ②③)", () => {
  const texts = ["", " ", "0", "-0", "1", "1.0", "12%", "99.99", "100", "366", "1".repeat(21)];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of shortTermFinancingFields) {
      for (const text of texts) {
        const page = shortTermFinancingFieldIssue(field, text);
        const parsed = shortTermFinancingInputSchema.safeParse(withMa37({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("e is not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of ma37RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { compensatingBalance: _, ...missing } = ma37.inputs;
    expect(accepts(ma37.inputs)).toBe(true);
    expect(accepts({ ...ma37.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma37.inputs, result: ma37.expected })).toBe(false);
    expect(accepts({ ...ma37.inputs, creditDays: 30 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = shortTermFinancingInputSchema.safeParse(
      withMa37({ discountRate: "", creditDays: "30.5", compensatingBalance: "20%" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["discountRate required", "creditDays invalid", "compensatingBalance invalid"],
    );
  });
});
