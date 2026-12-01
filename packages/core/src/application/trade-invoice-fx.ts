// FX-05 (fx design §4.3, §5.1, §5.2, §6.4): the foreign-currency side of trade invoices and credit
// notes. An accounting-currency document never reaches the rate, conversion or side-table code here.
import {
  DomainError,
  convertLines,
  selectRate,
  tradeDocumentError,
  type Company,
  type TradeFxInvoiceAmounts,
  type TradeFxRate,
} from "@erp/core/domain";
import { FxError } from "./fx-errors.ts";
import { formatRate, type FxRepository } from "./fx-rates.ts";
import type { FxAccLine, FxAccTotals, FxSnapshot } from "./trade-fx-amounts.ts";

type Side = "AP" | "AR";
/** The three components a trade line is calculated, converted and posted from. */
export interface TaxedAmounts {
  readonly net: number;
  readonly tax: number;
  readonly deductibleTax: number;
}
/** What one line posts: AP expense (with non-deductible tax) and input tax, AR revenue and output tax. */
export interface PostedAmounts {
  readonly expense: number;
  readonly tax: number;
  readonly gross: number;
}
/** The currency a document is entered in, and the scale its original amounts are calculated at. */
export interface DocumentCurrency {
  readonly company: Company;
  readonly scale: number;
  readonly foreign: boolean;
}
export interface FxScales {
  readonly transaction: number;
  readonly accounting: number;
}
/** The rate version a confirmation was previewed with (§4.3). */
export interface ExpectedRate {
  readonly validFrom: string;
  readonly version: number;
}
/** Shape of a confirmation's optional `rate`; whether it belongs is checked against the currency. */
export function checkedExpectedRate(rate: unknown): void {
  if (rate === undefined) return;
  const valid =
    typeof rate === "object" &&
    rate !== null &&
    Object.keys(rate).sort().join() === "validFrom,version" &&
    "validFrom" in rate &&
    typeof rate.validFrom === "string" &&
    /^\d{4}-\d{2}-\d{2}$/u.test(rate.validFrom) &&
    "version" in rate &&
    Number.isSafeInteger(rate.version) &&
    (rate.version as number) >= 1;
  if (!valid) tradeDocumentError("rate", "shape");
}
/** True when a replayed confirmation names the rate its invoice was posted with. */
export const sameRate = (posted: TradeFxRate | undefined, rate: ExpectedRate | undefined) =>
  posted?.validFrom === rate?.validFrom && posted?.version === rate?.version;
/** A foreign invoice's conversion: its snapshot, its lines in the accounting currency and the view. */
export interface InvoiceFx {
  readonly snapshot: FxSnapshot;
  readonly lines: readonly FxAccLine[];
  readonly view: TradeFxInvoiceAmounts;
}
export function postedAmounts(
  side: Side,
  { net, tax, deductibleTax }: TaxedAmounts,
): PostedAmounts {
  const deductible = side === "AP" ? deductibleTax : 0;
  return {
    expense: side === "AP" ? net + tax - deductible : net,
    tax: side === "AP" ? deductible : tax,
    gross: net + tax,
  };
}
/** The posted amounts of a converted line. */
export const postedAccAmounts = (side: Side, line: FxAccLine): PostedAmounts =>
  postedAmounts(side, {
    net: line.net,
    tax: line.deductibleTax + line.expenseTax,
    deductibleTax: line.deductibleTax,
  });

/** The accounting currency, or a registered active one (FX-AC-3); unknown codes are refused. */
export async function documentCurrency(
  repo: Pick<FxRepository, "currency">,
  company: Company,
  currency: string,
): Promise<DocumentCurrency> {
  if (currency === company.currency) return { company, scale: company.scale, foreign: false };
  const found = await repo.currency(company.code, currency);
  if (!found?.active) throw new FxError("FX_CURRENCY_UNKNOWN", { currency });
  return { company, scale: found.scale, foreign: true };
}

/** The spot rate on `date`; a confirmation also requires the version it was previewed with. */
export async function invoiceRate(
  repo: Pick<FxRepository, "effectiveFxRate">,
  company: string,
  currency: string,
  date: string,
  expected?: ExpectedRate,
): Promise<FxSnapshot> {
  const found = await repo.effectiveFxRate(company, "spot", currency, date);
  const selected = selectRate(found ? [found] : [], { type: "spot", currency, businessDate: date });
  if (!selected.ok) throw new FxError("FX_RATE_MISSING", { currency, date });
  const { effectiveDate: validFrom, version, rateE8, factor } = selected.rate;
  if (expected && (expected.validFrom !== validFrom || expected.version !== version))
    throw new FxError("FX_RATE_STALE", { currency, date });
  return {
    rateType: "spot",
    currency,
    validFrom,
    version,
    rateE8: Number(rateE8),
    factor: Number(factor),
  };
}

/** FX-01 `convertLines`, line by line and component by component (D734). */
export function convertAmounts(
  snapshot: FxSnapshot,
  scales: FxScales,
  amounts: readonly TaxedAmounts[],
): FxAccLine[] {
  const converted = convertLines(
    amounts.map((line) => ({
      netMinor: BigInt(line.net),
      deductibleTaxMinor: BigInt(line.deductibleTax),
      expenseTaxMinor: BigInt(line.tax - line.deductibleTax),
    })),
    {
      rateE8: BigInt(snapshot.rateE8),
      factor: BigInt(snapshot.factor),
      transactionScale: scales.transaction,
      accountingScale: scales.accounting,
    },
  );
  if (!converted.ok) throw new DomainError("OVERFLOW");
  return converted.lines.map((line) => ({
    net: Number(line.netMinor),
    deductibleTax: Number(line.deductibleTaxMinor),
    expenseTax: Number(line.expenseTaxMinor),
    gross: Number(line.totalMinor),
  }));
}

/** Document totals are the sum of the converted lines; a zero accounting gross is refused. */
export function fxTotals(currency: string, lines: readonly FxAccLine[]): FxAccTotals {
  const sum = (pick: (line: FxAccLine) => number) =>
    lines.reduce((total, line) => total + pick(line), 0);
  const totals = {
    netAccMinor: sum((line) => line.net),
    taxAccMinor: sum((line) => line.deductibleTax + line.expenseTax),
    grossAccMinor: sum((line) => line.gross),
  };
  if (totals.grossAccMinor <= 0) throw new FxError("FX_AMOUNT_ZERO", { currency });
  return totals;
}

/** Posted amounts per invoice line, converted with the invoice-date spot rate when foreign. */
export async function invoicePosting(
  repo: Pick<FxRepository, "effectiveFxRate">,
  command: { company: string; side: Side; currency: string; accountingDate: string },
  currency: DocumentCurrency,
  lines: readonly TaxedAmounts[],
  confirming: { readonly rate?: ExpectedRate } | null,
): Promise<{ posted: PostedAmounts[]; fx: InvoiceFx | null }> {
  // §4.3: a confirmation names the previewed rate exactly when the invoice is foreign.
  if (confirming && currency.foreign !== (confirming.rate !== undefined))
    tradeDocumentError("rate", "shape");
  if (!currency.foreign)
    return { posted: lines.map((line) => postedAmounts(command.side, line)), fx: null };
  const { company, currency: code, accountingDate } = command;
  const snapshot = await invoiceRate(repo, company, code, accountingDate, confirming?.rate);
  const scales = { transaction: currency.scale, accounting: currency.company.scale };
  const acc = convertAmounts(snapshot, scales, lines);
  const view = {
    rate: tradeFxRate(snapshot),
    ...fxTotals(code, acc),
    lines: acc.map((line, index) => ({
      lineNo: index + 1,
      netAccMinor: line.net,
      deductibleTaxAccMinor: line.deductibleTax,
      expenseTaxAccMinor: line.expenseTax,
      grossAccMinor: line.gross,
    })),
  };
  const posted = acc.map((line) => postedAccAmounts(command.side, line));
  return { posted, fx: { snapshot, lines: acc, view } };
}

export function tradeFxRate(snapshot: FxSnapshot): TradeFxRate {
  return {
    type: snapshot.rateType,
    currency: snapshot.currency,
    validFrom: snapshot.validFrom,
    version: snapshot.version,
    rate: formatRate(BigInt(snapshot.rateE8)),
    factor: snapshot.factor,
  };
}
