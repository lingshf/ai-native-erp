// FAMA-85 (D1327) AC 2: MA-39's field rules — cases n1–n7 and the rest of the textbook's field
// errors, each field's bounds (amounts 0.01–999,999.99, c, g and T 0–99.99%, rd and ke
// 0.01–99.99%, n and k 1–10, R 1–10,000), two places at most for amounts and rates, whole numbers
// without a decimal point for n, R and k (`8.5` and `8.0` invalid), `10%`, `-0` and `1e3`,
// trimming before the 20-character limit, the order required → invalid → out_of_range, the
// normalised texts (a′: c `10.00` and `010`, n `010` read as the sample), the stated ranges, and
// the strict twelve-key wire schema, which accepts exactly what the page does — the broken
// whole-set rules included, as they are answered 200 with `invalid`.
import {
  CONVERTIBLE_BOND_MAX_TEXT,
  calculateConvertibleBondFinancing,
  convertibleBondFieldIssue,
  convertibleBondFieldRange,
  convertibleBondFieldText,
  convertibleBondFieldWhole,
  convertibleBondFields,
} from "@erp/core/contracts/convertible-bond";
import { convertibleBondInputSchema } from "@erp/core/contracts/convertible-bond-schema";
import {
  ma39ConvertibleBond as ma39,
  ma39FieldErrors,
  ma39RuleBreaks,
  withMa39,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, fieldCodesOf, shownOf } from "../support/convertible-bond.ts";

const at = (field: string, text: string) => fieldCodesOf(withMa39({ [field]: text }));
const accepts = (input: unknown) => convertibleBondInputSchema.safeParse(input).success;

const amount = ["0.01", "999999.99", "0", "1000000"] as const;
/** Each field's lowest and highest legal text and the texts just outside, in Tab order. */
const bounds = [
  ["faceValue", ...amount],
  ["issuePrice", ...amount],
  ["couponRate", "0", "99.99", "-0.01", "100"],
  ["term", "1", "10", "0", "11"],
  ["conversionRatio", "1", "10000", "0", "10001"],
  ["sharePrice", ...amount],
  ["growthRate", "0", "99.99", "-0.01", "100"],
  ["callYear", "1", "10", "0", "11"],
  ["callPrice", ...amount],
  ["straightRate", "0.01", "99.99", "0", "100"],
  ["taxRate", "0", "99.99", "-0.01", "100"],
  ["equityCost", "0.01", "99.99", "0", "100"],
] as const;

describe("MA-39 field rules (cases n1–n7)", () => {
  it.each(ma39FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it.each(convertibleBondFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculateConvertibleBondFinancing(withMa39({ [field]: "" }))).toEqual({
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

  it("the twelve fields in Tab order, the stated ranges", () => {
    expect(convertibleBondFields).toEqual(bounds.map(([field]) => field));
    expect(convertibleBondFields.map(convertibleBondFieldRange)).toEqual([
      ["0.01", "999999.99"],
      ["0.01", "999999.99"],
      ["0.00", "99.99"],
      ["1", "10"],
      ["1", "10000"],
      ["0.01", "999999.99"],
      ["0.00", "99.99"],
      ["1", "10"],
      ["0.01", "999999.99"],
      ["0.01", "99.99"],
      ["0.00", "99.99"],
      ["0.01", "99.99"],
    ]);
  });

  it("exactly n, R and k are whole numbers", () => {
    expect(convertibleBondFields.filter(convertibleBondFieldWhole)).toEqual([
      "term",
      "conversionRatio",
      "callYear",
    ]);
  });

  it("every field at once comes back in Tab order", () => {
    const texts = ["x", "", "10%", "8.0", "0", "-0", "1e3", " ", "1000000", "0", "100", "15.001"];
    const all = Object.fromEntries(convertibleBondFields.map((field, i) => [field, texts[i]]));
    expect(codesOf(all)).toEqual([
      ...["faceValue invalid", "issuePrice required", "couponRate invalid", "term invalid"],
      ...["conversionRatio out_of_range", "sharePrice invalid", "growthRate invalid"],
      ...["callYear required", "callPrice out_of_range", "straightRate out_of_range"],
      ...["taxRate out_of_range", "equityCost invalid"],
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(convertibleBondFieldIssue("couponRate", "   ")).toBe("required");
    expect(convertibleBondFieldIssue("couponRate", undefined)).toBe("required");
    expect(convertibleBondFieldIssue("couponRate", "100.001")).toBe("invalid");
    expect(convertibleBondFieldIssue("couponRate", "101")).toBe("out_of_range");
    expect(convertibleBondFieldIssue("term", "11.5")).toBe("invalid");
  });
});

describe("MA-39 field rules: text forms, length and normalising", () => {
  it.each(["10%", "10.001", "-0", "-1", "abc", "1e1", "1,0", "+2", "2.", ".5", "2 0", "-"])(
    "%s is invalid for the coupon rate",
    (text) => {
      expect(at("couponRate", text)).toEqual(["couponRate invalid"]);
    },
  );

  it.each(["8.5", "8.0", "8.", "-0", "+8", "8e0", "8年"])(
    "%s is invalid for the call year: whole years only",
    (text) => {
      expect(at("callYear", text)).toEqual(["callYear invalid"]);
    },
  );

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000001000.00";
    expect(twenty).toHaveLength(CONVERTIBLE_BOND_MAX_TEXT);
    expect(at("faceValue", `  ${twenty}\t`)).toEqual([]);
    expect(at("faceValue", `0${twenty}`)).toEqual(["faceValue invalid"]);
    expect(at("conversionRatio", `${"0".repeat(18)}40`)).toEqual([]);
    expect(at("conversionRatio", `${"0".repeat(19)}40`)).toEqual(["conversionRatio invalid"]);
  });

  it("a′: c `10.00`, `010` and ` 10 ` and n `010` read as the sample", () => {
    for (const couponRate of ["10.00", "010", " 10 ", "10.0"])
      expect(shownOf(withMa39({ couponRate }))).toEqual(ma39.expected);
    expect(shownOf(withMa39({ term: "010" }))).toEqual(ma39.expected);
    expect(convertibleBondFieldText("couponRate", "010")).toBe("10.00");
    expect(convertibleBondFieldText("term", " 010 ")).toBe("10");
    expect(convertibleBondFieldText("callPrice", "1050")).toBe("1050.00");
  });

  it("a field issue comes first, the whole-set rules are not judged", () => {
    expect(codesOf(withMa39({ term: "5", couponRate: "" }))).toEqual(["couponRate required"]);
    expect(codesOf(withMa39({ equityCost: "9", taxRate: "100" }))).toEqual([
      "taxRate out_of_range",
    ]);
  });
});

describe("MA-39 page and schema accept each other (D1327 ②⑥)", () => {
  const texts = ["", " ", "0", "-0", "1", "1.0", "10%", "99.99", "100", "10001", "1".repeat(21)];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of convertibleBondFields) {
      for (const text of texts) {
        const page = convertibleBondFieldIssue(field, text);
        const parsed = convertibleBondInputSchema.safeParse(withMa39({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("r1–r5 are not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of ma39RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { equityCost: _, ...missing } = ma39.inputs;
    expect(accepts(ma39.inputs)).toBe(true);
    expect(accepts({ ...ma39.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...ma39.inputs, result: ma39.expected })).toBe(false);
    expect(accepts({ ...ma39.inputs, term: 10 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = convertibleBondInputSchema.safeParse(
      withMa39({ faceValue: "", callYear: "8.5", growthRate: "6%" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["faceValue required", "growthRate invalid", "callYear invalid"],
    );
  });
});
