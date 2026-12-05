import { z } from "zod";
import { fixed, roundedUnits } from "./capital-budgeting-exact.ts";

// FAMA-14 (D922): financial statement analysis (FA-5). A subpath export of its own (D814): the
// ledger reports page calculates in the browser from the balance sheet response, and the
// `statements` interpret scope recomputes on the server with the same code (D903 ① precedent).
// Every amount is an exact rational of minor units; only the display strings are rounded, each
// once, half away from zero (D904 ①).

/** One report group as the report carries it, in minor units, positive on its normal side. */
export interface RatioGroup {
  readonly reportGroup: string;
  readonly category: string;
  readonly opening: number;
  readonly activity: number;
  readonly closing: number;
}
export interface RatioInputs {
  readonly groups: readonly RatioGroup[];
  /** This month's revenue and profit (`income.month`), in minor units. */
  readonly revenue: number;
  readonly profit: number;
  /** The company's decimal places. */
  readonly scale: number;
}

export const ratioKeys = [
  "currentRatio",
  "quickRatio",
  "debtRatio",
  "grossMargin",
  "netMargin",
  "returnOnAssets",
  "returnOnEquity",
  "inventoryTurnover",
  "receivablesTurnover",
  "assetTurnover",
  "equityMultiplier",
] as const;
export type RatioKey = (typeof ratioKeys)[number];
export const dupontFactors = ["netMargin", "assetTurnover", "equityMultiplier"] as const;
export type DupontFactor = (typeof dupontFactors)[number];

/** An exact rational p ÷ q with q > 0. */
export interface Exact {
  readonly numerator: bigint;
  readonly denominator: bigint;
}
export type RatioValue = {
  readonly status: "value";
  readonly exact: Exact;
  /** Display layer: the amounts, at the company's places without separators, and the result. */
  readonly numerator: string;
  readonly denominator: string;
  readonly display: string;
};
export type RatioNotApplicable = {
  readonly status: "notApplicable";
  readonly reason: "nonPositiveDenominator";
};
export type Ratio = RatioValue | RatioNotApplicable;
export type Dupont =
  | {
      readonly status: "value";
      /** The exact product of the three factors, which equals return on equity's exact value. */
      readonly exact: Exact;
      readonly netMargin: string;
      readonly assetTurnover: string;
      readonly equityMultiplier: string;
      readonly product: string;
    }
  | {
      readonly status: "notApplicable";
      readonly reason: "factorNotApplicable";
      readonly factors: readonly DupontFactor[];
    };
export type FinancialRatios = Readonly<Record<RatioKey, Ratio>> & { readonly dupont: Dupont };

const q = (numerator: bigint, denominator = 1n): Exact => ({ numerator, denominator });
const half = (sum: bigint) => q(sum, 2n);

/** Percent ratios show ×100 with "%"; the rest are plain multiples. */
const percent = new Set<RatioKey>([
  "debtRatio",
  "grossMargin",
  "netMargin",
  "returnOnAssets",
  "returnOnEquity",
]);

function measures({ groups, revenue, profit }: RatioInputs) {
  const total = (pick: (group: RatioGroup) => boolean, side: "opening" | "closing" | "activity") =>
    groups.filter(pick).reduce((sum, group) => sum + BigInt(group[side]), 0n);
  const named = (name: string) => (group: RatioGroup) => group.reportGroup === name;
  const isAsset = (group: RatioGroup) => group.category === "ASSET";
  const isLiability = (group: RatioGroup) => group.category === "LIABILITY";
  const [assets, liabilities] = [total(isAsset, "closing"), total(isLiability, "closing")];
  const openingEquity = total(isAsset, "opening") - total(isLiability, "opening");
  const average = (name: string) =>
    half(total(named(name), "opening") + total(named(name), "closing"));
  const sales = total(named("sales"), "activity");
  return {
    currentAssets: q(assets - total(named("fixedAssets"), "closing")),
    quickAssets: q(total(named("cash"), "closing") + total(named("receivables"), "closing")),
    // Teaching simplification (D922 ③): the chart has no long-term liabilities.
    currentLiabilities: q(liabilities),
    liabilities: q(liabilities),
    assets: q(assets),
    sales: q(sales),
    grossProfit: q(sales - total(named("costOfSales"), "activity")),
    costOfSales: q(total(named("costOfSales"), "activity")),
    revenue: q(BigInt(revenue)),
    profit: q(BigInt(profit)),
    averageAssets: half(total(isAsset, "opening") + assets),
    averageEquity: half(openingEquity + assets - liabilities),
    averageInventory: average("inventory"),
    averageReceivables: average("receivables"),
  };
}
type Measure = keyof ReturnType<typeof measures>;

/** Each ratio's numerator and denominator (D922 ④); the denominator alone decides applicability. */
const definitions: Record<RatioKey, readonly [Measure, Measure]> = {
  currentRatio: ["currentAssets", "currentLiabilities"],
  quickRatio: ["quickAssets", "currentLiabilities"],
  debtRatio: ["liabilities", "assets"],
  grossMargin: ["grossProfit", "sales"],
  netMargin: ["profit", "revenue"],
  returnOnAssets: ["profit", "averageAssets"],
  returnOnEquity: ["profit", "averageEquity"],
  inventoryTurnover: ["costOfSales", "averageInventory"],
  receivablesTurnover: ["sales", "averageReceivables"],
  assetTurnover: ["revenue", "averageAssets"],
  equityMultiplier: ["averageAssets", "averageEquity"],
};

/** A ratio shown with two places, as a percentage when `asPercent`. */
export function ratioDisplay({ numerator, denominator }: Exact, asPercent: boolean): string {
  const shift = asPercent ? 10_000n : 100n;
  return `${fixed(roundedUnits(numerator * shift, denominator), 2)}${asPercent ? "%" : ""}`;
}
/** An amount of minor units (an average may end in half a unit) at the company's places. */
const amountDisplay = ({ numerator, denominator }: Exact, scale: number) =>
  fixed(roundedUnits(numerator, denominator), scale);

function ratio(key: RatioKey, top: Exact, bottom: Exact, scale: number): Ratio {
  if (bottom.numerator <= 0n) return { status: "notApplicable", reason: "nonPositiveDenominator" };
  const exact = q(top.numerator * bottom.denominator, top.denominator * bottom.numerator);
  return {
    status: "value",
    exact,
    numerator: amountDisplay(top, scale),
    denominator: amountDisplay(bottom, scale),
    display: ratioDisplay(exact, percent.has(key)),
  };
}

/** The DuPont block: the factors' exact product rounded once, never the shown factors' product. */
function dupont(ratios: Readonly<Record<RatioKey, Ratio>>): Dupont {
  const { netMargin: margin, assetTurnover: turnover, equityMultiplier: multiplier } = ratios;
  if (margin.status !== "value" || turnover.status !== "value" || multiplier.status !== "value") {
    const factors = dupontFactors.filter((key) => ratios[key].status !== "value");
    return { status: "notApplicable", reason: "factorNotApplicable", factors };
  }
  const exact = [margin, turnover, multiplier].reduce(
    (product, { exact: factor }) =>
      q(product.numerator * factor.numerator, product.denominator * factor.denominator),
    q(1n),
  );
  return {
    status: "value",
    exact,
    netMargin: margin.display,
    assetTurnover: turnover.display,
    equityMultiplier: multiplier.display,
    product: ratioDisplay(exact, true),
  };
}

/** The 11 ratios of FA-5 and the DuPont block, from one month's report groups, revenue and profit. */
export function financialRatios(inputs: RatioInputs): FinancialRatios {
  const values = measures(inputs);
  const ratios = Object.fromEntries(
    ratioKeys.map((key) => {
      const [top, bottom] = definitions[key];
      return [key, ratio(key, values[top], values[bottom], inputs.scale)];
    }),
  ) as Record<RatioKey, Ratio>;
  return { ...ratios, dupont: dupont(ratios) };
}

const shown = z.string().min(1).max(40);
const ratioSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("value"),
    numerator: shown,
    denominator: shown,
    display: shown,
  }),
  z.strictObject({
    status: z.literal("notApplicable"),
    reason: z.literal("nonPositiveDenominator"),
  }),
]);
const dupontSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("value"),
    netMargin: shown,
    assetTurnover: shown,
    equityMultiplier: shown,
    product: shown,
  }),
  z.strictObject({
    status: z.literal("notApplicable"),
    reason: z.literal("factorNotApplicable"),
    factors: z.array(z.enum(dupontFactors)).min(1).max(3),
  }),
]);
/** The `statements` context's `ratios` key (D922 ⑦): a fixed strict object, no lists to cut. */
export const financialRatiosContextSchema = z.strictObject({
  ...(Object.fromEntries(ratioKeys.map((key) => [key, ratioSchema])) as Record<
    RatioKey,
    typeof ratioSchema
  >),
  dupont: dupontSchema,
});
export type FinancialRatiosContext = z.infer<typeof financialRatiosContextSchema>;

/** The ratios as the interpret context sends them: display strings only, no exact values. */
export function financialRatiosContext(ratios: FinancialRatios): FinancialRatiosContext {
  const strip = (item: Ratio | Dupont) => {
    if (item.status !== "value") return item;
    const { exact: _, ...shown } = item;
    return shown;
  };
  return financialRatiosContextSchema.parse({
    ...Object.fromEntries(ratioKeys.map((key) => [key, strip(ratios[key])])),
    dupont: strip(ratios.dupont),
  });
}
