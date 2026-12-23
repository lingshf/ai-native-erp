// FAMA-87 (D1332) AC 2: MA-40's field rules — the textbook's field errors, each field's bounds
// (I and F 0.01–9,999,999.99, p and v 0.01–9,999.99, Q 1–99,999, n 1–10, T 0–99.99%, r
// 0.01–99.99%), two places at most for amounts and rates, whole numbers without a decimal point
// for n and Q (`5.0` invalid), `25%`, `-0` and `1e3`, trimming before the 20-character limit, the
// order required → invalid → out_of_range, the normalised texts (p `100.00` and `0100`, n `05`
// read as the sample), the stated ranges, and the strict eight-key wire schema, which accepts
// exactly what the page does — the broken whole-set rules included, as they are answered 200
// with `invalid`.
import {
  calculateProjectSensitivity,
  PROJECT_SENSITIVITY_MAX_TEXT,
  projectSensitivityFieldIssue,
  projectSensitivityFieldRange,
  projectSensitivityFieldText,
  projectSensitivityFieldWhole,
  projectSensitivityFields,
} from "@erp/core/contracts/project-sensitivity";
import { projectSensitivityInputSchema } from "@erp/core/contracts/project-sensitivity-schema";
import {
  ma40FieldErrors,
  ma40ProjectSensitivity as ma40,
  ma40RuleBreaks,
  withMa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, shownOf } from "../support/project-sensitivity.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa40({ [field]: text }));
const accepts = (input: unknown) => projectSensitivityInputSchema.safeParse(input).success;

const largeAmount = ["0.01", "9999999.99", "0", "10000000"] as const;
const unitAmount = ["0.01", "9999.99", "0", "10000"] as const;
/** Each field's lowest and highest legal text and the texts just outside, in Tab order. */
const bounds = [
  ["investment", ...largeAmount],
  ["life", "1", "10", "0", "11"],
  ["volume", "1", "99999", "0", "100000"],
  ["price", ...unitAmount],
  ["unitVariableCost", ...unitAmount],
  ["fixedCost", ...largeAmount],
  ["taxRate", "0", "99.99", "-0.01", "100"],
  ["discountRate", "0.01", "99.99", "0", "100"],
] as const;

describe("MA-40 field rules", () => {
  it.each(ma40FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(projectSensitivityFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateProjectSensitivity(withMa40({ [field]: "" }))).toEqual({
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

  it("the eight fields in Tab order, the stated ranges", () => {
    expect(projectSensitivityFields).toEqual(bounds.map(([field]) => field));
    expect(projectSensitivityFields.map(projectSensitivityFieldRange)).toEqual([
      ["0.01", "9999999.99"],
      ["1", "10"],
      ["1", "99999"],
      ["0.01", "9999.99"],
      ["0.01", "9999.99"],
      ["0.01", "9999999.99"],
      ["0.00", "99.99"],
      ["0.01", "99.99"],
    ]);
  });

  it("exactly n and Q are whole numbers", () => {
    expect(projectSensitivityFields.filter(projectSensitivityFieldWhole)).toEqual([
      "life",
      "volume",
    ]);
  });

  it("every field at once comes back in Tab order", () => {
    const texts = ["x", "", "5.0", "10%", "0", "-0", "100", "1e3"];
    const all = Object.fromEntries(projectSensitivityFields.map((field, i) => [field, texts[i]]));
    expect(codesOf(all)).toEqual([
      ...["investment invalid", "life required", "volume invalid", "price invalid"],
      ...["unitVariableCost out_of_range", "fixedCost invalid", "taxRate out_of_range"],
      "discountRate invalid",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(projectSensitivityFieldIssue("taxRate", "   ")).toBe("required");
    expect(projectSensitivityFieldIssue("taxRate", undefined)).toBe("required");
    expect(projectSensitivityFieldIssue("taxRate", "100.001")).toBe("invalid");
    expect(projectSensitivityFieldIssue("taxRate", "101")).toBe("out_of_range");
    expect(projectSensitivityFieldIssue("life", "11.5")).toBe("invalid");
  });
});

describe("MA-40 field rules: text forms, length and normalising", () => {
  it.each(["25%", "100.001", "-0", "-1", "abc", "1e2", "1,0", "+2", "2.", ".5", "2 0", "-"])(
    "%s is invalid for the price",
    (text) => {
      expect(at("price", text)).toEqual(["price invalid"]);
    },
  );

  it.each(["5.5", "5.0", "5.", "-0", "+5", "5e0", "5年"])(
    "%s is invalid for the life: whole years only",
    (text) => {
      expect(at("life", text)).toEqual(["life invalid"]);
    },
  );

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000600000.00";
    expect(twenty).toHaveLength(PROJECT_SENSITIVITY_MAX_TEXT);
    expect(at("investment", `  ${twenty}\t`)).toEqual([]);
    expect(at("investment", `0${twenty}`)).toEqual(["investment invalid"]);
    expect(at("volume", `${"0".repeat(15)}10000`)).toEqual([]);
    expect(at("volume", `${"0".repeat(16)}10000`)).toEqual(["volume invalid"]);
  });

  it("p `100.00`, `0100` and ` 100 ` and n `05` read as the sample", () => {
    for (const price of ["100.00", "0100", " 100 ", "100.0"])
      expect(shownOf(withMa40({ price }))).toEqual(ma40.expected);
    expect(shownOf(withMa40({ life: "05" }))).toEqual(ma40.expected);
    expect(projectSensitivityFieldText("price", "0100")).toBe("100.00");
    expect(projectSensitivityFieldText("life", " 05 ")).toBe("5");
    expect(projectSensitivityFieldText("investment", "600000")).toBe("600000.00");
  });

  it("a field issue comes first, the whole-set rules are not judged", () => {
    expect(codesOf(withMa40({ price: "60", unitVariableCost: "" }))).toEqual([
      "unitVariableCost required",
    ]);
    expect(codesOf(withMa40({ price: "60", discountRate: "100" }))).toEqual([
      "discountRate out_of_range",
    ]);
  });
});

describe("MA-40 page and schema accept each other (D1332 ②)", () => {
  const texts = ["", " ", "0", "-0", "1", "1.0", "10%", "99.99", "100", "100000", "1".repeat(21)];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of projectSensitivityFields) {
      for (const text of texts) {
        const page = projectSensitivityFieldIssue(field, text);
        const parsed = projectSensitivityInputSchema.safeParse(withMa40({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("h′, k′, z, z′, y and x are not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of ma40RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { discountRate: _, ...missing } = ma40.inputs;
    expect(accepts(ma40.inputs)).toBe(true);
    expect(accepts({ ...ma40.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma40.inputs, result: ma40.expected })).toBe(false);
    expect(accepts({ ...ma40.inputs, life: 5 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = projectSensitivityInputSchema.safeParse(
      withMa40({ investment: "", life: "5.5", taxRate: "25%" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["investment required", "life invalid", "taxRate invalid"],
    );
  });
});
