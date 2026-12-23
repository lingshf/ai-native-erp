// FAMA-86 (D1331) AC 2: FA-42's field rules — cases n1–n6 and the other field errors, the ten
// fields in Tab order, each field's bounds (the original cost from 0.01, the original holding
// 50.01–100.00, the part sold 0.01–99.99, the reserve rate 0.00–100.00, the other amounts 0 or
// −999,999,999.99 to 999,999,999.99), two places at most, `1,500,000`, `-0` (zero in the three
// signed fields, invalid in the other seven), trimming before the 20-character limit, the order
// required → invalid → out_of_range, the normalised texts, the whole-set rules judged only without
// field issues, and the strict ten-key wire schema, which accepts exactly what the page does — a
// broken whole-set rule included, as it is answered 200 with `invalid`.
import {
  calculateEquityMethodTransition as calculate,
  EQUITY_METHOD_TRANSITION_MAX_TEXT,
  type EquityMethodTransitionInput,
  equityMethodTransitionFieldIssue,
  equityMethodTransitionFieldRange,
  equityMethodTransitionFields,
  equityMethodTransitionFieldText,
  equityMethodTransitionSignedFields,
} from "@erp/core/contracts/equity-method-transition";
import { equityMethodTransitionInputSchema as schema } from "@erp/core/contracts/equity-method-transition-schema";
import {
  fa42EquityMethodTransition as fa42,
  fa42FieldErrors,
  fa42RuleBreaks,
  withFa42,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

/** Each field issue as "field code", or each broken whole-set rule; empty when calculated. */
function codesOf(input: EquityMethodTransitionInput): string[] {
  const result = calculate(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}
const at = (field: string, text: string) => codesOf(withFa42({ [field]: text }));
const accepts = (input: unknown) => schema.safeParse(input).success;
const unsignedFields = equityMethodTransitionFields.filter(
  (field) => !equityMethodTransitionSignedFields.includes(field),
);

/** Each field's lowest and highest legal text, then the texts just outside and their codes. */
const amount = ["0", "999999999.99", "-0.01", "invalid", "1000000000", "out_of_range"] as const;
const signed = [
  "-999999999.99",
  "999999999.99",
  "-1000000000",
  "out_of_range",
  "1000000000",
  "out_of_range",
] as const;
const bounds = [
  ["originalCost", "0.01", "999999999.99", "0", "out_of_range", "1000000000", "out_of_range"],
  ["originalPercent", "50.01", "100", "50", "out_of_range", "100.01", "out_of_range"],
  ["acquisitionFairNetAssets", ...amount],
  ["disposedPercent", "0.01", "99.99", "0", "out_of_range", "100", "out_of_range"],
  ["disposalProceeds", ...amount],
  ["priorProfit", ...signed],
  ["priorDividends", ...amount],
  ["currentProfit", ...signed],
  ["ociChange", ...signed],
  ["reserveRate", "0", "100", "-0.01", "invalid", "100.01", "out_of_range"],
] as const;

describe("FA-42 field rules (cases n1–n6)", () => {
  it.each(fa42FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("n1–n6: p0 50.00, pd 0, NPp 1,500,000, r blank, NPc -0 and P -1", () => {
    expect(at("originalPercent", "50.00")).toEqual(["originalPercent out_of_range"]);
    expect(at("disposedPercent", "0")).toEqual(["disposedPercent out_of_range"]);
    expect(at("priorProfit", "1,500,000")).toEqual(["priorProfit invalid"]);
    expect(at("reserveRate", "")).toEqual(["reserveRate required"]);
    expect(calculate(withFa42({ currentProfit: "-0" }))).toEqual(
      calculate(withFa42({ currentProfit: "0" })),
    );
    expect(at("disposalProceeds", "-1")).toEqual(["disposalProceeds invalid"]);
  });

  it("the ten fields in Tab order; three of them signed", () => {
    expect(equityMethodTransitionFields.join(", ")).toBe(
      "originalCost, originalPercent, acquisitionFairNetAssets, disposedPercent, " +
        "disposalProceeds, priorProfit, priorDividends, currentProfit, ociChange, reserveRate",
    );
    expect(equityMethodTransitionSignedFields.join(", ")).toBe(
      "priorProfit, currentProfit, ociChange",
    );
  });

  it.each(equityMethodTransitionFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculate(withFa42({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s %s, %s %s", (field, ...texts) => {
    const [low, high, under, underCode, over, overCode] = texts;
    const issue = (text: string) => equityMethodTransitionFieldIssue(field, text);
    expect([issue(low), issue(high), issue(under), issue(over)]).toEqual([
      undefined,
      undefined,
      underCode,
      overCode,
    ]);
  });

  it("legal fields may still break a whole-set rule: then the rule", () => {
    expect(at("originalPercent", "100")).toEqual(["remaining_still_control"]);
    expect(at("disposedPercent", "99.99")).toEqual(["remaining_below_influence"]);
    expect(at("priorProfit", "-999999999.99")).toEqual(["excess_loss"]);
  });

  it("the stated ranges, in Tab order", () => {
    const ranges = equityMethodTransitionFields.map((f) => equityMethodTransitionFieldRange(f));
    const [money, signedMoney] = ["0.00–999999999.99", "-999999999.99–999999999.99"];
    expect(ranges.map((range) => range.join("–"))).toEqual([
      ...["0.01–999999999.99", "50.01–100.00", money, "0.01–99.99", money],
      ...[signedMoney, money, signedMoney, signedMoney, "0.00–100.00"],
    ]);
  });

  it("every field at once comes back in Tab order", () => {
    const all = {
      originalCost: "",
      originalPercent: "x",
      acquisitionFairNetAssets: "1000000000",
      disposedPercent: " ",
      disposalProceeds: "-0",
      priorProfit: "1.005",
      priorDividends: "-1",
      currentProfit: "1e3",
      ociChange: "-1000000000",
      reserveRate: "100.01",
    };
    expect(codesOf(all).join(", ")).toBe(
      "originalCost required, originalPercent invalid, acquisitionFairNetAssets out_of_range, " +
        "disposedPercent required, disposalProceeds invalid, priorProfit invalid, " +
        "priorDividends invalid, currentProfit invalid, ociChange out_of_range, " +
        "reserveRate out_of_range",
    );
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(equityMethodTransitionFieldIssue("originalPercent", "   ")).toBe("required");
    expect(equityMethodTransitionFieldIssue("originalPercent", undefined)).toBe("required");
    expect(equityMethodTransitionFieldIssue("originalPercent", "-1000000000.001")).toBe("invalid");
    expect(equityMethodTransitionFieldIssue("originalPercent", "50.00")).toBe("out_of_range");
  });
});

describe("FA-42 field rules: text forms, signs, length and normalising", () => {
  const malformed = ["1.005", "500元", "abc", "1e3", "1,000", "+2", "2.", ".5", "2 0", "5%", "-"];

  it.each(malformed)("%s is invalid for an amount, a signed amount and a percentage", (text) => {
    expect([
      at("disposalProceeds", text),
      at("currentProfit", text),
      at("reserveRate", text),
    ]).toEqual([["disposalProceeds invalid"], ["currentProfit invalid"], ["reserveRate invalid"]]);
  });

  it.each(unsignedFields)("%s takes no sign: `-0` and `-1` are invalid", (field) => {
    expect([at(field, "-0"), at(field, "-1")]).toEqual([
      [`${field} invalid`],
      [`${field} invalid`],
    ]);
  });

  it.each(equityMethodTransitionSignedFields)("%s is signed: `-0` reads as zero", (field) => {
    expect(at(field, "-0")).toEqual([]);
    expect(calculate(withFa42({ [field]: "-0" }))).toEqual(calculate(withFa42({ [field]: "0" })));
    expect(equityMethodTransitionFieldText("-0")).toBe("0.00");
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "2600000.00".padStart(20, "0");
    expect(twenty).toHaveLength(EQUITY_METHOD_TRANSITION_MAX_TEXT);
    expect(at("disposalProceeds", `  ${twenty}\t`)).toEqual([]);
    expect(at("disposalProceeds", `0${twenty}`)).toEqual(["disposalProceeds invalid"]);
    expect(at("currentProfit", `-${"500000.00".padStart(19, "0")}`)).toEqual([]);
    expect(at("currentProfit", `-${"500000.00".padStart(20, "0")}`)).toEqual([
      "currentProfit invalid",
    ]);
    expect(at("originalPercent", "60".padStart(20, "0"))).toEqual([]);
    expect(at("originalPercent", "60".padStart(21, "0"))).toEqual(["originalPercent invalid"]);
  });

  it("P `2600000.0`, `02600000` and ` 2600000 ` read as the sample; `2600000.001` is invalid", () => {
    for (const disposalProceeds of ["2600000.0", "02600000", " 2600000 ", "2600000"])
      expect(calculate(withFa42({ disposalProceeds }))).toEqual(fa42.expected);
    expect(at("disposalProceeds", "2600000.001")).toEqual(["disposalProceeds invalid"]);
    expect(equityMethodTransitionFieldText(" 02600000 ")).toBe("2600000.00");
    expect(equityMethodTransitionFieldText("60")).toBe("60.00");
  });

  it("a field issue comes first, the whole-set rules are not judged", () => {
    expect(codesOf(withFa42({ originalPercent: "70.01", reserveRate: "" }))).toEqual([
      "reserveRate required",
    ]);
    expect(codesOf(withFa42({ priorProfit: "-10401000", ociChange: "1.005" }))).toEqual([
      "ociChange invalid",
    ]);
  });
});

describe("FA-42 page and schema accept each other (D1331 ②③)", () => {
  const texts = ["", " ", "0", "-0", "-1", "5", "060", "0.01", "50.01", "100.01", "1.005", "1e3"];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of equityMethodTransitionFields) {
      for (const text of [...texts, "1000000000", "-1000000000", "1".repeat(21)]) {
        const page = equityMethodTransitionFieldIssue(field, text);
        const parsed = schema.safeParse(withFa42({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("r1–r4 are not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of fa42RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { reserveRate: _, ...missing } = fa42.inputs;
    expect(accepts(fa42.inputs)).toBe(true);
    expect(accepts({ ...fa42.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa42.inputs, result: fa42.expected })).toBe(false);
    expect(accepts({ ...fa42.inputs, originalPercent: 60 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = schema.safeParse(
      withFa42({ originalPercent: "50.00", priorProfit: "1,500,000", reserveRate: "" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["originalPercent out_of_range", "priorProfit invalid", "reserveRate required"],
    );
  });
});
