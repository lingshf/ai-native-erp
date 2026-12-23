// FAMA-92 (D1347) AC 2: FA-45's field rules. n1–n10 each name the one field at fault and its code;
// several problems come in Tab order with the whole-set rules unread; each field's bounds (R and Q
// may be 0) and the 20-character limit after trimming; "-0", "1e3" and a point in a whole field
// are invalid; spellings echo to the page's form and calculate alike; and the wire schema accepts
// exactly what the page does, with exactly the eight text keys.
import {
  CUSTOMER_LOYALTY_POINTS_MAX_TEXT,
  type CustomerLoyaltyPointsField,
  type CustomerLoyaltyPointsInput,
  calculateCustomerLoyaltyPoints as calculate,
  customerLoyaltyPointsFieldGroups,
  customerLoyaltyPointsFieldIssue as issueOf,
  customerLoyaltyPointsFieldRange,
  customerLoyaltyPointsFieldText,
  customerLoyaltyPointsFieldWhole,
  customerLoyaltyPointsFields,
} from "@erp/core/contracts/customer-loyalty-points";
import { customerLoyaltyPointsInputSchema as schema } from "@erp/core/contracts/customer-loyalty-points-schema";
import { describe, expect, it } from "vitest";
import {
  fa45CustomerLoyaltyPoints,
  fa45FieldErrors,
  fa45RuleBreaks,
  withFa45,
} from "../../src/textbook/fa45-customer-loyalty-points.ts";

const sample = fa45CustomerLoyaltyPoints.inputs;
const codesOf = (input: CustomerLoyaltyPointsInput) => {
  const result = calculate(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
};
const named = fa45FieldErrors.map((error, index) => [`n${index + 1}`, error] as const);

describe("FA-45 fields: n1–n10 and Tab order", () => {
  it.each(named)("%s names its one field and code", (_, { inputs, issues }) => {
    expect(codesOf(inputs)).toEqual(issues);
  });

  it("several problems in Tab order, the whole-set rules unread", () => {
    const input = withFa45({
      priorPointsRevenue: "x",
      expectedTotalRedemption: "1.5",
      pointsRedeemed: "99999999",
      pointValue: "",
      contractPrice: "1e3",
    });
    expect(codesOf(input)).toEqual([
      "contractPrice invalid",
      "pointValue required",
      "pointsRedeemed out_of_range",
      "expectedTotalRedemption invalid",
      "priorPointsRevenue invalid",
    ]);
  });

  it("the eight fields in Tab order, in two groups; three of them whole points", () => {
    expect(customerLoyaltyPointsFieldGroups).toEqual({
      contract: [
        "contractPrice",
        "goodsStandalonePrice",
        "pointsGranted",
        "pointValue",
        "expectedRedemptionRate",
      ],
      redemption: ["pointsRedeemed", "expectedTotalRedemption", "priorPointsRevenue"],
    });
    expect(customerLoyaltyPointsFields.filter(customerLoyaltyPointsFieldWhole)).toEqual([
      "pointsGranted",
      "pointsRedeemed",
      "expectedTotalRedemption",
    ]);
  });
});

describe("FA-45 fields: bounds and spellings", () => {
  const amount = ["0.01", "999999999.99", "1000000000.00"] as const;
  const points = ["1", "9999999", "10000000"] as const;
  const bounds: [CustomerLoyaltyPointsField, string, string, string, string][] = [
    ["contractPrice", ...amount, "0.00"],
    ["goodsStandalonePrice", ...amount, "0"],
    ["pointsGranted", ...points, "0"],
    ["pointValue", "0.01", "99.99", "100.00", "0.00"],
    ["expectedRedemptionRate", "0.01", "100.00", "100.01", "0"],
    ["pointsRedeemed", "0", "9999999", "10000000", "-1"],
    ["expectedTotalRedemption", ...points, "0"],
    ["priorPointsRevenue", "0.00", "999999999.99", "1000000000.00", "-0.01"],
  ];
  it.each(bounds)(
    "%s: %s to %s inclusive, %s and %s refused",
    (field, lower, upper, over, under) => {
      expect(customerLoyaltyPointsFieldRange(field)).toEqual([lower, upper]);
      expect(issueOf(field, lower)).toBeUndefined();
      expect(issueOf(field, upper)).toBeUndefined();
      expect(issueOf(field, over)).toBe("out_of_range");
      expect(issueOf(field, under)).not.toBeUndefined();
    },
  );

  it.each([
    ["contractPrice", "", "required"],
    ["contractPrice", "   ", "required"],
    ["contractPrice", undefined, "required"],
    ["contractPrice", "-0", "invalid"],
    ["contractPrice", "1e3", "invalid"],
    ["contractPrice", ".5", "invalid"],
    ["contractPrice", "5.", "invalid"],
    ["contractPrice", "1,000", "invalid"],
    ["contractPrice", "+1", "invalid"],
    ["contractPrice", "1.001", "invalid"],
    ["expectedRedemptionRate", "95%", "invalid"],
    ["pointsGranted", "5.0", "invalid"],
    ["pointsRedeemed", "10000.5", "invalid"],
  ] as const)("%s %j is %s", (field, value, code) => {
    expect(issueOf(field, value)).toBe(code);
  });

  it("20 characters pass after trimming; 21 do not", () => {
    const twenty = `${"0".repeat(CUSTOMER_LOYALTY_POINTS_MAX_TEXT - 3)}1.5`;
    expect(twenty).toHaveLength(20);
    expect(issueOf("contractPrice", `  ${twenty}  `)).toBeUndefined();
    expect(issueOf("contractPrice", `0${twenty}`)).toBe("invalid");
  });

  it.each([
    ["contractPrice", " 0100000.5 ", "100000.50"],
    ["contractPrice", "100000", "100000.00"],
    ["priorPointsRevenue", "0", "0.00"],
    ["pointsGranted", " 010000 ", "10000"],
  ] as const)("%s %j echoes as %s", (field, value, text) => {
    expect(customerLoyaltyPointsFieldText(field, value)).toBe(text);
  });

  it("spellings of one input calculate alike", () => {
    const spelt = withFa45({
      contractPrice: " 100000 ",
      pointsGranted: "010000",
      expectedRedemptionRate: "95.0",
    });
    expect(calculate(spelt)).toEqual(calculate(sample));
  });
});

describe("FA-45 wire schema", () => {
  const messages = (value: unknown) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`);
  };

  it("accepts the sample and its spellings", () => {
    expect(messages(sample)).toEqual([]);
    expect(messages(withFa45({ contractPrice: " 0100000.5 ", pointsGranted: " 010000 " }))).toEqual(
      [],
    );
  });

  it.each(named)("%s: the same issue on the wire", (_, { inputs, issues }) => {
    expect(messages(inputs)).toEqual(issues);
  });

  it("the whole-set rules are not the schema's", () => {
    for (const { inputs } of fa45RuleBreaks) expect(messages(inputs)).toEqual([]);
  });

  it("exactly the eight text keys: none missing, none extra, none a number", () => {
    const { priorPointsRevenue: _, ...missing } = sample;
    expect(schema.safeParse(missing).success).toBe(false);
    expect(schema.safeParse({ ...sample, claims: {} }).success).toBe(false);
    expect(schema.safeParse({ ...sample, pointsGranted: 10000 }).success).toBe(false);
  });
});
