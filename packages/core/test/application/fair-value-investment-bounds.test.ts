// FAMA-35 (D1068) AC 2: every field's last accepted value N and first refused value N + 1, in the
// calculation and the wire schema alike, plus the shapes the schema alone refuses.
import { describe, expect, it } from "vitest";
import {
  calculateFairValueInvestment,
  type FairValueInvestmentInputs,
} from "@erp/core/contracts/fair-value-investment";
import { fairValueInvestmentInputSchema } from "@erp/core/contracts/fair-value-investment-schema";
import { fa17FairValueInvestment as fa17 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const amountBounds = (["transactionCosts", "dividends", "disposalPrice"] as const).flatMap(
  (field) => [
    [`${field} low`, { [field]: "0.00" }, { [field]: "-0.01" }, [field], "too_small"],
    [`${field} high`, { [field]: MAX }, { [field]: OVER }, [field], "too_large"],
    [`${field} places`, { [field]: "1.25" }, { [field]: "1.255" }, [field], "invalid_decimal"],
  ],
);
const bounds = [
  [
    "purchasePrice low",
    { purchasePrice: "0.01" },
    { purchasePrice: "0.00" },
    ["purchasePrice"],
    "too_small",
  ],
  [
    "purchasePrice high",
    { purchasePrice: MAX },
    { purchasePrice: OVER },
    ["purchasePrice"],
    "too_large",
  ],
  ...amountBounds,
  [
    "fair value low",
    { fairValues: ["0.00", "1.00"] },
    { fairValues: ["1.00", "-0.01"] },
    ["fairValues", 1],
    "too_small",
  ],
  [
    "fair value high",
    { fairValues: [MAX] },
    { fairValues: [OVER] },
    ["fairValues", 0],
    "too_large",
  ],
  [
    "fair value count",
    { fairValues: Array(59).fill("1.00") },
    { fairValues: Array(60).fill("1.00") },
    ["fairValues"],
    "count_mismatch",
  ],
] as [
  string,
  Partial<FairValueInvestmentInputs>,
  Partial<FairValueInvestmentInputs>,
  (string | number)[],
  string,
][];

describe("FA-17 field bounds (unit layer)", () => {
  it.each(bounds)("%s", (_, last, next, path, code) => {
    expect(calculateFairValueInvestment({ ...fa17.inputs, ...last })).not.toHaveProperty("status");
    const refused = { ...fa17.inputs, ...next };
    expect(calculateFairValueInvestment(refused)).toEqual({
      status: "fieldIssues",
      issues: [{ path, code }],
    });
    const parsed = fairValueInvestmentInputSchema.safeParse(refused);
    expect(parsed.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
      [path, code],
    ]);
  });

  it("reports every problem in the order of the form", () => {
    const inputs = {
      purchasePrice: "x",
      transactionCosts: "-1",
      fairValues: ["1.00", "y"],
      dividends: OVER,
      disposalPrice: "1.001",
    };
    expect(calculateFairValueInvestment(inputs)).toEqual({
      status: "fieldIssues",
      issues: [
        { path: ["purchasePrice"], code: "invalid_decimal" },
        { path: ["transactionCosts"], code: "too_small" },
        { path: ["fairValues", 1], code: "invalid_decimal" },
        { path: ["dividends"], code: "too_large" },
        { path: ["disposalPrice"], code: "invalid_decimal" },
      ],
    });
  });

  it("refuses fair values that are not a list, a sent result, a missing field and an extra one", () => {
    const notList = { ...fa17.inputs, fairValues: "1.00" } as unknown as FairValueInvestmentInputs;
    expect(calculateFairValueInvestment(notList)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["fairValues"], code: "count_mismatch" }],
    });
    const { disposalPrice: _, ...noPrice } = fa17.inputs;
    for (const inputs of [
      noPrice,
      notList,
      { ...fa17.inputs, result: fa17.expected },
      { ...fa17.inputs, note: "x" },
    ])
      expect(fairValueInvestmentInputSchema.safeParse(inputs).success).toBe(false);
    expect(fairValueInvestmentInputSchema.safeParse(fa17.inputs).success).toBe(true);
    expect(
      fairValueInvestmentInputSchema.safeParse({ ...fa17.inputs, fairValues: [] }).success,
    ).toBe(true);
  });
});
