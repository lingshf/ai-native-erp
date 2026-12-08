// FAMA-34 (D1059, D900) unit layer of the three-layer bounds of the three disposal fields: each
// field's last accepted value (N) and first refused value (N+1). FIN-1's five fields keep FAMA-33's
// bounds test. The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import { calculateFvociDebt, type FvociDebtInputs } from "@erp/core/contracts/fvoci-debt";
import { fvociDebtInputSchema } from "@erp/core/contracts/fvoci-debt-schema";
import { fa16FvociDebt as fa16 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
type Change = Partial<FvociDebtInputs>;
/** [what, last accepted change, first refused change, the refused issue's path, its code]. */
const fvociDebtBounds: readonly (readonly [string, Change, Change, (string | number)[], string])[] =
  [
    [
      "disposalPeriod low",
      { disposalPeriod: "1", fairValues: [] },
      { disposalPeriod: "0" },
      ["disposalPeriod"],
      "too_small",
    ],
    [
      "disposalPeriod high",
      { disposalPeriod: "5", fairValues: ["1.00", "2.00", "3.00", "4.00"] },
      { disposalPeriod: "6", fairValues: ["1.00", "2.00", "3.00", "4.00", "5.00"] },
      ["disposalPeriod"],
      "too_large",
    ],
    [
      "disposalPeriod integer",
      {},
      { disposalPeriod: "1.5" },
      ["disposalPeriod"],
      "invalid_integer",
    ],
    ["fairValues count low", {}, { fairValues: ["1050000.00"] }, ["fairValues"], "count_mismatch"],
    [
      "fairValues count high",
      {},
      { fairValues: ["1050000.00", "1100000.00", "1150000.00"] },
      ["fairValues"],
      "count_mismatch",
    ],
    [
      "fairValue low",
      { fairValues: ["0.00", "1.00"] },
      { fairValues: ["1.00", "-0.01"] },
      ["fairValues", 1],
      "too_small",
    ],
    [
      "fairValue high",
      { fairValues: [MAX, MAX] },
      { fairValues: [OVER, MAX] },
      ["fairValues", 0],
      "too_large",
    ],
    [
      "fairValue places",
      { fairValues: ["1.25", "1.00"] },
      { fairValues: ["1.255", "1.00"] },
      ["fairValues", 0],
      "invalid_decimal",
    ],
    [
      "disposalPrice low",
      { disposalPrice: "0.00" },
      { disposalPrice: "-0.01" },
      ["disposalPrice"],
      "too_small",
    ],
    [
      "disposalPrice high",
      { disposalPrice: MAX },
      { disposalPrice: OVER },
      ["disposalPrice"],
      "too_large",
    ],
    [
      "disposalPrice places",
      { disposalPrice: "1.25" },
      { disposalPrice: "1.255" },
      ["disposalPrice"],
      "invalid_decimal",
    ],
  ];

describe("FA-16 disposal field bounds (unit layer)", () => {
  it.each(fvociDebtBounds)("%s", (_, last, next, path, code) => {
    expect(calculateFvociDebt({ ...fa16.inputs, ...last }).status).toBe("ok");
    const refused = { ...fa16.inputs, ...next };
    expect(calculateFvociDebt(refused)).toEqual({
      status: "fieldIssues",
      issues: [{ path, code }],
    });
    const parsed = fvociDebtInputSchema.safeParse(refused);
    expect(parsed.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
      [path, code],
    ]);
  });

  it("an invalid `periods` is the only problem; the disposal period is not judged against it", () => {
    expect(calculateFvociDebt({ ...fa16.inputs, periods: "0" })).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["periods"], code: "too_small" }],
    });
  });

  it("an invalid disposal period leaves the count unjudged but still checks every item", () => {
    expect(calculateFvociDebt({ ...fa16.inputs, disposalPeriod: "x", fairValues: ["-1"] })).toEqual(
      {
        status: "fieldIssues",
        issues: [
          { path: ["disposalPeriod"], code: "invalid_integer" },
          { path: ["fairValues", 0], code: "too_small" },
        ],
      },
    );
  });

  it("refuses fair values that are not a list, a sent result, a missing field and an extra one", () => {
    const notList = { ...fa16.inputs, fairValues: "1050000.00" } as unknown as FvociDebtInputs;
    expect(calculateFvociDebt(notList)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["fairValues"], code: "count_mismatch" }],
    });
    const { disposalPrice: _, ...noPrice } = fa16.inputs;
    for (const inputs of [
      noPrice,
      notList,
      { ...fa16.inputs, result: fa16.expected },
      { ...fa16.inputs, note: "x" },
      { ...fa16.inputs, disposalPeriod: "60", fairValues: Array(60).fill("1.00") },
    ])
      expect(fvociDebtInputSchema.safeParse(inputs).success).toBe(false);
    expect(fvociDebtInputSchema.safeParse(fa16.inputs).success).toBe(true);
  });
});
