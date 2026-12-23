// FAMA-84 (D1326) AC 2: FA-41's field rules — cases n1–n4 and the other field errors, the eight
// fields in Tab order, each field's bounds (amounts 0 to 999,999,999.99, the closing obligation
// from 0.01, the discount rate 0 to 100.00), two places at most, `870元`, `-0`, trimming before
// the 20-character limit, the order required → invalid → out_of_range, the normalised texts
// (`870.0` and `0870` read as 870, `870.001` is invalid), the whole-set rules judged only without
// field issues, and the strict eight-key wire schema, which accepts exactly what the page does —
// a broken whole-set rule included, as it is answered 200 with `invalid`.
import {
  calculateDefinedBenefitPlan as calculate,
  DEFINED_BENEFIT_PLAN_MAX_TEXT,
  type DefinedBenefitPlanInput,
  definedBenefitPlanFieldIssue,
  definedBenefitPlanFieldRange,
  definedBenefitPlanFieldText,
  definedBenefitPlanFields,
} from "@erp/core/contracts/defined-benefit-plan";
import { definedBenefitPlanInputSchema as schema } from "@erp/core/contracts/defined-benefit-plan-schema";
import {
  fa41DefinedBenefitPlan as fa41,
  fa41FieldErrors,
  fa41RuleBreaks,
  withFa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

/** Each field issue as "field code", or each broken whole-set rule; empty when calculated. */
function codesOf(input: DefinedBenefitPlanInput): string[] {
  const result = calculate(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}
const at = (field: string, text: string) => codesOf(withFa41({ [field]: text }));
const accepts = (input: unknown) => schema.safeParse(input).success;

/** Each field's lowest and highest legal text, then the texts just outside and their codes. */
const amount = ["0", "999999999.99", "-0.01", "invalid", "1000000000", "out_of_range"] as const;
const bounds = [
  ["openingObligation", ...amount],
  ["openingAssets", ...amount],
  ["discountRate", "0", "100", "-0.01", "invalid", "100.01", "out_of_range"],
  ["currentServiceCost", ...amount],
  ["contributions", ...amount],
  ["benefitsPaid", ...amount],
  ["closingObligation", "0.01", "999999999.99", "0", "out_of_range", "1000000000", "out_of_range"],
  ["closingAssets", ...amount],
] as const;

describe("FA-41 field rules (cases n1–n4)", () => {
  it.each(fa41FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("n1–n4: r 100.01, DBO1 0, A1 870元 and SC blank", () => {
    expect(at("discountRate", "100.01")).toEqual(["discountRate out_of_range"]);
    expect(at("closingObligation", "0")).toEqual(["closingObligation out_of_range"]);
    expect(at("closingAssets", "870元")).toEqual(["closingAssets invalid"]);
    expect(at("currentServiceCost", "")).toEqual(["currentServiceCost required"]);
  });

  it("the eight fields in Tab order: the opening balances and rate, the flows, the closings", () => {
    expect(definedBenefitPlanFields).toEqual([
      "openingObligation",
      "openingAssets",
      "discountRate",
      "currentServiceCost",
      "contributions",
      "benefitsPaid",
      "closingObligation",
      "closingAssets",
    ]);
  });

  it.each(definedBenefitPlanFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculate(withFa41({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s %s, %s %s", (field, ...texts) => {
    const [low, high, under, underCode, over, overCode] = texts;
    const issue = (text: string) => definedBenefitPlanFieldIssue(field, text);
    expect([issue(low), issue(high), issue(under), issue(over)]).toEqual([
      undefined,
      undefined,
      underCode,
      overCode,
    ]);
  });

  it("legal fields may still break a whole-set rule: then the rule", () => {
    expect(at("closingAssets", "999999999.99")).toEqual(["plan_surplus"]);
    expect(at("benefitsPaid", "999999999.99")).toEqual(["benefits_exceed_balance"]);
  });

  it("the stated ranges, in Tab order", () => {
    const money = ["0.00", "999999999.99"];
    expect(definedBenefitPlanFields.map(definedBenefitPlanFieldRange)).toEqual([
      money,
      money,
      ["0.00", "100.00"],
      money,
      money,
      money,
      ["0.01", "999999999.99"],
      money,
    ]);
  });

  it("every field at once comes back in Tab order", () => {
    const all = {
      openingObligation: "",
      openingAssets: "x",
      discountRate: "100.01",
      currentServiceCost: " ",
      contributions: "-0",
      benefitsPaid: "1000000000",
      closingObligation: "0.00",
      closingAssets: "1.005",
    };
    expect(codesOf(all)).toEqual([
      "openingObligation required",
      "openingAssets invalid",
      "discountRate out_of_range",
      "currentServiceCost required",
      "contributions invalid",
      "benefitsPaid out_of_range",
      "closingObligation out_of_range",
      "closingAssets invalid",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(definedBenefitPlanFieldIssue("closingObligation", "   ")).toBe("required");
    expect(definedBenefitPlanFieldIssue("closingObligation", undefined)).toBe("required");
    expect(definedBenefitPlanFieldIssue("closingObligation", "-1000000000.001")).toBe("invalid");
    expect(definedBenefitPlanFieldIssue("closingObligation", "0.00")).toBe("out_of_range");
  });
});

describe("FA-41 field rules: text forms, length and normalising", () => {
  it.each([
    "870.001",
    "870元",
    "-0",
    "-1",
    "abc",
    "1e3",
    "1,000",
    "+2",
    "2.",
    ".5",
    "2 0",
    "5%",
    "-",
  ])("%s is invalid for an amount and for the rate", (text) => {
    expect([at("closingAssets", text), at("discountRate", text)]).toEqual([
      ["closingAssets invalid"],
      ["discountRate invalid"],
    ]);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000001150.00";
    expect(twenty).toHaveLength(DEFINED_BENEFIT_PLAN_MAX_TEXT);
    expect(at("closingObligation", `  ${twenty}\t`)).toEqual([]);
    expect(at("closingObligation", `0${twenty}`)).toEqual(["closingObligation invalid"]);
    expect(at("discountRate", `${"0".repeat(19)}5`)).toEqual([]);
    expect(at("discountRate", `${"0".repeat(20)}5`)).toEqual(["discountRate invalid"]);
  });

  it("A1 `870.0`, `0870`, ` 870 ` and `870` read as the sample; `870.001` is invalid", () => {
    for (const closingAssets of ["870.0", "0870", " 870 ", "870"])
      expect(calculate(withFa41({ closingAssets }))).toEqual(fa41.expected);
    expect(at("closingAssets", "870.001")).toEqual(["closingAssets invalid"]);
    expect(definedBenefitPlanFieldText(" 0870 ")).toBe("870.00");
    expect(definedBenefitPlanFieldText("5")).toBe("5.00");
  });

  it("a field issue comes first, the whole-set rules are not judged", () => {
    expect(codesOf(withFa41({ closingAssets: "1200", discountRate: "" }))).toEqual([
      "discountRate required",
    ]);
    expect(codesOf(withFa41({ benefitsPaid: "941", contributions: "100.005" }))).toEqual([
      "contributions invalid",
    ]);
  });
});

describe("FA-41 page and schema accept each other (D1326 ②③)", () => {
  const texts = ["", " ", "0", "-0", "5", "0870", "0.01", "100.01", "1.005", "870元", "1e3"];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of definedBenefitPlanFields) {
      for (const text of [...texts, "1000000000", "1".repeat(21)]) {
        const page = definedBenefitPlanFieldIssue(field, text);
        const parsed = schema.safeParse(withFa41({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("d, e, e2 and g are not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of fa41RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { closingAssets: _, ...missing } = fa41.inputs;
    expect(accepts(fa41.inputs)).toBe(true);
    expect(accepts({ ...fa41.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa41.inputs, result: fa41.expected })).toBe(false);
    expect(accepts({ ...fa41.inputs, discountRate: 5 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = schema.safeParse(
      withFa41({ discountRate: "100.01", closingObligation: "0", closingAssets: "870元" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["discountRate out_of_range", "closingObligation out_of_range", "closingAssets invalid"],
    );
  });
});
