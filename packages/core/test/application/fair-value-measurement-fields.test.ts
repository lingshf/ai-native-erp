// FAMA-82 (D1321) AC 2: FA-40's field rules — cases n1–n4 and the other field errors, the seven
// fields in Tab order (the principal market, then market A's three amounts and market B's), the
// principal market `none`, `A` or `B` only, each amount's bounds (prices 0.01 to 999,999,999.99,
// transaction and transport costs 0 to 999,999,999.99), two places at most, `2元`, `-0`, trimming
// before the 20-character limit, the order required → invalid → out_of_range, the normalised
// texts (a′: `26.0` and `026` read as 26, `26.001` is invalid), the whole-set rules judged only
// without field issues, and the strict seven-key wire schema, which accepts exactly what the page
// does — a broken whole-set rule included, as it is answered 200 with `invalid`.
import {
  calculateFairValueMeasurement as calculate,
  FAIR_VALUE_MEASUREMENT_MAX_TEXT,
  type FairValueMeasurementInput,
  fairValueMeasurementAmountFields,
  fairValueMeasurementFieldIssue,
  fairValueMeasurementFieldRange,
  fairValueMeasurementFieldText,
  fairValueMeasurementFields,
  fairValueMeasurementPrincipalMarkets,
} from "@erp/core/contracts/fair-value-measurement";
import { fairValueMeasurementInputSchema as schema } from "@erp/core/contracts/fair-value-measurement-schema";
import {
  fa40FairValueMeasurement as fa40,
  fa40FieldErrors,
  fa40RuleBreaks,
  withFa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

/** Each field issue as "field code", or each broken whole-set rule; empty when calculated. */
function codesOf(input: FairValueMeasurementInput): string[] {
  const result = calculate(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}
const at = (field: string, text: string) => codesOf(withFa40({ [field]: text }));
const accepts = (input: unknown) => schema.safeParse(input).success;

/** Each amount's lowest and highest legal text, then the texts just outside and their codes. */
const price = ["0.01", "999999999.99", "0", "out_of_range", "1000000000", "out_of_range"] as const;
const cost = ["0", "999999999.99", "-0.01", "invalid", "1000000000", "out_of_range"] as const;
const bounds = [
  ["priceA", ...price],
  ["transactionCostA", ...cost],
  ["transportCostA", ...cost],
  ["priceB", ...price],
  ["transactionCostB", ...cost],
  ["transportCostB", ...cost],
] as const;

describe("FA-40 field rules (cases n1–n4)", () => {
  it.each(fa40FieldErrors.map((example) => [example.issues.join(", "), example] as const))(
    "%s: every issue in Tab order, no result",
    (_, { inputs, issues }) => {
      expect(codesOf(inputs)).toEqual(issues);
    },
  );

  it("n1–n4: PA 0, TB 1.005, CB 2元 and PB blank", () => {
    expect(at("priceA", "0")).toEqual(["priceA out_of_range"]);
    expect(at("transactionCostB", "1.005")).toEqual(["transactionCostB invalid"]);
    expect(at("transportCostB", "2元")).toEqual(["transportCostB invalid"]);
    expect(at("priceB", "")).toEqual(["priceB required"]);
  });

  it("the seven fields in Tab order: the principal market, then A's three and B's three", () => {
    expect(fairValueMeasurementFields).toEqual([
      "principalMarket",
      "priceA",
      "transactionCostA",
      "transportCostA",
      "priceB",
      "transactionCostB",
      "transportCostB",
    ]);
    expect(fairValueMeasurementAmountFields).toEqual(fairValueMeasurementFields.slice(1));
  });

  it.each(fairValueMeasurementAmountFields)("%s is required — blank is not zero", (field) => {
    expect([at(field, ""), at(field, "   ")]).toEqual([
      [`${field} required`],
      [`${field} required`],
    ]);
    expect(calculate(withFa40({ [field]: "" }))).toEqual({
      status: "fieldIssues",
      issues: [{ field, code: "required" }],
    });
  });

  it.each(bounds)("%s: %s and %s are legal, %s %s, %s %s", (field, ...texts) => {
    const [low, high, under, underCode, over, overCode] = texts;
    const issue = (text: string) => fairValueMeasurementFieldIssue(field, text);
    expect([issue(low), issue(high), issue(under), issue(over)]).toEqual([
      undefined,
      undefined,
      underCode,
      overCode,
    ]);
  });

  it("a legal cost may still leave a net of zero or below: then the whole-set rule", () => {
    expect(at("transportCostA", "999999999.99")).toEqual(["net_not_positive"]);
    expect(at("priceB", "0.01")).toEqual(["net_not_positive"]);
  });
  it("the stated ranges, in Tab order", () => {
    const price = ["0.01", "999999999.99"];
    const cost = ["0.00", "999999999.99"];
    expect(fairValueMeasurementAmountFields.map(fairValueMeasurementFieldRange)).toEqual([
      price,
      cost,
      cost,
      price,
      cost,
      cost,
    ]);
  });

  it("every field at once comes back in Tab order", () => {
    const all = {
      principalMarket: "C",
      priceA: "",
      transactionCostA: "x",
      transportCostA: "1000000000",
      priceB: "0.00",
      transactionCostB: " ",
      transportCostB: "-0",
    };
    expect(codesOf(all)).toEqual([
      "principalMarket invalid",
      "priceA required",
      "transactionCostA invalid",
      "transportCostA out_of_range",
      "priceB out_of_range",
      "transactionCostB required",
      "transportCostB invalid",
    ]);
  });

  it("the order: required before invalid before out_of_range", () => {
    expect(fairValueMeasurementFieldIssue("priceA", "   ")).toBe("required");
    expect(fairValueMeasurementFieldIssue("priceA", undefined)).toBe("required");
    expect(fairValueMeasurementFieldIssue("priceA", "-1000000000.001")).toBe("invalid");
    expect(fairValueMeasurementFieldIssue("priceA", "0.00")).toBe("out_of_range");
    expect(fairValueMeasurementFieldIssue("principalMarket", undefined)).toBe("required");
  });
});

describe("FA-40 field rules: the principal market, text forms, length and normalising", () => {
  it("the principal market is none, A or B; none is the sample's", () => {
    expect(fairValueMeasurementPrincipalMarkets).toEqual(["none", "A", "B"]);
    for (const choice of fairValueMeasurementPrincipalMarkets)
      expect(at("principalMarket", choice)).toEqual([]);
    expect(fa40.inputs.principalMarket).toBe("none");
  });

  it.each(["C", "a", "None", " A", "B ", "both"])("principal market %j is invalid", (text) => {
    expect(at("principalMarket", text)).toEqual(["principalMarket invalid"]);
  });

  it.each([
    "26.001",
    "2元",
    "-0",
    "-1",
    "abc",
    "1e3",
    "1,000",
    "+2",
    "2.",
    ".5",
    "2 0",
    "26%",
    "-",
  ])("%s is invalid for a price", (text) => {
    expect(at("priceA", text)).toEqual(["priceA invalid"]);
  });

  it("20 characters after trimming are legal; 21 are invalid even if within range", () => {
    const twenty = "00000000000000026.00";
    expect(twenty).toHaveLength(FAIR_VALUE_MEASUREMENT_MAX_TEXT);
    expect(at("priceA", `  ${twenty}\t`)).toEqual([]);
    expect(at("priceA", `0${twenty}`)).toEqual(["priceA invalid"]);
    expect(at("transactionCostB", `${"0".repeat(19)}1`)).toEqual([]);
    expect(at("transactionCostB", `${"0".repeat(20)}1`)).toEqual(["transactionCostB invalid"]);
  });

  it("a′: PA `26.0`, `026`, ` 26 ` and `26` read as the sample; `26.001` is invalid", () => {
    for (const priceA of ["26.0", "026", " 26 ", "26"])
      expect(calculate(withFa40({ priceA }))).toEqual(fa40.expected);
    expect(at("priceA", "26.001")).toEqual(["priceA invalid"]);
    expect(fairValueMeasurementFieldText("priceA", " 026 ")).toBe("26.00");
    expect(fairValueMeasurementFieldText("transportCostB", "0")).toBe("0.00");
    expect(fairValueMeasurementFieldText("principalMarket", "B")).toBe("B");
  });

  it("a field issue comes first, the whole-set rules are not judged", () => {
    expect(codesOf(withFa40({ transactionCostA: "2", priceB: "" }))).toEqual(["priceB required"]);
    expect(codesOf(withFa40({ transportCostA: "23", transactionCostB: "1.005" }))).toEqual([
      "transactionCostB invalid",
    ]);
  });
});

describe("FA-40 page and schema accept each other (D1321 ②③)", () => {
  const texts = ["", " ", "0", "-0", "26", "026", "0.01", "1.005", "2元", "none", "A", "B"];

  it("for every field and text, the schema fails exactly when the page names an issue", () => {
    for (const field of fairValueMeasurementFields) {
      for (const text of [...texts, "1000000000", "1".repeat(21)]) {
        const page = fairValueMeasurementFieldIssue(field, text);
        const parsed = schema.safeParse(withFa40({ [field]: text }));
        expect(parsed.success, `${field} "${text}"`).toBe(page === undefined);
        if (page) expect(parsed.error?.issues.map(({ message }) => message)).toEqual([page]);
      }
    }
  });

  it("d and e are not the schema's: a broken whole-set rule parses", () => {
    for (const { inputs } of fa40RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("rejects an extra key, a missing key, a result and a number", () => {
    const { principalMarket: _, ...missing } = fa40.inputs;
    expect(accepts(fa40.inputs)).toBe(true);
    expect(accepts({ ...fa40.inputs, note: "" })).toBe(false);
    expect(accepts(missing)).toBe(false);
    expect(accepts({ ...fa40.inputs, result: fa40.expected })).toBe(false);
    expect(accepts({ ...fa40.inputs, priceA: 26 })).toBe(false);
  });

  it("names each field issue at its field", () => {
    const parsed = schema.safeParse(
      withFa40({ principalMarket: "C", priceA: "0", transportCostB: "2元" }),
    );
    expect(parsed.error?.issues.map(({ path, message }) => `${path.join(".")} ${message}`)).toEqual(
      ["principalMarket invalid", "priceA out_of_range", "transportCostB invalid"],
    );
  });
});
