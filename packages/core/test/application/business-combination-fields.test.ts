// FAMA-79 (D1315) AC 2: FA-39's field rules — cases n1–n4 and the other field errors, each field's
// bounds (the price 0.01 to 999,999,999.99, the share 50.01 to 100.00, the book and fair net assets
// and the share premium 0 to 999,999,999.99), the type `nonCommon` or `common` only, two places
// at most, `10%`, `-0`, trimming before the 20-character limit and the order required → invalid →
// out_of_range; with no whole-set rule every valid input calculates; and the page's own rules
// accept exactly what the wire schema does.
import {
  calculateBusinessCombination,
  businessCombinationInputSchema,
} from "@erp/core/application";
import {
  BUSINESS_COMBINATION_MAX_TEXT,
  businessCombinationFieldIssue,
  businessCombinationFieldRange,
  businessCombinationFields,
} from "@erp/core/contracts/business-combination";
import { fa39FieldErrors, fa39BusinessCombination as fa39, withFa39 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { codesOf, figuresOf } from "../support/business-combination.ts";

const at = (field: string, text: string) => codesOf(withFa39({ [field]: text }));

/** The price's and the share's lowest and highest legal text and the texts just outside. */
const bounds = [
  ["consideration", "0.01", "999999999.99", "0", "1000000000"],
  ["sharePercent", "50.01", "100", "50", "100.01"],
] as const;
/** The amounts that may be zero: B, V and K. */
const zeroable = ["bookNetAssets", "fairNetAssets", "sharePremium"] as const;

describe("FA-39 field rules (cases n1–n4)", () => {
  it.each(fa39FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("every field at once comes back in Tab order: type, C, p, B, V, K", () => {
    const all = {
      controlType: "absorb",
      consideration: "",
      sharePercent: "50.00",
      bookNetAssets: "x",
      fairNetAssets: " ",
      sharePremium: "-1",
    };
    expect(codesOf(all)).toEqual([
      "controlType invalid",
      "consideration required",
      "sharePercent out_of_range",
      "bookNetAssets invalid",
      "fairNetAssets required",
      "sharePremium invalid",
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

  it.each(zeroable)(
    "%s: 0 and 999999999.99 are legal, 1000000000 out of range, -0.01 invalid",
    (field) => {
      expect([at(field, "0"), at(field, "999999999.99")]).toEqual([[], []]);
      expect(at(field, "1000000000")).toEqual([`${field} out_of_range`]);
      expect(at(field, "-0.01")).toEqual([`${field} invalid`]);
    },
  );

  it("the page states each range from the same bounds", () => {
    expect(businessCombinationFieldRange("consideration")).toEqual(["0.01", "999999999.99"]);
    expect(businessCombinationFieldRange("sharePercent")).toEqual(["50.01", "100.00"]);
    expect(businessCombinationFieldRange("sharePremium")).toEqual(["0.00", "999999999.99"]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(businessCombinationFieldIssue("consideration", "   ")).toBe("required");
    expect(businessCombinationFieldIssue("consideration", undefined)).toBe("required");
    expect(businessCombinationFieldIssue("consideration", "-1000000000.001")).toBe("invalid");
    expect(businessCombinationFieldIssue("consideration", "0.00")).toBe("out_of_range");
    expect(businessCombinationFieldIssue("controlType", undefined)).toBe("required");
  });
});

describe("FA-39 field rules: the type, text forms and length", () => {
  it.each(["merger", "Common", " common", "nonCommon ", "absorption"])(
    "type %j is invalid: nonCommon or common only",
    (text) => {
      expect(at("controlType", text)).toEqual(["controlType invalid"]);
    },
  );

  it.each(["9000000.001", "abc", "1e3", "1,000.00", "+2", "2.", ".5", "2 000", "10%", "-0", "-"])(
    "%s is invalid for the price",
    (text) => {
      expect(at("consideration", text)).toEqual(["consideration invalid"]);
    },
  );

  it("one place, leading zeros and whole numbers are legal and change nothing", () => {
    const input = withFa39({
      consideration: "9000000",
      sharePercent: "080.0",
      bookNetAssets: "08000000.0",
      fairNetAssets: "10000000",
      sharePremium: "0500000",
    });
    expect(figuresOf(input)).toEqual(fa39.expected);
  });

  it("the text is trimmed first: blanks around a value change nothing", () => {
    expect(figuresOf(withFa39({ sharePercent: "  80\t", consideration: " 9000000 " }))).toEqual(
      fa39.expected,
    );
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000500000.00";
    expect(twenty).toHaveLength(BUSINESS_COMBINATION_MAX_TEXT);
    expect(at("sharePremium", `  ${twenty}  `)).toEqual([]);
    expect(at("sharePremium", `0${twenty}`)).toEqual(["sharePremium invalid"]);
    expect(at("sharePercent", `${"0".repeat(18)}80`)).toEqual([]);
    expect(at("sharePercent", `${"0".repeat(19)}80`)).toEqual(["sharePercent invalid"]);
  });

  it("a field issue gives no figures; with no whole-set rule a valid input always calculates", () => {
    expect(calculateBusinessCombination(withFa39({ consideration: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field: "consideration", code: "required" }],
    });
    const valid = withFa39({ controlType: "common", bookNetAssets: "0", sharePremium: "0" });
    expect(calculateBusinessCombination(valid).status).toBe("calculated");
  });
});

describe("FA-39 page and schema accept each other (D1315)", () => {
  const texts = [
    "",
    " ",
    "0",
    "-0",
    "80",
    "50",
    "10%",
    "100.01",
    "1000000000",
    "9000000.001",
    "common",
    "nonCommon",
    "1".repeat(21),
  ];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of businessCombinationFields) {
      for (const text of texts) {
        const input = withFa39({ [field]: text });
        const page = businessCombinationFieldIssue(field, text);
        const parsed = businessCombinationInputSchema.safeParse(input);
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });
});
