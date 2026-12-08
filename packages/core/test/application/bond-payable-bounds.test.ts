// FAMA-37 (D1077, D900) unit layer of the three-layer bounds: each of the seven fields' last
// accepted value (N) and first refused value (N+1), and the conversion period at the number of
// periods and one after it. The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  bondPayableLimits,
  type BondPayableInputs,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";
import { bondPayableInputSchema } from "@erp/core/contracts/bond-payable-schema";
import { fa19BondPayable as fa19 } from "@erp/core/textbook";

const MAX = "999999999.99";
const OVER = "1000000000.00";
const LONG = "1".repeat(41);
type Change = Partial<BondPayableInputs>;
/** Every amount at its widest with no coupon: the split holds at the top of each money field. */
const wide = {
  faceValue: MAX,
  couponRatePercent: "0.00",
  periods: "60",
  marketRatePercent: "20.00",
  proceeds: MAX,
  conversionPeriod: "60",
  shareCapital: MAX,
};
/** [what, last accepted change, first refused change, the refused field, its code]. */
const bondPayableBounds: readonly (readonly [
  string,
  Change,
  Change,
  keyof BondPayableInputs,
  string,
])[] = [
  ["face low", { faceValue: "100000.00" }, { faceValue: "0.00" }, "faceValue", "too_small"],
  ["face high", wide, { ...wide, faceValue: OVER }, "faceValue", "too_large"],
  [
    "face places",
    { faceValue: "100000.01" },
    { faceValue: "100000.001" },
    "faceValue",
    "invalid_decimal",
  ],
  [
    "coupon low",
    { couponRatePercent: "0.00" },
    { couponRatePercent: "-0.01" },
    "couponRatePercent",
    "too_small",
  ],
  [
    "coupon high",
    { couponRatePercent: "20.00", proceeds: "200000.00" },
    { couponRatePercent: "20.01", proceeds: "200000.00" },
    "couponRatePercent",
    "too_large",
  ],
  [
    "periods low",
    { periods: "1", conversionPeriod: "1" },
    { periods: "0", conversionPeriod: "1" },
    "periods",
    "too_small",
  ],
  ["periods high", { periods: "60" }, { periods: "61" }, "periods", "too_large"],
  ["periods integer", {}, { periods: "2.5" }, "periods", "invalid_integer"],
  [
    "market low",
    { marketRatePercent: "0.01", proceeds: "120000.00" },
    { marketRatePercent: "0.00" },
    "marketRatePercent",
    "too_small",
  ],
  [
    "market high",
    { marketRatePercent: "20.00" },
    { marketRatePercent: "20.01" },
    "marketRatePercent",
    "too_large",
  ],
  ["proceeds low", fa19.inputs, { proceeds: "0.00" }, "proceeds", "too_small"],
  ["proceeds high", wide, { ...wide, proceeds: OVER }, "proceeds", "too_large"],
  [
    "conversion low",
    { conversionPeriod: "1" },
    { conversionPeriod: "0" },
    "conversionPeriod",
    "too_small",
  ],
  [
    "conversion at periods",
    { conversionPeriod: "5" },
    { conversionPeriod: "6" },
    "conversionPeriod",
    "too_large",
  ],
  ["conversion at 60", wide, { ...wide, conversionPeriod: "61" }, "conversionPeriod", "too_large"],
  ["share low", { shareCapital: "0.01" }, { shareCapital: "0.00" }, "shareCapital", "too_small"],
  ["share high", wide, { ...wide, shareCapital: OVER }, "shareCapital", "too_large"],
  [
    "share places",
    { shareCapital: "10000.01" },
    { shareCapital: "10000.011" },
    "shareCapital",
    "invalid_decimal",
  ],
];

describe("FA-19 field bounds (unit layer)", () => {
  it.each(bondPayableBounds)("%s", (_, last, next, field, code) => {
    expect(calculateBondPayable({ ...fa19.inputs, ...last }).status).toBe("ok");
    const refused = { ...fa19.inputs, ...next };
    expect(calculateBondPayable(refused)).toEqual({
      status: "fieldIssues",
      issues: [{ path: [field], code }],
    });
    const parsed = bondPayableInputSchema.safeParse(refused);
    expect(parsed.error?.issues.map((issue) => [issue.path, issue.message])).toEqual([
      [[field], code],
    ]);
  });

  it("an invalid number of periods judges the conversion period against 60", () => {
    expect(calculateBondPayable({ ...fa19.inputs, periods: "x", conversionPeriod: "60" })).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["periods"], code: "invalid_integer" }],
    });
    expect(calculateBondPayable({ ...fa19.inputs, periods: "x", conversionPeriod: "61" })).toEqual({
      status: "fieldIssues",
      issues: [
        { path: ["periods"], code: "invalid_integer" },
        { path: ["conversionPeriod"], code: "too_large" },
      ],
    });
  });

  it("the page's limits: the market rate from 0.01, the conversion period up to the periods", () => {
    expect(bondPayableLimits("marketRatePercent", "5")).toMatchObject({
      min: "0.01",
      max: "20.00",
    });
    expect(bondPayableLimits("conversionPeriod", "5")).toMatchObject({ min: "1", max: "5" });
    expect(bondPayableLimits("conversionPeriod", "x")).toMatchObject({ max: "60" });
    expect(bondPayableLimits("shareCapital", "5")).toMatchObject({ min: "0.01", max: MAX });
  });

  it("refuses 41 characters, a sent result, a missing field and an extra one", () => {
    const { proceeds: _, ...noProceeds } = fa19.inputs;
    for (const inputs of [
      { ...fa19.inputs, faceValue: LONG },
      noProceeds,
      { ...fa19.inputs, result: fa19.expected },
      { ...fa19.inputs, note: "x" },
    ])
      expect(bondPayableInputSchema.safeParse(inputs).success).toBe(false);
    expect(bondPayableInputSchema.safeParse(fa19.inputs).success).toBe(true);
  });
});
