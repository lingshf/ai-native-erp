import { RATE_SCALE, convertToAccounting, divideRounded, formatMinor } from "@erp/core/domain";
import type { FxRateType } from "@erp/core/domain";
import { isDay } from "../fx-errors.ts";
import { isCurrencyCode } from "../fx-currencies.ts";
import { readFxRateRow, type FxRateRowQuery } from "../fx-rate-row.ts";
import { formatRate, type FxRateRecord } from "../fx-rates.ts";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretRequest } from "./index.ts";

export interface FxRateScope extends FxRateRowQuery {
  readonly kind: "fxRate";
}
interface QuotedRate {
  readonly version: number;
  /** 8-decimal text: `factor` units of the currency are worth `rate` accounting currency. */
  readonly rate: string;
  readonly factor: number;
}
/**
 * AI-28 `fxRate` (D1105 §3): the only keys sent for this scope. Never the note, the recorded time,
 * other days' versions or the company's name.
 */
export interface FxRateContext {
  readonly scope: "fxRate";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly type: FxRateType;
  readonly currency: string;
  readonly accountingCurrency: string;
  readonly currencyScale: number;
  readonly accountingScale: number;
  readonly row: QuotedRate & { readonly validFrom: string };
  /** `rate ÷ factor`, 12 decimals, half away from zero; shown only, never compared. */
  readonly perUnit: string;
  /** The day's highest version when it is not this row. */
  readonly correctedBy: QuotedRate | null;
  /** The rate in force the day before this row's day. */
  readonly previous: (QuotedRate & { readonly validFrom: string }) | null;
  /** This row against `previous`, per unit of the currency; null without `previous`. */
  readonly trend: "up" | "down" | "flat" | null;
  /** 1,000 units of the currency in the accounting currency, at this row's rate. */
  readonly example: string;
}

export const FX_EXAMPLE_UNITS = 1000n;
const PER_UNIT_DECIMALS = 12;
const isVersion = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 1;

/** The row key is well formed and a shown correction is a later version of the same day. */
export function acceptsFxRate({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "fxRate") return false;
  const { type, currency, validFrom, version, correctedByShown } = scope;
  return (
    (type === "spot" || type === "closing") &&
    isCurrencyCode(currency) &&
    isDay(validFrom) &&
    isVersion(version) &&
    (correctedByShown === null || (isVersion(correctedByShown) && correctedByShown > version))
  );
}

const quoted = (rate: FxRateRecord): QuotedRate => ({
  version: rate.version,
  rate: formatRate(rate.rateE8),
  factor: Number(rate.factor),
});

export function perUnitText({ rateE8, factor }: FxRateRecord): string {
  const scaled = divideRounded(rateE8 * 10n ** BigInt(PER_UNIT_DECIMALS), RATE_SCALE * factor);
  const unit = 10n ** BigInt(PER_UNIT_DECIMALS);
  return `${scaled / unit}.${String(scaled % unit).padStart(PER_UNIT_DECIMALS, "0")}`;
}

/** Compares the per-unit rates exactly: `rate₁ × factor₀` against `rate₀ × factor₁`. */
export function rateTrend(row: FxRateRecord, previous: FxRateRecord | null) {
  if (!previous) return null;
  const now = row.rateE8 * previous.factor;
  const before = previous.rateE8 * row.factor;
  return now > before ? "up" : now < before ? "down" : "flat";
}

function exampleText(row: FxRateRecord, currencyScale: number, accountingScale: number) {
  const amountMinor = FX_EXAMPLE_UNITS * 10n ** BigInt(currencyScale);
  const conversion = { ...row, transactionScale: currencyScale, accountingScale };
  const converted = convertToAccounting(amountMinor, conversion);
  if (!converted.ok) throw new RangeError(`fxRate example: ${converted.issue}`);
  return formatMinor(Number(converted.amountMinor), accountingScale);
}

/** One rate version and its day's facts, read by index on the interpretation's single read. */
export async function readFxRateContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<FxRateContext> {
  if (input.scope.kind !== "fxRate") throw new TypeError("fxRate scope expected");
  const { scope, company: code, teaching, language } = input;
  const facts = await readFxRateRow(repo, code, scope);
  const { company, currencyScale, row, highest, previous } = facts;
  return {
    scope: "fxRate",
    teaching,
    language,
    type: scope.type,
    currency: scope.currency,
    accountingCurrency: company.currency,
    currencyScale,
    accountingScale: company.scale,
    row: { validFrom: row.effectiveDate, ...quoted(row) },
    perUnit: perUnitText(row),
    correctedBy: highest.version === row.version ? null : quoted(highest),
    previous: previous && { validFrom: previous.effectiveDate, ...quoted(previous) },
    trend: rateTrend(row, previous),
    example: exampleText(row, currencyScale, company.scale),
  };
}

/** D1105 §4: the quotation first, then the correction, then the previous day. */
export const fxRateInstructions = [
  "Interpret one foreign exchange rate version in `context`, in plain text only.",
  "First say that `row.factor` units of `currency` are worth `row.rate` `accountingCurrency`;",
  "never restate it as one unit unless `row.factor` is 1 (`perUnit` is that per-unit value).",
  "Then: when `correctedBy` is not null, say the row was corrected by that version and the day",
  "uses its rate; otherwise say the row is the latest version of its day. Never say it is the rate",
  "in use today: a later day may have replaced it.",
  "Then compare with `previous` using only `trend` (up, down or flat, per unit of currency); when",
  "`previous` is null make no comparison. A `spot` rate converts invoices and other documents by",
  "business date; a `closing` rate revalues foreign currency balances at period end.",
  "`example` is 1,000 units of `currency` in `accountingCurrency`: quote it, never compute one.",
  "Write dates in words.",
].join(" ");

/** AI-28 (D1105): the registry entry; one row. */
export const fxRateScope = {
  accepts: acceptsFxRate,
  read: readFxRateContext,
  rows: () => 1,
  maxRows: 1,
};
