// FAMA-36 (D1070, D900) unit layer of the three-layer bounds of the assessments: each limit's last
// accepted value (N) and first refused value (N+1). FIN-1's five fields keep FAMA-33's bounds test.
// The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  calculateExpectedCreditLoss,
  type ExpectedCreditLossInputs,
} from "@erp/core/contracts/expected-credit-loss";
import { expectedCreditLossInputSchema } from "@erp/core/contracts/expected-credit-loss-schema";
import { fa18ExpectedCreditLoss as fa18 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const one = (stage: string, expectedLoss: string) => [{ stage, expectedLoss }];
const times = (count: number) =>
  Array.from({ length: count }, () => ({ stage: "1", expectedLoss: "0.00" }));
/** At par 999,999,999.99 with no coupon: every period's carrying amount is the face value. */
const flat = {
  ...fa18.inputs,
  faceValue: MAX,
  couponRatePercent: "0.00",
  price: MAX,
  transactionCosts: "0.00",
};
type Change = Partial<ExpectedCreditLossInputs>;
/** [what, last accepted change, first refused change, the refused issue's path, its code]. */
const expectedCreditLossBounds: readonly (readonly [
  string,
  Change,
  Change,
  (string | number)[],
  string,
])[] = [
  ["count low", { assessments: times(1) }, { assessments: [] }, ["assessments"], "count_mismatch"],
  [
    "count n − 1",
    { assessments: times(4) },
    { assessments: times(5) },
    ["assessments"],
    "count_mismatch",
  ],
  [
    "count 59",
    { periods: "60", assessments: times(59) },
    { periods: "60", assessments: times(60) },
    ["assessments"],
    "count_mismatch",
  ],
  [
    "stage low",
    { assessments: one("1", "0.00") },
    { assessments: one("0", "0.00") },
    ["assessments", 0, "stage"],
    "too_small",
  ],
  [
    "stage high",
    { assessments: one("3", "0.00") },
    { assessments: one("4", "0.00") },
    ["assessments", 0, "stage"],
    "too_large",
  ],
  [
    "stage integer",
    {},
    { assessments: one("1.5", "0.00") },
    ["assessments", 0, "stage"],
    "invalid_integer",
  ],
  [
    "loss low",
    { assessments: one("1", "0.00") },
    { assessments: one("1", "-0.01") },
    ["assessments", 0, "expectedLoss"],
    "too_small",
  ],
  [
    "loss places",
    { assessments: one("1", "1.25") },
    { assessments: one("1", "1.255") },
    ["assessments", 0, "expectedLoss"],
    "invalid_decimal",
  ],
  [
    "loss high",
    { ...flat, assessments: one("1", MAX) },
    { ...flat, assessments: one("1", OVER) },
    ["assessments", 0, "expectedLoss"],
    "too_large",
  ],
  [
    "loss at carrying amount",
    { assessments: one("1", "1040953.19") },
    { assessments: one("1", "1040953.20") },
    ["assessments", 0, "expectedLoss"],
    "too_large",
  ],
];

describe("FA-18 assessment bounds (unit layer)", () => {
  it.each(expectedCreditLossBounds)("%s", (_, last, next, path, code) => {
    expect(calculateExpectedCreditLoss({ ...fa18.inputs, ...last }).status).toBe("ok");
    const refused = { ...fa18.inputs, ...next };
    expect(calculateExpectedCreditLoss(refused)).toMatchObject({
      status: "fieldIssues",
      issues: [{ path, code }],
    });
    const parsed = expectedCreditLossInputSchema.safeParse(refused);
    expect(parsed.success).toBe(false);
    if (next.assessments?.length !== 60)
      expect(parsed.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
        [path, code],
      ]);
  });

  it("an invalid `periods` judges the count against 59 and still checks every item", () => {
    const inputs = { ...fa18.inputs, periods: "0", assessments: one("x", "-1") };
    expect(calculateExpectedCreditLoss(inputs)).toEqual({
      status: "fieldIssues",
      issues: [
        { path: ["periods"], code: "too_small" },
        { path: ["assessments", 0, "stage"], code: "invalid_integer" },
        { path: ["assessments", 0, "expectedLoss"], code: "too_small" },
      ],
    });
    const many = { ...fa18.inputs, periods: "x", assessments: times(60) };
    expect(calculateExpectedCreditLoss(many)).toMatchObject({
      issues: [{ path: ["periods"] }, { path: ["assessments"], code: "count_mismatch" }],
    });
  });

  it("the carrying-amount cap waits for every other field and for an effective rate", () => {
    const capped = one("1", "1040953.20");
    expect(
      calculateExpectedCreditLoss({ ...fa18.inputs, price: "x", assessments: capped }),
    ).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["price"], code: "invalid_decimal" }],
    });
  });

  it("refuses assessments that are not a list, a sent result, a missing field and an extra one", () => {
    const notList = { ...fa18.inputs, assessments: "1" } as unknown as ExpectedCreditLossInputs;
    expect(calculateExpectedCreditLoss(notList)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["assessments"], code: "count_mismatch" }],
    });
    const { price: _, ...noPrice } = fa18.inputs;
    for (const inputs of [
      noPrice,
      notList,
      { ...fa18.inputs, result: fa18.expected },
      { ...fa18.inputs, note: "x" },
      { ...fa18.inputs, assessments: [{ stage: "1", expectedLoss: "0.00", note: "x" }] },
    ])
      expect(expectedCreditLossInputSchema.safeParse(inputs).success).toBe(false);
    expect(expectedCreditLossInputSchema.safeParse(fa18.inputs).success).toBe(true);
  });
});
