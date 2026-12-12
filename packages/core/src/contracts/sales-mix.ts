import { type SalesMixFigures, type SalesMixUnits, salesMixFigures } from "./sales-mix-calc.ts";
import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";

// FAMA-53 (D1174): MA-22's multi-product cost-volume-profit analysis. A subpath export of its own
// (D814) holding the field rules and the pure calculation: the page calculates in the browser and
// the `salesMix` interpret scope recomputes on the server with the same code. MA-15's amount rule
// (`jobCostingFieldIssue`, D1095) is called, never copied. The wire schema is sales-mix-schema.ts,
// the exact calculation -calc.ts and the claim gate -claims.ts. Products have no names: they are
// numbered from 1.

export const MIN_PRODUCTS = 2;
export const MAX_PRODUCTS = 6;

/** One product: its unit price p, unit variable cost v (yuan) and its count m in one mix unit. */
export interface SalesMixProduct {
  readonly price: string;
  readonly variableCost: string;
  readonly mix: string;
}
/** The products, the shared fixed costs F and the target profit T, null when none is entered. */
export interface SalesMixInput {
  readonly products: readonly SalesMixProduct[];
  readonly fixedCosts: string;
  readonly targetProfit: string | null;
}

export type SalesMixFieldCode = "required" | "invalid" | "out_of_range";
export type SalesMixPath =
  | readonly ["products"]
  | readonly ["products", number, keyof SalesMixProduct]
  | readonly ["fixedCosts"]
  | readonly ["targetProfit"];
export interface SalesMixIssue {
  readonly path: SalesMixPath;
  readonly code: SalesMixFieldCode;
}

type Code = SalesMixFieldCode | undefined;
const WHOLE = /^(?:0|[1-9]\d*)$/u;
const MAX_MIX = 999n;
/** A unit price or cost is at most 999,999.99 yuan. */
const MAX_UNIT_AMOUNT = 99_999_999n;
const blank = (value: string) => value.trim() === "";

/** An amount of 0.00 to 999,999,999.99 by MA-15's rule. */
function amountIssue(value: string): Code {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  if (code === "invalid_decimal") return "invalid";
  return code ? "out_of_range" : undefined;
}

/** A unit price or cost: MA-15's rule, then at most 999,999.99. */
function unitAmountIssue(value: string): Code {
  const code = amountIssue(value);
  if (code) return code;
  return hundredths(value) > MAX_UNIT_AMOUNT ? "out_of_range" : undefined;
}

/** A whole number of units in one mix unit, 1 to 999. */
function mixIssue(value: string): Code {
  if (blank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  const count = BigInt(value);
  return count < 1n || count > MAX_MIX ? "out_of_range" : undefined;
}

/** No target is no issue; a blank one is sent as null, so blank text here is `invalid`. */
function targetIssue(value: string | null): Code {
  if (value === null) return undefined;
  return blank(value) ? "invalid" : amountIssue(value);
}

const issue = (path: SalesMixPath, code: Code): SalesMixIssue[] => (code ? [{ path, code }] : []);
const countIssue = (count: number): Code =>
  count < MIN_PRODUCTS || count > MAX_PRODUCTS ? "out_of_range" : undefined;

/** Every field's problem, in the order of the form, after the product count's. */
export function salesMixFieldIssues(input: SalesMixInput): SalesMixIssue[] {
  return [
    ...issue(["products"], countIssue(input.products.length)),
    ...input.products.flatMap((product, index) => [
      ...issue(["products", index, "price"], unitAmountIssue(product.price)),
      ...issue(["products", index, "variableCost"], unitAmountIssue(product.variableCost)),
      ...issue(["products", index, "mix"], mixIssue(product.mix)),
    ]),
    ...issue(["fixedCosts"], amountIssue(input.fixedCosts)),
    ...issue(["targetProfit"], targetIssue(input.targetProfit)),
  ];
}

/** The input as cents and whole counts; only for input without field issues. */
export function salesMixUnits(input: SalesMixInput): SalesMixUnits {
  return {
    products: input.products.map((product) => ({
      price: hundredths(product.price),
      variableCost: hundredths(product.variableCost),
      mix: BigInt(product.mix),
    })),
    fixedCosts: hundredths(input.fixedCosts),
    targetProfit: input.targetProfit === null ? null : hundredths(input.targetProfit),
  };
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface SalesMixFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SalesMixIssue[];
}
export type SalesMixResult = SalesMixFigures | SalesMixFieldProblems;

/** MA-22's figures and claims, or the field problems. W ≤ 0 is a result, not an issue. */
export function calculateSalesMix(input: SalesMixInput): SalesMixResult {
  const issues = salesMixFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return salesMixFigures(salesMixUnits(input));
}

export type { SalesMixFigures, SalesMixVolume, SalesMixUnits } from "./sales-mix-calc.ts";
export {
  type ClaimFigures,
  type ClaimLanguage,
  salesMixClaimFigures,
  salesMixClaimText,
} from "./sales-mix-claim-text.ts";
export { type SalesMixClaims, salesMixClaimValues } from "./sales-mix-claims.ts";
