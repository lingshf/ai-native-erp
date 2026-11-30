// Foreign currency rates and conversion (fx design §4.2, §5.1; D732, D734). Pure: no clock, no
// storage. Amounts and rates are bigint; outcomes are results, never thrown errors.

export const RATE_DECIMALS = 8;
export const RATE_SCALE = 10n ** BigInt(RATE_DECIMALS);
export const QUOTATION_FACTORS: readonly bigint[] = [1n, 10n, 100n, 1000n, 10000n];
export const MAX_CURRENCY_SCALE = 4;
/** Same bound as the journal line amounts (`004-journals.sql:49-50`). */
export const MAX_SAFE_MINOR = BigInt(Number.MAX_SAFE_INTEGER);

export type FxIssue =
  | "rate_invalid"
  | "rate_not_positive"
  | "rate_too_precise"
  | "scale_invalid"
  | "factor_invalid"
  | "amount_invalid"
  | "sides_not_opposite"
  | "accounts_not_distinct"
  | "line_limit_invalid"
  | "unit_exceeds_line_limit"
  | "missing"
  | "overflow";

export interface FxFailure<I extends FxIssue = FxIssue> {
  readonly ok: false;
  readonly issue: I;
}
export type FxResult<T, I extends FxIssue = FxIssue> = ({ readonly ok: true } & T) | FxFailure<I>;

export const fxFailure = <I extends FxIssue>(issue: I): FxFailure<I> => ({ ok: false, issue });

export const isSafeMinor = (value: bigint) => value >= -MAX_SAFE_MINOR && value <= MAX_SAFE_MINOR;

export const sumOf = (values: readonly bigint[]) =>
  values.reduce((total, value) => total + value, 0n);

/** numerator ÷ denominator (denominator > 0), half away from zero. */
export function divideRounded(numerator: bigint, denominator: bigint): bigint {
  const magnitude = numerator < 0n ? -numerator : numerator;
  const rounded = (magnitude * 2n + denominator) / (2n * denominator);
  return numerator < 0n ? -rounded : rounded;
}

/** Parses a positive decimal rate with at most 8 decimals into rate × 10^8. */
export function parseRate(text: string): FxResult<{ readonly rateE8: bigint }> {
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) return fxFailure("rate_invalid");
  const [, sign, whole, fraction = ""] = match;
  if (fraction.length > RATE_DECIMALS) return fxFailure("rate_too_precise");
  const rateE8 = BigInt(whole + fraction.padEnd(RATE_DECIMALS, "0"));
  if (sign === "-" || rateE8 === 0n) return fxFailure("rate_not_positive");
  if (rateE8 > MAX_SAFE_MINOR) return fxFailure("overflow");
  return { ok: true, rateE8 };
}

/** One `factor` units of the transaction currency are worth rateE8 ÷ 10^8 accounting units. */
export interface FxRate {
  readonly rateE8: bigint;
  readonly factor: bigint;
}

export interface FxConversion extends FxRate {
  readonly transactionScale: number;
  readonly accountingScale: number;
}

const isValidScale = (scale: number) =>
  Number.isInteger(scale) && scale >= 0 && scale <= MAX_CURRENCY_SCALE;

function conversionIssue(conversion: FxConversion): FxIssue | undefined {
  if (!isValidScale(conversion.transactionScale) || !isValidScale(conversion.accountingScale)) {
    return "scale_invalid";
  }
  if (!QUOTATION_FACTORS.includes(conversion.factor)) return "factor_invalid";
  if (conversion.rateE8 <= 0n) return "rate_not_positive";
  return undefined;
}

/** acc = round(txn × rate_e8 × 10^accScale ÷ (factor × 10^8 × 10^txnScale)), half away from zero. */
export function convertToAccounting(
  amountMinor: bigint,
  conversion: FxConversion,
): FxResult<{ readonly amountMinor: bigint }> {
  const issue = conversionIssue(conversion);
  if (issue) return fxFailure(issue);
  const { rateE8, factor, transactionScale, accountingScale } = conversion;
  const numerator = amountMinor * rateE8 * 10n ** BigInt(accountingScale);
  const denominator = factor * RATE_SCALE * 10n ** BigInt(transactionScale);
  const converted = divideRounded(numerator, denominator);
  return isSafeMinor(converted) ? { ok: true, amountMinor: converted } : fxFailure("overflow");
}

/** A document line in the transaction currency, split into the components posted separately. */
export interface FxLineAmounts {
  readonly netMinor: bigint;
  readonly deductibleTaxMinor: bigint;
  readonly expenseTaxMinor: bigint;
}

export interface ConvertedFxLine extends FxLineAmounts {
  readonly totalMinor: bigint;
}

function convertLine(
  line: FxLineAmounts,
  conversion: FxConversion,
): FxResult<{ readonly line: ConvertedFxLine }> {
  const net = convertToAccounting(line.netMinor, conversion);
  if (!net.ok) return net;
  const deductible = convertToAccounting(line.deductibleTaxMinor, conversion);
  if (!deductible.ok) return deductible;
  const expense = convertToAccounting(line.expenseTaxMinor, conversion);
  if (!expense.ok) return expense;
  const totalMinor = net.amountMinor + deductible.amountMinor + expense.amountMinor;
  if (!isSafeMinor(totalMinor)) return fxFailure("overflow");
  const converted = {
    netMinor: net.amountMinor,
    deductibleTaxMinor: deductible.amountMinor,
    expenseTaxMinor: expense.amountMinor,
    totalMinor,
  };
  return { ok: true, line: converted };
}

/** Converts line by line and component by component; the document total is the sum of lines (D734). */
export function convertLines(
  lines: readonly FxLineAmounts[],
  conversion: FxConversion,
): FxResult<{ readonly lines: readonly ConvertedFxLine[]; readonly totalMinor: bigint }> {
  const converted: ConvertedFxLine[] = [];
  for (const line of lines) {
    const result = convertLine(line, conversion);
    if (!result.ok) return result;
    converted.push(result.line);
  }
  const totalMinor = sumOf(converted.map((line) => line.totalMinor));
  if (!isSafeMinor(totalMinor)) return fxFailure("overflow");
  return { ok: true, lines: converted, totalMinor };
}

export type FxRateType = "spot" | "closing";

export interface FxRateVersion extends FxRate {
  readonly type: FxRateType;
  readonly currency: string;
  /** ISO date `YYYY-MM-DD`. */
  readonly effectiveDate: string;
  readonly version: number;
}

export interface FxRateQuery {
  readonly type: FxRateType;
  readonly currency: string;
  readonly businessDate: string;
}

const isLaterVersion = (candidate: FxRateVersion, best: FxRateVersion) =>
  candidate.effectiveDate > best.effectiveDate ||
  (candidate.effectiveDate === best.effectiveDate && candidate.version > best.version);

/** Same type and currency; the latest effective date on or before the business date, then its highest version. */
export function selectRate<T extends FxRateVersion>(
  candidates: readonly T[],
  query: FxRateQuery,
): FxResult<{ readonly rate: T }, "missing"> {
  let best: T | undefined;
  for (const candidate of candidates) {
    const applies =
      candidate.type === query.type &&
      candidate.currency === query.currency &&
      candidate.effectiveDate <= query.businessDate;
    if (applies && (best === undefined || isLaterVersion(candidate, best))) best = candidate;
  }
  return best ? { ok: true, rate: best } : fxFailure("missing");
}
