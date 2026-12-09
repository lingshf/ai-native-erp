// FAMA-39 (D1090, D900) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1), and both cross-field rules at their edge. The component and HTTP
// layers assert the same edges.
import { describe, expect, it } from "vitest";
import {
  calculateVariableCosting,
  type VariableCostingField,
  variableCostingLimits,
} from "@erp/core/contracts/variable-costing";
import { variableCostingInputSchema } from "@erp/core/contracts/variable-costing-schema";
import { ma16VariableCosting as ma16 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const UNITS_MAX = "999999999";
const LONG = "1".repeat(41);
type Change = Partial<Record<VariableCostingField, string>>;
type Bound = readonly [string, Change, Change, VariableCostingField, string];

const zeroFromAmounts = [
  "unitVariableProductionCost",
  "fixedManufacturingOverhead",
  "unitVariableSellingAdmin",
  "fixedSellingAdmin",
] as const;
/** The four amounts that may be 0.00: low and high edges, the same rule each. */
const amountBounds = zeroFromAmounts.flatMap((field): Bound[] => [
  [`${field} low`, { [field]: "0.00" }, { [field]: "-0.01" }, field, "too_small"],
  [`${field} high`, { [field]: MAX }, { [field]: OVER }, field, "too_large"],
]);
const oneOld = { beginningUnits: "1" };
/** [what, last accepted change, first refused change, the refused field, its code]. */
const variableCostingBounds: readonly Bound[] = [
  ["price low", { unitPrice: "0.01" }, { unitPrice: "0.00" }, "unitPrice", "too_small"],
  ["price high", { unitPrice: MAX }, { unitPrice: OVER }, "unitPrice", "too_large"],
  ["price places", { unitPrice: "50.01" }, { unitPrice: "50.001" }, "unitPrice", "invalid_decimal"],
  ["price text", { unitPrice: "50" }, { unitPrice: "5,000.00" }, "unitPrice", "invalid_decimal"],
  ["empty price", { unitPrice: "1.00" }, { unitPrice: "" }, "unitPrice", "invalid_decimal"],
  ...amountBounds,
  [
    "old units low",
    { beginningUnits: "0" },
    { beginningUnits: "-1" },
    "beginningUnits",
    "too_small",
  ],
  [
    "old units −0",
    { beginningUnits: "0" },
    { beginningUnits: "-0" },
    "beginningUnits",
    "too_small",
  ],
  [
    "old units high",
    { beginningUnits: UNITS_MAX },
    { beginningUnits: "1000000000" },
    "beginningUnits",
    "too_large",
  ],
  [
    "old units whole",
    { beginningUnits: "1" },
    { beginningUnits: "0.5" },
    "beginningUnits",
    "invalid_integer",
  ],
  [
    "old fixed low",
    { ...oneOld, beginningFixedOverheadPerUnit: "0.00" },
    { ...oneOld, beginningFixedOverheadPerUnit: "-0.01" },
    "beginningFixedOverheadPerUnit",
    "too_small",
  ],
  [
    "old fixed high",
    { ...oneOld, beginningFixedOverheadPerUnit: MAX },
    { ...oneOld, beginningFixedOverheadPerUnit: OVER },
    "beginningFixedOverheadPerUnit",
    "too_large",
  ],
  [
    "old fixed without old units",
    { beginningFixedOverheadPerUnit: "0.00" },
    { beginningFixedOverheadPerUnit: "0.01" },
    "beginningFixedOverheadPerUnit",
    "not_applicable",
  ],
  [
    "production low",
    { productionUnits: "1", salesUnits: "1" },
    { productionUnits: "0" },
    "productionUnits",
    "too_small",
  ],
  [
    "production high",
    { productionUnits: UNITS_MAX },
    { productionUnits: "1000000000" },
    "productionUnits",
    "too_large",
  ],
  ["sales low", { salesUnits: "0" }, { salesUnits: "-1" }, "salesUnits", "too_small"],
  [
    "sales over available",
    { salesUnits: "10000" },
    { salesUnits: "10001" },
    "salesUnits",
    "too_large",
  ],
  [
    "sales high",
    { beginningUnits: UNITS_MAX, productionUnits: UNITS_MAX, salesUnits: UNITS_MAX },
    { beginningUnits: UNITS_MAX, productionUnits: UNITS_MAX, salesUnits: "1000000000" },
    "salesUnits",
    "too_large",
  ],
];

describe("MA-16 field bounds (unit layer)", () => {
  it.each(variableCostingBounds)("%s", (_, last, next, field, code) => {
    expect(calculateVariableCosting({ ...ma16.inputs, ...last }).status).toBe("ok");
    const refused = { ...ma16.inputs, ...next };
    expect(calculateVariableCosting(refused)).toEqual({
      status: "fieldIssues",
      issues: [{ path: [field], code }],
    });
    const parsed = variableCostingInputSchema.safeParse(refused);
    expect(parsed.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
      [[field], code],
    ]);
  });

  it("a malformed field leaves the cross-field rule that reads it unjudged", () => {
    expect(
      calculateVariableCosting({ ...ma16.inputs, beginningUnits: "x", salesUnits: "999999" }),
    ).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["beginningUnits"], code: "invalid_integer" }],
    });
  });

  it("the page's limits: the price from 0.01, other amounts from 0.00, units from 0 or 1", () => {
    expect(variableCostingLimits("unitPrice")).toEqual({ min: "0.01", max: "999,999,999.99" });
    expect(variableCostingLimits("fixedSellingAdmin")).toEqual({
      min: "0.00",
      max: "999,999,999.99",
    });
    expect(variableCostingLimits("salesUnits")).toEqual({ min: "0", max: "999,999,999" });
    expect(variableCostingLimits("productionUnits")).toEqual({ min: "1", max: "999,999,999" });
  });

  it("refuses 41 characters, a sent result, a missing field and an extra one", () => {
    const { salesUnits: _, ...noSales } = ma16.inputs;
    for (const inputs of [
      { ...ma16.inputs, unitPrice: LONG },
      noSales,
      { ...ma16.inputs, result: ma16.expected },
      { ...ma16.inputs, note: "x" },
    ])
      expect(variableCostingInputSchema.safeParse(inputs).success).toBe(false);
    expect(variableCostingInputSchema.safeParse(ma16.inputs).success).toBe(true);
  });
});
