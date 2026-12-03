import { formatMinor } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import { tradeReportDates } from "../trade-reporting.ts";

type NumberKey<S> = { [Q in keyof S]-?: S[Q] extends number ? Q : never }[keyof S];

/**
 * AI-06 (D864): renames minor-unit integers to signed decimal strings at one currency's scale,
 * e.g. `"-12.50"`, `"0.00"` (minus sign first, no thousands separators).
 */
export function decimalAmounts<S, K extends string>(
  source: S,
  names: { readonly [P in K]: NumberKey<S> },
  scale: number,
): Record<K, string> {
  const entries = Object.entries(names) as [K, NumberKey<S>][];
  return Object.fromEntries(
    entries.map(([name, key]) => [name, formatMinor(source[key] as number, scale)]),
  ) as Record<K, string>;
}

/** The report dates of a chosen month; with a month the report's "now" fallback is never used. */
export function monthReportDates(month: string) {
  return tradeReportDates(month, "");
}

/** The scale of a currency the company holds (its own or a registered foreign one). */
export async function currencyScale(
  repo: MasterDataRepository,
  company: { readonly code: string; readonly currency: string; readonly scale: number },
  currency: string,
): Promise<number> {
  if (currency === company.currency) return company.scale;
  return required(await repo.currency(company.code, currency)).scale;
}
