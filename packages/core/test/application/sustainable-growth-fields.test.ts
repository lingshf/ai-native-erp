// FAMA-80 (D1316) AC 2: MA-36's field rules — cases n1–n4, each field's bounds (PM 0.01–100.00%,
// AT 0.01–100.00, EM 1.00–100.00, b and gp 0–100.00%), two places at most, `40%`, `-0`, trimming
// before the 20-character limit, the order required → invalid → out_of_range, the normalised
// texts (a′: gp `12.0` and `012` read as 12, `12.001` is invalid), the stated ranges, and the
// strict five-key wire schema, which accepts exactly what the page does — a broken whole-set rule
// included, as it is answered 200 with `invalid`.
import {
  calculateSustainableGrowth,
  SUSTAINABLE_GROWTH_MAX_TEXT,
  sustainableGrowthFieldIssue,
  sustainableGrowthFieldRange,
  sustainableGrowthFieldText,
  sustainableGrowthFields,
} from "@erp/core/contracts/sustainable-growth";
import { sustainableGrowthInputSchema } from "@erp/core/contracts/sustainable-growth-schema";
import {
  ma36FieldErrors,
  ma36RuleBreaks,
  ma36SustainableGrowth as ma36,
  withMa36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, figuresOf } from "../support/sustainable-growth.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa36({ [field]: text }));
const accepts = (input: unknown) => sustainableGrowthInputSchema.safeParse(input).success;

/** Each field's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["profitMargin", "0.01", "100", "0", "100.01"],
  ["assetTurnover", "0.01", "100.00", "0", "100.01"],
  ["equityMultiplier", "1.00", "100", "0.99", "100.01"],
  ["retentionRatio", "0", "100", "-0.01", "100.01"],
  ["plannedGrowth", "0.00", "100", "-0.01", "100.01"],
] as const;

describe("MA-36 field rules (cases n1–n4)", () => {
  it.each(ma36FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(sustainableGrowthFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateSustainableGrowth(withMa36({ [field]: "" }))).toEqual({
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
    expect(sustainableGrowthFields.map(sustainableGrowthFieldRange)).toEqual([
      ["0.01", "100.00"],
      ["0.01", "100.00"],
      ["1.00", "100.00"],
      ["0.00", "100.00"],
      ["0.00", "100.00"],
    ]);
  });

  it("every field at once comes back in Tab order: PM, AT, EM, b, gp", () => {
    const all = {
      profitMargin: "x",
      assetTurnover: "",
      equityMultiplier: "0.99",
      retentionRatio: "40%",
      plannedGrowth: "-0",
    };
    expect(codesOf(all)).toEqual([
      "profitMargin invalid",
      "assetTurnover required",
      "equityMultiplier out_of_range",
      "retentionRatio invalid",
      "plannedGrowth invalid",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(sustainableGrowthFieldIssue("retentionRatio", "   ")).toBe("required");
    expect(sustainableGrowthFieldIssue("retentionRatio", undefined)).toBe("required");
    expect(sustainableGrowthFieldIssue("retentionRatio", "100.001")).toBe("invalid");
    expect(sustainableGrowthFieldIssue("retentionRatio", "101")).toBe("out_of_range");
  });
});

describe("MA-36 field rules: text forms, length and normalising", () => {
  it.each(["40%", "40.001", "-0", "-1", "abc", "1e1", "1,0", "+2", "2.", ".5", "2 0", "-"])(
    "%s is invalid for the retention ratio",
    (text) => {
      expect(at("retentionRatio", text)).toEqual(["retentionRatio invalid"]);
    },
  );

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000040.00";
    expect(twenty).toHaveLength(SUSTAINABLE_GROWTH_MAX_TEXT);
    expect(at("retentionRatio", `  ${twenty}\t`)).toEqual([]);
    expect(at("retentionRatio", `0${twenty}`)).toEqual(["retentionRatio invalid"]);
  });

  it("a′: gp `12.0`, `012` and ` 12 ` read as the sample; `12.001` is invalid", () => {
    for (const plannedGrowth of ["12.0", "012", " 12 ", "12"])
      expect(figuresOf(withMa36({ plannedGrowth }))).toEqual(ma36.expected);
    expect(at("plannedGrowth", "12.001")).toEqual(["plannedGrowth invalid"]);
    expect(sustainableGrowthFieldText("plannedGrowth", "012")).toBe("12.00");
    expect(sustainableGrowthFieldText("equityMultiplier", " 2 ")).toBe("2.00");
  });

  it("a field issue comes first, the whole-set rule is not judged", () => {
    const broken = { profitMargin: "50", retentionRatio: "100" };
    expect(codesOf(withMa36({ ...broken, plannedGrowth: "" }))).toEqual(["plannedGrowth required"]);
    expect(codesOf(withMa36({ ...broken, assetTurnover: "0" }))).toEqual([
      "assetTurnover out_of_range",
    ]);
  });
});

describe("MA-36 page and schema accept each other (D1316 ②③)", () => {
  const texts = ["", " ", "0", "-0", "1", "1.0", "40%", "0.99", "100", "100.01", "1".repeat(21)];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of sustainableGrowthFields) {
      for (const text of texts) {
        const page = sustainableGrowthFieldIssue(field, text);
        const parsed = sustainableGrowthInputSchema.safeParse(withMa36({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("f is not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of ma36RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { plannedGrowth: _, ...missing } = ma36.inputs;
    expect(accepts(ma36.inputs)).toBe(true);
    expect(accepts({ ...ma36.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma36.inputs, result: ma36.expected })).toBe(false);
    expect(accepts({ ...ma36.inputs, profitMargin: 10 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = sustainableGrowthInputSchema.safeParse(
      withMa36({ profitMargin: "", equityMultiplier: "0.99", retentionRatio: "40%" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["profitMargin required", "equityMultiplier out_of_range", "retentionRatio invalid"],
    );
  });
});
