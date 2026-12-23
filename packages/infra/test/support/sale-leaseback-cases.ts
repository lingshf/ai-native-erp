import type { SaleLeasebackInput } from "@erp/core/application";
import { withFa43 } from "../../../core/test/support/sale-leaseback-sample.ts";

// FAMA-88 (D1336): FA-43's fixed cases as the infra tests type them, from the task book's 对照用例
// and 字段错误用例 tables (numbers from recompute-fama88.out.txt). The sample itself is the core
// tests' `fa43Sample`; each case here changes only the fields the table names.
export { fa43Sample, withFa43 } from "../../../core/test/support/sale-leaseback-sample.ts";

type Pricing = "aboveFair" | "belowFair" | "atFair" | "notSale";
type GainShare = "mostRecognized" | "mostDeferred" | "even" | "notSale";
export interface SaleLeasebackCase {
  readonly input: SaleLeasebackInput;
  readonly claims: readonly [Pricing, GainShare];
}
const legal = (
  change: Partial<SaleLeasebackInput>,
  pricing: Pricing,
  gainShare: GainShare,
): SaleLeasebackCase => ({ input: withFa43(change), claims: [pricing, gainShare] });

const BELOW = { price: "4600000.00" };
const AT = { price: "5000000.00" };
const ONE_YEAR = { term: "1" };
const WIDEST = "999999999.99";

/** The sample's claims, then a–k, r1′, r2′, r3″, r3s and w: all ten claim combinations. */
export const fa43SampleClaims = ["aboveFair", "mostDeferred"] as const;
export const fa43Cases = {
  a: legal({ annualRent: "200000.00" }, "aboveFair", "mostRecognized"),
  b: legal({ ...ONE_YEAR, annualRent: "3045000.00" }, "aboveFair", "even"),
  c: legal(BELOW, "belowFair", "mostDeferred"),
  d: legal({ ...BELOW, annualRent: "200000.00" }, "belowFair", "mostRecognized"),
  e: legal({ ...BELOW, ...ONE_YEAR, annualRent: "2205000.00" }, "belowFair", "even"),
  f: legal(AT, "atFair", "mostDeferred"),
  g: legal({ ...AT, annualRent: "200000.00" }, "atFair", "mostRecognized"),
  h: legal({ ...AT, ...ONE_YEAR, annualRent: "2625000.00" }, "atFair", "even"),
  i: legal({ transfer: "notSale" }, "notSale", "notSale"),
  j: legal({ carryingAmount: "0.00" }, "aboveFair", "mostDeferred"),
  k: legal(
    {
      carryingAmount: "0.01",
      fairValue: "1000000.00",
      price: "1000000.00",
      ...ONE_YEAR,
      annualRent: "525000.00",
    },
    "atFair",
    "even",
  ),
  "r1′": legal({ fairValue: "3000000.00" }, "aboveFair", "mostRecognized"),
  "r2′": legal(
    { ...ONE_YEAR, annualRent: "1050000.00", price: "5999999.99" },
    "aboveFair",
    "mostRecognized",
  ),
  "r3″": legal({ ...ONE_YEAR, annualRent: "5669999.99" }, "aboveFair", "mostDeferred"),
  r3s: legal({ transfer: "notSale", annualRent: "750000.00" }, "notSale", "notSale"),
  w: legal(
    {
      carryingAmount: WIDEST,
      fairValue: WIDEST,
      price: WIDEST,
      annualRent: WIDEST,
      ...ONE_YEAR,
      discountRate: "0.01",
    },
    "atFair",
    "mostDeferred",
  ),
} as const satisfies Record<string, SaleLeasebackCase>;

/** The whole-set rules: each answered 200 with `invalid`, never asked of the model. */
export const fa43RuleBreaks = {
  r1: { input: withFa43({ fairValue: "2999999.99" }), code: "fair_value_below_carrying" },
  r1s: {
    input: withFa43({ transfer: "notSale", fairValue: "2999999.99" }),
    code: "fair_value_below_carrying",
  },
  r2: {
    input: withFa43({ ...ONE_YEAR, annualRent: "1050000.00", price: "6000000.00" }),
    code: "leaseback_not_positive",
  },
  r3: { input: withFa43({ annualRent: "750000.00" }), code: "leaseback_whole_asset" },
  "r3′": {
    input: withFa43({ ...ONE_YEAR, annualRent: "5670000.00" }),
    code: "leaseback_whole_asset",
  },
  r13: {
    input: withFa43({ fairValue: "2999999.99", annualRent: "750000.00" }),
    code: "fair_value_below_carrying",
  },
} as const;

/** n1–n8: each a field issue the schema refuses (400, no model call). */
export const fa43FieldErrors = {
  n1: { input: withFa43({ term: "0" }), field: "term", code: "out_of_range" },
  n2: { input: withFa43({ term: "2.5" }), field: "term", code: "invalid" },
  n3: { input: withFa43({ discountRate: "0" }), field: "discountRate", code: "out_of_range" },
  n4: { input: withFa43({ discountRate: "100.00" }), field: "discountRate", code: "out_of_range" },
  n5: { input: withFa43({ carryingAmount: "-0" }), field: "carryingAmount", code: "invalid" },
  n6: { input: withFa43({ price: "5,400,000" }), field: "price", code: "invalid" },
  n7: { input: withFa43({ annualRent: "" }), field: "annualRent", code: "required" },
  n8: {
    input: withFa43({ fairValue: "000000000005000000.00" }),
    field: "fairValue",
    code: "invalid",
  },
} as const;

/** n8's 20-character twin and n9's padded rent: both accepted, the sample's own figures. */
export const fa43FieldAccepted = {
  "n8 at 20": withFa43({ fairValue: "00000000005000000.00" }),
  n9: withFa43({ annualRent: " 480000.00 " }),
};
