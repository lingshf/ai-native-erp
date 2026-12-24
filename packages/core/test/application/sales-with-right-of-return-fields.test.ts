// FAMA-94 (D1352): FA-46's field rules. n1–n10 each name the one field at fault and its code;
// several problems come in Tab order with the whole-set rule unread; each field's bounds (k, r0
// and r1 may be 0) and the 20-character limit after trimming; "-0", "1e3", "20%" and a point in a
// whole field are invalid; spellings echo to the page's form and calculate alike; and the wire
// schema accepts exactly what the page does, with exactly the six text keys.
import {
  SALES_WITH_RIGHT_OF_RETURN_MAX_TEXT,
  type SalesWithRightOfReturnField,
  type SalesWithRightOfReturnInput,
  calculateSalesWithRightOfReturn as calculate,
  salesWithRightOfReturnFieldIssue as issueOf,
  salesWithRightOfReturnFieldGroups,
  salesWithRightOfReturnFieldRange,
  salesWithRightOfReturnFieldText,
  salesWithRightOfReturnFieldWhole,
  salesWithRightOfReturnFields,
} from "@erp/core/contracts/sales-with-right-of-return";
import { salesWithRightOfReturnInputSchema as schema } from "@erp/core/contracts/sales-with-right-of-return-schema";
import { describe, expect, it } from "vitest";
import {
  fa46FieldErrors,
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn,
  withFa46,
} from "../../src/textbook/fa46-sales-with-right-of-return.ts";

const sample = fa46SalesWithRightOfReturn.inputs;

const codesOf = (input: SalesWithRightOfReturnInput) => {
  const result = calculate(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
};
const named = fa46FieldErrors.map((error, index) => [`n${index + 1}`, error] as const);

describe("FA-46 fields: n1–n10 and Tab order", () => {
  it.each(named)("%s names its one field and code", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
  });

  it("several problems in Tab order, the whole-set rule unread", () => {
    const input = withFa46({
      unitsReturned: "999999",
      revisedReturnRate: "x",
      unitCost: "",
      quantitySold: "1.5",
    });
    expect(codesOf(input)).toEqual([
      "quantitySold invalid",
      "unitCost required",
      "revisedReturnRate invalid",
      "unitsReturned out_of_range",
    ]);
  });

  it("the six fields in Tab order, in two groups; two of them whole units", () => {
    expect(salesWithRightOfReturnFieldGroups).toEqual({
      atSale: ["quantitySold", "unitPrice", "unitCost", "expectedReturnRate"],
      afterSale: ["revisedReturnRate", "unitsReturned"],
    });
    expect(salesWithRightOfReturnFields.filter(salesWithRightOfReturnFieldWhole)).toEqual([
      "quantitySold",
      "unitsReturned",
    ]);
  });
});

describe("FA-46 fields: bounds and spellings", () => {
  const amount = ["0.01", "9999.99", "10000.00", "0"] as const;
  const rate = ["0.00", "100.00", "100.01", "-1"] as const;
  const bounds: [SalesWithRightOfReturnField, string, string, string, string][] = [
    ["quantitySold", "1", "99999", "100000", "0"],
    ["unitPrice", ...amount],
    ["unitCost", ...amount],
    ["expectedReturnRate", ...rate],
    ["revisedReturnRate", ...rate],
    ["unitsReturned", "0", "99999", "100000", "-1"],
  ];
  it.each(bounds)(
    "%s: %s to %s inclusive, %s and %s refused",
    (field, lower, upper, over, under) => {
      expect(salesWithRightOfReturnFieldRange(field)).toEqual([lower, upper]);
      expect(issueOf(field, lower)).toBeUndefined();
      expect(issueOf(field, upper)).toBeUndefined();
      expect(issueOf(field, over)).toBe("out_of_range");
      expect(issueOf(field, under)).not.toBeUndefined();
    },
  );

  it.each([
    ["unitPrice", "", "required"],
    ["unitPrice", undefined, "required"],
    ["unitPrice", ".5", "invalid"],
    ["unitPrice", "5.", "invalid"],
    ["unitPrice", "1,000", "invalid"],
    ["unitPrice", "+1", "invalid"],
    ["unitPrice", "1.001", "invalid"],
    ["unitCost", "0", "out_of_range"],
    ["unitCost", "10000", "out_of_range"],
    ["expectedReturnRate", "20%", "invalid"],
    ["unitsReturned", "5.0", "invalid"],
    ["unitsReturned", "-1", "invalid"],
    ["quantitySold", "100000", "out_of_range"],
  ] as const)("%s %j is %s", (field, value, code) => {
    expect(issueOf(field, value)).toBe(code);
  });

  it("the task book's legal edges calculate", () => {
    for (const change of [
      { unitsReturned: "0" },
      { expectedReturnRate: "0", revisedReturnRate: "0" },
      { expectedReturnRate: "100", revisedReturnRate: "100" },
      { unitPrice: "9999.99", unitCost: "9999.99" },
      { unitPrice: "0.01", unitCost: "0.01" },
      { quantitySold: "99999" },
    ])
      expect(calculate(withFa46(change)).status, JSON.stringify(change)).toBe("calculated");
  });

  it("20 characters pass after trimming; 21 do not", () => {
    const twenty = `${"0".repeat(SALES_WITH_RIGHT_OF_RETURN_MAX_TEXT - 3)}1.5`;
    expect(twenty).toHaveLength(20);
    expect(issueOf("unitPrice", `  ${twenty}  `)).toBeUndefined();
    expect(issueOf("unitPrice", `0${twenty}`)).toBe("invalid");
  });

  it.each([
    ["unitPrice", " 0500.5 ", "500.50"],
    ["unitPrice", "500", "500.00"],
    ["expectedReturnRate", "0", "0.00"],
    ["quantitySold", " 05000 ", "5000"],
  ] as const)("%s %j echoes as %s", (field, value, text) => {
    expect(salesWithRightOfReturnFieldText(field, value)).toBe(text);
  });

  it("spellings of one input calculate alike", () => {
    const spelt = withFa46({ unitPrice: " 500.00 ", quantitySold: "05000", unitCost: "0400" });
    expect(calculate(spelt)).toEqual(calculate(sample));
  });
});

describe("FA-46 wire schema", () => {
  const messages = (value: unknown) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`);
  };

  it("accepts the sample and its spellings", () => {
    expect(messages(sample)).toEqual([]);
    expect(messages(withFa46({ unitPrice: " 0500.5 ", quantitySold: " 05000 " }))).toEqual([]);
  });

  it.each(named)("%s: the same issue on the wire", (_, { inputs, issues }) => {
    expect(messages(inputs)).toEqual(issues);
  });

  it("the whole-set rule is not the schema's", () => {
    for (const { inputs } of fa46RuleBreaks) expect(messages(inputs)).toEqual([]);
  });

  it("exactly the six text keys: none missing, none extra, none a number", () => {
    const { unitsReturned: _, ...missing } = sample;
    expect(schema.safeParse(missing).success).toBe(false);
    expect(schema.safeParse({ ...sample, result: {} }).success).toBe(false);
    expect(schema.safeParse({ ...sample, quantitySold: 5000 }).success).toBe(false);
  });
});
