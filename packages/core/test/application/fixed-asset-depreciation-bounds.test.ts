// FAMA-38 (D1086, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1), and the residual value at the cost less 0.01 and at the cost. The
// component and HTTP layers assert the same edges.
import { describe, expect, it } from "vitest";
import {
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationInputs,
  fixedAssetDepreciationLimits,
} from "@erp/core/contracts/fixed-asset-depreciation";
import { fixedAssetDepreciationInputSchema } from "@erp/core/contracts/fixed-asset-depreciation-schema";
import { fa20FixedAssetDepreciation as fa20 } from "@erp/core/textbook";

const MAX = "999999999.99";
const LONG = "1".repeat(41);
type Change = Partial<Record<keyof FixedAssetDepreciationInputs, string>>;
/** [what, last accepted change, first refused change, the refused field, its code]. */
const depreciationBounds: readonly (readonly [
  string,
  Change,
  Change,
  keyof FixedAssetDepreciationInputs,
  string,
])[] = [
  ["cost low", { cost: "0.01", residualValue: "0.00" }, { cost: "0.00" }, "cost", "too_small"],
  ["cost high", { cost: MAX }, { cost: "1000000000.00" }, "cost", "too_large"],
  ["cost places", { cost: "100000.01" }, { cost: "100000.001" }, "cost", "invalid_decimal"],
  ["cost text", { cost: "100000" }, { cost: "100,000.00" }, "cost", "invalid_decimal"],
  [
    "residual low",
    { residualValue: "0.00" },
    { residualValue: "-0.01" },
    "residualValue",
    "too_small",
  ],
  [
    "residual below cost",
    { residualValue: "99999.99" },
    { residualValue: "100000.00" },
    "residualValue",
    "too_large",
  ],
  [
    "residual places",
    { residualValue: "4000.01" },
    { residualValue: "4000.001" },
    "residualValue",
    "invalid_decimal",
  ],
  ["years low", { usefulLifeYears: "1" }, { usefulLifeYears: "0" }, "usefulLifeYears", "too_small"],
  [
    "years high",
    { usefulLifeYears: "50" },
    { usefulLifeYears: "51" },
    "usefulLifeYears",
    "too_large",
  ],
  [
    "years whole",
    { usefulLifeYears: "5" },
    { usefulLifeYears: "5.5" },
    "usefulLifeYears",
    "invalid_integer",
  ],
  ["method", { method: "sumOfYears" }, { method: "unitsOfProduction" }, "method", "invalid_method"],
  ["empty cost", { cost: "1.00", residualValue: "0.00" }, { cost: "" }, "cost", "invalid_decimal"],
];

describe("FA-20 field bounds (unit layer)", () => {
  it.each(depreciationBounds)("%s", (_, last, next, field, code) => {
    expect(calculateFixedAssetDepreciation({ ...fa20.inputs, ...last }).status).toBe("ok");
    const refused = { ...fa20.inputs, ...next };
    expect(calculateFixedAssetDepreciation(refused)).toEqual({
      status: "fieldIssues",
      issues: [{ path: [field], code }],
    });
    const parsed = fixedAssetDepreciationInputSchema.safeParse(refused);
    expect(parsed.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
      [[field], code],
    ]);
  });

  it("a malformed cost leaves the residual value judged on its own", () => {
    expect(
      calculateFixedAssetDepreciation({ ...fa20.inputs, cost: "x", residualValue: "999.00" }),
    ).toEqual({ status: "fieldIssues", issues: [{ path: ["cost"], code: "invalid_decimal" }] });
  });

  it("the page's limits: the cost from 0.01, the residual from 0.00, 1 to 50 years", () => {
    expect(fixedAssetDepreciationLimits("cost")).toEqual({ min: "0.01", max: MAX });
    expect(fixedAssetDepreciationLimits("residualValue")).toEqual({ min: "0.00", max: MAX });
    expect(fixedAssetDepreciationLimits("usefulLifeYears")).toEqual({ min: "1", max: "50" });
  });

  it("refuses 41 characters, a sent result, a missing field and an extra one", () => {
    const { method: _, ...noMethod } = fa20.inputs;
    for (const inputs of [
      { ...fa20.inputs, cost: LONG },
      noMethod,
      { ...fa20.inputs, result: fa20.expected },
      { ...fa20.inputs, note: "x" },
    ])
      expect(fixedAssetDepreciationInputSchema.safeParse(inputs).success).toBe(false);
    expect(fixedAssetDepreciationInputSchema.safeParse(fa20.inputs).success).toBe(true);
  });
});
