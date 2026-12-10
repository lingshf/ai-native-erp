// AI-28 (D1105 §2): one rate version row with the facts its interpretation needs, read by index.
import { DomainError, type Company, type FxRateType } from "@erp/core/domain";
import { companyOf, readCurrency } from "./fx-currencies.ts";
import type { FxRateRecord } from "./fx-rates.ts";
import type { MasterDataRepository } from "./master-data.ts";

export interface FxRateRowQuery {
  readonly type: FxRateType;
  readonly currency: string;
  readonly validFrom: string;
  readonly version: number;
  /** The version the page shows as correcting this row; null when the page shows it as current. */
  readonly correctedByShown: number | null;
}
export interface FxRateRowFacts {
  readonly company: Company;
  readonly currencyScale: number;
  readonly row: FxRateRecord;
  /** The highest version of the row's day; the row itself when nothing corrected it. */
  readonly highest: FxRateRecord;
  /** The rate in force the day before the row's day, if any. */
  readonly previous: FxRateRecord | null;
}

const DAY_MS = 86_400_000;
export const dayBefore = (day: string) =>
  new Date(Date.parse(`${day}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10);

/** The row itself: a one-row key range read from just before it, never a page scan. */
async function exactRow(repo: MasterDataRepository, company: string, query: FxRateRowQuery) {
  const { type, currency, validFrom, version } = query;
  const cursor = `${validFrom}.${version - 1}`;
  const filter = { type, currency, from: validFrom, to: validFrom, cursor, limit: 1 };
  const [row] = (await repo.fxRates(company, filter)).items;
  if (row?.version !== version) throw new DomainError("NOT_FOUND");
  return row;
}

/**
 * The row, its day's highest version and the rate in force the day before, on the caller's read.
 * An unknown company, currency or version is NOT_FOUND; a page whose shown status no longer
 * matches the day's highest version is CONFLICT (its list is out of date).
 */
export async function readFxRateRow(
  repo: MasterDataRepository,
  companyCode: string,
  query: FxRateRowQuery,
): Promise<FxRateRowFacts> {
  const company = await companyOf(repo, companyCode);
  const { scale: currencyScale } = await readCurrency(repo, companyCode, query.currency);
  const row = await exactRow(repo, companyCode, query);
  const { type, currency, validFrom } = query;
  // The row exists, so the latest version on or before its day is its own day's highest.
  const highest = await repo.effectiveFxRate(companyCode, type, currency, validFrom);
  if (!highest || highest.version !== (query.correctedByShown ?? query.version))
    throw new DomainError("CONFLICT");
  const previous = await repo.effectiveFxRate(companyCode, type, currency, dayBefore(validFrom));
  return { company, currencyScale, row, highest, previous };
}
