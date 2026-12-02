import type { Account, Company } from "./master-data.ts";
import type { DimensionConfig } from "./dimensions.ts";
import type { TradeConfig } from "./trade-master.ts";

// AI-02 (D832 §2.1, D851): what the intent mode may send, and the eligibility rules that pick it.
export type IntentSide = "AP" | "AR";
export interface AiIntentContext {
  readonly company: Pick<Company, "code" | "name" | "currency" | "scale">;
  readonly period: { readonly month: string; readonly date: string };
  readonly parties: readonly {
    readonly code: string;
    readonly name: string;
    readonly sides: readonly IntentSide[];
  }[];
  readonly products: readonly {
    readonly code: string;
    readonly name: string;
    readonly type: string;
    readonly sides: readonly IntentSide[];
    readonly taxCode: string | null;
  }[];
  readonly taxCodes: readonly { readonly code: string; readonly ratePercent: string }[];
  readonly currencies: readonly string[];
  readonly accounts: readonly Pick<Account, "code" | "name" | "reportGroup" | "normalSide">[];
  readonly dimensions: readonly {
    readonly dimension: string;
    readonly code: string;
    readonly name: string;
  }[];
}
/** §2.1 AI-02 row limits. Parties and products are a prefilter; the others reject when exceeded. */
export const aiIntentLimits = {
  parties: 20,
  products: 20,
  accounts: 500,
  dimensions: 200,
  bytes: 65536,
} as const;

const covers = (span: { from: string; to: string }, date: string) =>
  span.from <= date && date <= span.to;

export function intentPartySides(party: TradeConfig<"tradeParty">, date: string): IntentSide[] {
  if (!party.active || !covers(party.data, date)) return [];
  const { role, apProfile, arProfile } = party.data;
  return [
    ...(role !== "customer" && apProfile ? (["AP"] as const) : []),
    ...(role !== "vendor" && arProfile ? (["AR"] as const) : []),
  ];
}

export function intentProductSides(
  product: TradeConfig<"tradeProduct">,
  date: string,
): IntentSide[] {
  if (!product.active || !covers(product.data, date)) return [];
  const data = product.data;
  const purchase = data.type === "stock" ? data.inventoryAccount : data.expenseAccount;
  return [
    ...(purchase ? (["AP"] as const) : []),
    ...(data.revenueAccount ? (["AR"] as const) : []),
  ];
}

/** The tax rate in force on `date`, or null when the code is inactive or has no covering rate. */
export function intentTaxRate(tax: TradeConfig<"taxCode">, date: string): string | null {
  if (!tax.active || !covers(tax.data, date)) return null;
  return tax.data.rates.find((rate) => covers(rate, date))?.ratePercent ?? null;
}

/** First allowed code (ascending) that is active with a rate on `date`; null lets the preview decide. */
export function intentDefaultTaxCode(
  allowed: readonly string[],
  taxCodes: ReadonlyMap<string, TradeConfig<"taxCode">>,
  date: string,
): string | null {
  return (
    [...allowed].sort().find((code) => {
      const tax = taxCodes.get(code);
      return tax !== undefined && intentTaxRate(tax, date) !== null;
    }) ?? null
  );
}

/** Names that appear in the prompt first, then the rest; both by ascending code, at most `limit`. */
export function intentPrefilter<T extends { readonly code: string; readonly name: string }>(
  items: readonly T[],
  prompt: string,
  limit: number,
): T[] {
  const sorted = [...items].sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  const named = new Set(sorted.filter((item) => item.name && prompt.includes(item.name)));
  return [...named, ...sorted.filter((item) => !named.has(item))].slice(0, limit);
}

export function intentDimensionValues(catalog: readonly DimensionConfig[], date: string) {
  return catalog.flatMap((item) =>
    item.kind === "value" && item.active && covers(item, date)
      ? [{ dimension: item.dimension, code: item.code, name: item.name }]
      : [],
  );
}
