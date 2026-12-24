// FAMA-96 (D1361): FA-47's field rules. n1–n10 each name the one field at fault and its code;
// several problems come in Tab order with the whole-set rule unread; each field's bounds (every
// amount and m may be 0, T starts at 1) and the 20-character limit after trimming; "-0", "1e3",
// "1,000", "1.234" and a point in a month field ("60.5", "6.0") are invalid; spellings echo to
// the page's form and calculate alike; and the wire schema accepts exactly what the page does,
// with exactly the eight text keys.
import {
  CONTRACT_COSTS_MAX_TEXT,
  type ContractCostsField,
  type ContractCostsInput,
  calculateContractCosts as calculate,
  contractCostsFieldIssue as issueOf,
  contractCostsFieldGroups,
  contractCostsFieldRange,
  contractCostsFieldText,
  contractCostsFieldWhole,
  contractCostsFields,
} from "@erp/core/contracts/contract-costs";
import { contractCostsInputSchema as schema } from "@erp/core/contracts/contract-costs-schema";
import { describe, expect, it } from "vitest";
import {
  fa47ContractCosts,
  fa47FieldErrors,
  fa47RuleBreaks,
  withFa47,
} from "../../src/textbook/fa47-contract-costs.ts";

const sample = fa47ContractCosts.inputs;

const codesOf = (input: ContractCostsInput) => {
  const result = calculate(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
};
const named = fa47FieldErrors.map((error, index) => [`n${index + 1}`, error] as const);

describe("FA-47 fields: n1–n10 and Tab order", () => {
  it.each(named)("%s names its one field and code", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
  });

  it("several problems in Tab order, the whole-set rule unread", () => {
    const input = withFa47({
      costsToCome: "x",
      remainingConsideration: "10000000",
      amortisationMonths: "1",
      elapsedMonths: "120",
      otherFulfilmentCost: "1.234",
      incrementalCost: "",
    });
    expect(codesOf(input)).toEqual([
      "incrementalCost required",
      "otherFulfilmentCost invalid",
      "remainingConsideration out_of_range",
      "costsToCome invalid",
    ]);
  });

  it("the eight fields in Tab order, in three groups; the two month counts whole", () => {
    expect(contractCostsFieldGroups).toEqual({
      obtain: ["incrementalCost", "otherAcquisitionCost"],
      fulfil: ["qualifyingFulfilmentCost", "otherFulfilmentCost"],
      test: ["amortisationMonths", "elapsedMonths", "remainingConsideration", "costsToCome"],
    });
    expect(contractCostsFields).toEqual(Object.values(contractCostsFieldGroups).flat());
    expect(contractCostsFields.filter(contractCostsFieldWhole)).toEqual([
      "amortisationMonths",
      "elapsedMonths",
    ]);
  });
});

describe("FA-47 fields: bounds and spellings", () => {
  const amount = ["0.00", "9999999.99", "10000000.00", "-1"] as const;
  const bounds: [ContractCostsField, string, string, string, string][] = [
    ["incrementalCost", ...amount],
    ["otherAcquisitionCost", ...amount],
    ["qualifyingFulfilmentCost", ...amount],
    ["otherFulfilmentCost", ...amount],
    ["amortisationMonths", "1", "120", "121", "0"],
    ["elapsedMonths", "0", "120", "121", "-1"],
    ["remainingConsideration", ...amount],
    ["costsToCome", ...amount],
  ];
  it.each(bounds)(
    "%s: %s to %s inclusive, %s and %s refused",
    (field, lower, upper, over, under) => {
      expect(contractCostsFieldRange(field)).toEqual([lower, upper]);
      expect(issueOf(field, lower)).toBeUndefined();
      expect(issueOf(field, upper)).toBeUndefined();
      expect(issueOf(field, over)).toBe("out_of_range");
      expect(issueOf(field, under)).not.toBeUndefined();
    },
  );

  it.each([
    ["incrementalCost", "", "required"],
    ["incrementalCost", undefined, "required"],
    ["remainingConsideration", "   ", "required"],
    ["otherAcquisitionCost", "-0", "invalid"],
    ["costsToCome", "1e3", "invalid"],
    ["remainingConsideration", "1,000", "invalid"],
    ["otherFulfilmentCost", "1.234", "invalid"],
    ["incrementalCost", ".5", "invalid"],
    ["incrementalCost", "5.", "invalid"],
    ["incrementalCost", "+1", "invalid"],
    ["incrementalCost", "10000000", "out_of_range"],
    ["amortisationMonths", "60.5", "invalid"],
    ["elapsedMonths", "6.0", "invalid"],
    ["amortisationMonths", "-0", "invalid"],
    ["amortisationMonths", "0", "out_of_range"],
    ["amortisationMonths", "121", "out_of_range"],
    ["elapsedMonths", "121", "out_of_range"],
  ] as const)("%s %j is %s", (field, value, code) => {
    expect(issueOf(field, value)).toBe(code);
  });

  it("the task book's legal edges calculate", () => {
    const zero = "0";
    const most = "9999999.99";
    for (const change of [
      { amortisationMonths: "120" },
      { elapsedMonths: "0" },
      { amortisationMonths: "1", elapsedMonths: "0" },
      { incrementalCost: zero, otherAcquisitionCost: zero, qualifyingFulfilmentCost: zero },
      { otherFulfilmentCost: zero, remainingConsideration: zero, costsToCome: zero },
      { incrementalCost: most, otherAcquisitionCost: most, qualifyingFulfilmentCost: most },
      { otherFulfilmentCost: most, remainingConsideration: most, costsToCome: most },
    ])
      expect(calculate(withFa47(change)).status, JSON.stringify(change)).toBe("calculated");
  });

  it("20 characters pass after trimming; 21 do not", () => {
    const twenty = `${"0".repeat(CONTRACT_COSTS_MAX_TEXT - 3)}1.5`;
    const months = `${"0".repeat(CONTRACT_COSTS_MAX_TEXT - 2)}12`;
    expect(twenty).toHaveLength(20);
    expect(months).toHaveLength(20);
    expect(issueOf("incrementalCost", `  ${twenty}  `)).toBeUndefined();
    expect(issueOf("incrementalCost", `0${twenty}`)).toBe("invalid");
    expect(issueOf("elapsedMonths", ` ${months} `)).toBeUndefined();
    expect(issueOf("elapsedMonths", `0${months}`)).toBe("invalid");
  });

  it.each([
    ["incrementalCost", " 0120000.5 ", "120000.50"],
    ["incrementalCost", "120000", "120000.00"],
    ["costsToCome", "0", "0.00"],
    ["amortisationMonths", " 060 ", "60"],
    ["elapsedMonths", "0", "0"],
  ] as const)("%s %j echoes as %s", (field, value, text) => {
    expect(contractCostsFieldText(field, value)).toBe(text);
  });

  it("spellings of one input calculate alike", () => {
    const spelt = withFa47({
      incrementalCost: " 0120000 ",
      amortisationMonths: "060",
      costsToCome: "700000.0",
    });
    expect(calculate(spelt)).toEqual(calculate(sample));
  });
});

describe("FA-47 wire schema", () => {
  const messages = (value: unknown) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`);
  };

  it("accepts the sample and its spellings", () => {
    expect(messages(sample)).toEqual([]);
    const spelt = withFa47({ incrementalCost: " 0120000.5 ", elapsedMonths: " 012 " });
    expect(messages(spelt)).toEqual([]);
  });

  it.each(named)("%s: the same issue on the wire", (_, { inputs, issues }) => {
    expect(messages(inputs)).toEqual(issues);
  });

  it("the whole-set rule is not the schema's", () => {
    for (const { inputs } of fa47RuleBreaks) expect(messages(inputs)).toEqual([]);
  });

  it("exactly the eight text keys: none missing, none extra, none a number", () => {
    const { costsToCome: _, ...missing } = sample;
    expect(schema.safeParse(missing).success).toBe(false);
    expect(schema.safeParse({ ...sample, result: {} }).success).toBe(false);
    expect(schema.safeParse({ ...sample, amortisationMonths: 60 }).success).toBe(false);
  });
});
