// FAMA-98 (D1364): FA-48's field rules. n1–n14 each name the one field at fault and its code (n13
// and n14 only reach the server); several problems come in Tab order; the timing is one of two
// values matched exactly, untrimmed; each number's bounds (K from 0.01, n from 1 to 10, r from 0
// to 30.00) and the 20-character limit after trimming; "-0", "1e3", "10%", "1,000", "1.234" and a
// point in the years ("2.5") are invalid; spellings echo to the page's form and calculate alike;
// and the wire schema accepts exactly what the page does, with exactly the four text keys.
import {
  SIGNIFICANT_FINANCING_DEFAULT_TIMING,
  SIGNIFICANT_FINANCING_MAX_TEXT,
  type SignificantFinancingInput,
  type SignificantFinancingNumberField,
  calculateSignificantFinancing as calculate,
  significantFinancingFieldIssue as issueOf,
  significantFinancingFieldRange,
  significantFinancingFieldText,
  significantFinancingFieldWhole,
  significantFinancingFields,
  significantFinancingNumberFields,
  significantFinancingTimings,
} from "@erp/core/contracts/significant-financing";
import { significantFinancingInputSchema as schema } from "@erp/core/contracts/significant-financing-schema";
import { describe, expect, it } from "vitest";
import {
  type Fa48Change,
  fa48FieldErrors,
  fa48SignificantFinancing,
  withFa48,
} from "../../src/textbook/fa48-significant-financing.ts";

/** The textbook types the timing as text so that n13 and n14 can be typed. */
const typed = (change: Fa48Change) => withFa48(change) as SignificantFinancingInput;
const sample = typed({});

const codesOf = (input: SignificantFinancingInput) => {
  const result = calculate(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
};
const named = fa48FieldErrors.map((error, index) => [`n${index + 1}`, error] as const);
/** n13 and n14 are the timing's, which only the server sees. */
const numberErrors = named.filter(([, { issues }]) => !issues[0]?.startsWith("timing"));
const timingErrors = named.filter(([, { issues }]) => issues[0]?.startsWith("timing"));

describe("FA-48 fields: n1–n14 and Tab order", () => {
  it.each(named)("%s names its one field and code", (_, { inputs, issues }) => {
    expect(codesOf(inputs as SignificantFinancingInput)).toEqual(issues);
  });

  it("several problems in Tab order", () => {
    const input = typed({ timing: "x", consideration: "", years: "2.5", discountRate: "31" });
    expect(codesOf(input)).toEqual([
      "timing invalid",
      "consideration required",
      "years invalid",
      "discountRate out_of_range",
    ]);
  });

  it("the four fields in Tab order: the choice, then three numbers; only the years whole", () => {
    expect(significantFinancingFields).toEqual([
      "timing",
      "consideration",
      "years",
      "discountRate",
    ]);
    expect(significantFinancingNumberFields).toEqual(significantFinancingFields.slice(1));
    expect(significantFinancingNumberFields.filter(significantFinancingFieldWhole)).toEqual([
      "years",
    ]);
  });
});

describe("FA-48 timing choice", () => {
  it("is deferred by default, of exactly two values", () => {
    expect(SIGNIFICANT_FINANCING_DEFAULT_TIMING).toBe("deferred");
    expect(significantFinancingTimings).toEqual(["deferred", "advance"]);
    expect(sample.timing).toBe(SIGNIFICANT_FINANCING_DEFAULT_TIMING);
  });

  it("accepts only deferred and advance, exactly as sent, never trimmed", () => {
    const valid = significantFinancingTimings.map((text) => issueOf("timing", text));
    expect(valid).toEqual([undefined, undefined]);
    for (const text of [" deferred ", "Deferred", "ADVANCE", "other", "deferred,advance"])
      expect(issueOf("timing", text), text).toBe("invalid");
    for (const text of ["", "   ", undefined]) expect(issueOf("timing", text)).toBe("required");
  });
});

describe("FA-48 fields: bounds and spellings", () => {
  const bounds: [SignificantFinancingNumberField, string, string, string, string][] = [
    ["consideration", "0.01", "9999999.99", "10000000", "0"],
    ["years", "1", "10", "11", "0"],
    ["discountRate", "0.00", "30.00", "30.01", "-1"],
  ];
  it.each(bounds)(
    "%s: %s to %s inclusive, %s and %s refused",
    (field, lower, upper, over, under) => {
      expect(significantFinancingFieldRange(field)).toEqual([lower, upper]);
      expect(issueOf(field, lower)).toBeUndefined();
      expect(issueOf(field, upper)).toBeUndefined();
      expect(issueOf(field, over)).toBe("out_of_range");
      expect(issueOf(field, under)).not.toBeUndefined();
    },
  );

  it.each([
    ["consideration", "", "required"],
    ["consideration", undefined, "required"],
    ["years", "   ", "required"],
    ["discountRate", "-0", "invalid"],
    ["consideration", "-0", "invalid"],
    ["consideration", "1e3", "invalid"],
    ["consideration", "1,000", "invalid"],
    ["consideration", "1.234", "invalid"],
    ["consideration", ".5", "invalid"],
    ["consideration", "5.", "invalid"],
    ["consideration", "+1", "invalid"],
    ["discountRate", "10%", "invalid"],
    ["consideration", "0.00", "out_of_range"],
    ["consideration", "10000000", "out_of_range"],
    ["years", "2.5", "invalid"],
    ["years", "2.0", "invalid"],
    ["years", "-0", "invalid"],
    ["years", "0", "out_of_range"],
    ["years", "11", "out_of_range"],
    ["discountRate", "30.01", "out_of_range"],
  ] as const)("%s %j is %s", (field, value, code) => {
    expect(issueOf(field, value)).toBe(code);
  });

  it("the task book's legal edges calculate, either timing", () => {
    const edges: Fa48Change[] = [
      { consideration: "0.01" },
      { consideration: "9999999.99" },
      { years: "1" },
      { years: "10" },
      { discountRate: "0" },
      { discountRate: "30" },
      { discountRate: "30.00" },
      { discountRate: "0.5" },
    ];
    for (const timing of significantFinancingTimings) {
      for (const change of edges) {
        const { status } = calculate(typed({ ...change, timing }));
        expect(status, `${timing} ${JSON.stringify(change)}`).toBe("calculated");
      }
    }
  });

  it("20 characters pass after trimming; 21 do not", () => {
    const amount = `${"0".repeat(SIGNIFICANT_FINANCING_MAX_TEXT - 3)}1.5`;
    const years = `${"0".repeat(SIGNIFICANT_FINANCING_MAX_TEXT - 2)}10`;
    expect(amount).toHaveLength(20);
    expect(years).toHaveLength(20);
    expect(issueOf("consideration", `  ${amount}  `)).toBeUndefined();
    expect(issueOf("consideration", `0${amount}`)).toBe("invalid");
    expect(issueOf("years", ` ${years} `)).toBeUndefined();
    expect(issueOf("years", `0${years}`)).toBe("invalid");
  });

  it.each([
    ["consideration", " 01210000 ", "1210000.00"],
    ["consideration", "1210000.5", "1210000.50"],
    ["years", "02", "2"],
    ["discountRate", "10", "10.00"],
    ["discountRate", "0.5", "0.50"],
    ["discountRate", "0", "0.00"],
  ] as const)("%s %j echoes as %s", (field, value, text) => {
    expect(significantFinancingFieldText(field, value)).toBe(text);
  });

  it("spellings of one input calculate alike", () => {
    const spelt = typed({ consideration: " 01210000 ", years: "02", discountRate: "10.00" });
    expect(calculate(spelt)).toEqual(calculate(sample));
    expect(calculate(spelt)).toEqual(fa48SignificantFinancing.expected);
  });
});

describe("FA-48 wire schema", () => {
  const messages = (value: unknown) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`);
  };

  it("accepts the sample, either timing and the sample's spellings", () => {
    expect(messages(sample)).toEqual([]);
    expect(messages(typed({ timing: "advance" }))).toEqual([]);
    const spelt = typed({ consideration: " 01210000 ", years: " 02 ", discountRate: "10.0" });
    expect(messages(spelt)).toEqual([]);
  });

  it.each(numberErrors)("%s: the same issue on the wire", (_, { inputs, issues }) => {
    expect(messages(inputs)).toEqual(issues);
  });

  it.each(timingErrors)("%s: refused at the timing on the wire", (_, { inputs }) => {
    const parsed = schema.safeParse(inputs);
    expect(parsed.success).toBe(false);
    const paths = parsed.success ? [] : parsed.error.issues.map(({ path }) => path.join("."));
    expect([...new Set(paths)]).toEqual(["timing"]);
  });

  it("exactly the four text keys: none missing, none extra, none a number", () => {
    const { years: _, ...missing } = sample;
    expect(schema.safeParse(missing).success).toBe(false);
    expect(schema.safeParse({ ...sample, note: "" }).success).toBe(false);
    expect(schema.safeParse({ ...sample, result: {} }).success).toBe(false);
    expect(schema.safeParse({ ...sample, years: 2 }).success).toBe(false);
    expect(schema.safeParse({ ...sample, timing: " deferred " }).success).toBe(false);
  });
});
