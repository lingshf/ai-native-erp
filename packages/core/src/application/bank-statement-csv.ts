import {
  BANK_CSV_HEADER,
  BANK_MAX_MINOR,
  BANK_STATEMENT_MAX_BYTES,
  BANK_STATEMENT_MAX_LINES,
  type BankStatementIssue,
  type BankStatementLine,
} from "@erp/core/contracts/bank-statement";

// FG26-A §3: canonical CSV v1. Pure: the same text always yields the same lines and issues, in
// preview and in confirm alike. Every field forbids control characters, so one line is one record.

const DECIMAL = /^-?(0|[1-9]\d*)(\.\d{1,2})?$/u;
const DAY = /^\d{4}-\d{2}-\d{2}$/u;
const BANK_REF = /^[!-~][ -~]{0,59}$/u;
const MAX = BigInt(BANK_MAX_MINOR);

/** A plain decimal of at most two places in minor units: "-12.3" → -1230n; null when malformed. */
export function decimalMinor(text: string): bigint | null {
  const match = DECIMAL.exec(text);
  if (!match) return null;
  const [whole = "0", cents = ""] = text.replace("-", "").split(".");
  const minor = BigInt(whole) * 100n + BigInt(cents.padEnd(2, "0"));
  return text.startsWith("-") ? -minor : minor;
}

/** Exact minor units as a plain two-place decimal: -1230n → "-12.30". */
export function minorText(minor: bigint): string {
  const digits = (minor < 0n ? -minor : minor).toString().padStart(3, "0");
  const text = `${digits.slice(0, -2)}.${digits.slice(-2)}`;
  return minor < 0n ? `-${text}` : text;
}

/** A real calendar day in YYYY-MM-DD. */
export function isCalendarDay(text: string): boolean {
  if (!DAY.test(text)) return false;
  const date = new Date(`${text}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

/** §3: the BOM removed, CRLF made LF and exactly one trailing newline ensured. */
export function canonicalCsv(raw: string): string {
  const text = raw.replace(/^\uFEFF/u, "").replace(/\r\n/gu, "\n");
  return text.endsWith("\n") ? text : `${text}\n`;
}

/** RFC 4180 fields of one record; null when a quote is left open or followed by other text. */
export function csvFields(record: string): string[] | null {
  const fields: string[] = [];
  let at = 0;
  for (;;) {
    const read = record[at] === '"' ? quotedField(record, at + 1) : plainField(record, at);
    if (read === null) return null;
    fields.push(read.field);
    at = read.end;
    if (at === record.length) return fields;
    if (record[at] !== ",") return null;
    at += 1;
  }
}

/** A field read from `record`, and the index just past it. */
interface FieldRead {
  readonly field: string;
  readonly end: number;
}

/** The quoted field whose text starts at `at`, with `""` unescaped; null when left open. */
function quotedField(record: string, at: number): FieldRead | null {
  let field = "";
  for (;;) {
    const quote = record.indexOf('"', at);
    if (quote < 0) return null;
    field += record.slice(at, quote);
    if (record[quote + 1] !== '"') return { field, end: quote + 1 };
    field += '"';
    at = quote + 2;
  }
}

/** The unquoted field starting at `at`; null when it contains a quote. */
function plainField(record: string, at: number): FieldRead | null {
  const comma = record.indexOf(",", at);
  const end = comma < 0 ? record.length : comma;
  const field = record.slice(at, end);
  return field.includes('"') ? null : { field, end };
}

/** One CSV row as read, with its amount when the amount is valid. */
export interface ParsedCsvLine extends BankStatementLine {
  /** Whether the record has exactly the five columns; the cells are empty when not. */
  readonly columns: boolean;
  readonly amountMinor: bigint | null;
}
export interface ParsedCsv {
  /** The canonical text, whose SHA-256 identifies the file (§4 `duplicate_file`). */
  readonly canonical: string;
  readonly lineCount: number;
  /** Empty when a file limit or the header failed: then no line is checked. */
  readonly lines: readonly ParsedCsvLine[];
  readonly issues: readonly BankStatementIssue[];
}
/** The statement period the line dates must fall in, when both form dates are valid. */
export interface StatementPeriod {
  readonly startDate: string;
  readonly endDate: string;
}

const fileIssue = (code: string): BankStatementIssue => ({ code, field: "csv" });

/** §3: the file limits, judged independently, then the header, then every line. */
export function parseStatementCsv(raw: string, period: StatementPeriod | null): ParsedCsv {
  const canonical = canonicalCsv(raw);
  const [header, ...records] = canonical.slice(0, -1).split("\n");
  const lineCount = records.length;
  const issues: BankStatementIssue[] = [];
  if (lineCount < 1 || lineCount > BANK_STATEMENT_MAX_LINES) issues.push(fileIssue("line_count"));
  if (new TextEncoder().encode(raw).length > BANK_STATEMENT_MAX_BYTES)
    issues.push(fileIssue("too_large"));
  if (issues.length === 0 && header !== BANK_CSV_HEADER) issues.push(fileIssue("csv_header"));
  if (issues.length) return { canonical, lineCount, lines: [], issues };
  const lines = records.map((record, index) => parsedLine(record, index + 1));
  const seen = new Set<string>();
  for (const line of lines) issues.push(...lineIssues(line, period, seen));
  return { canonical, lineCount, lines, issues };
}

function parsedLine(record: string, lineNo: number): ParsedCsvLine {
  const fields = csvFields(record);
  const columns = fields?.length === 5;
  const [date = "", amount = "", reference = "", description = "", bankRef = ""] =
    columns && fields ? fields : [];
  const minor = columns ? decimalMinor(amount) : null;
  const inRange = minor !== null && minor !== 0n && minor <= MAX && -minor <= MAX;
  const amountMinor = inRange ? minor : null;
  return { lineNo, date, amount, reference, description, bankRef, amountMinor, columns };
}

const characters = (text: string) => [...text].length;
/** C0 controls and DEL; written as a scan because the linter rejects them inside a regex. */
const hasControl = (text: string) =>
  [...text].some((char) => {
    const code = char.charCodeAt(0);
    return code < 0x20 || code === 0x7f;
  });

function lineIssues(
  line: ParsedCsvLine,
  period: StatementPeriod | null,
  seenRefs: Set<string>,
): BankStatementIssue[] {
  const at = (code: string): BankStatementIssue => ({ code, line: line.lineNo });
  if (!line.columns) return [at("line_columns")];
  const issues: BankStatementIssue[] = [];
  if (!isCalendarDay(line.date)) issues.push(at("line_date"));
  else if (period && (line.date < period.startDate || line.date > period.endDate))
    issues.push(at("line_date_range"));
  if (line.amountMinor === null) issues.push(at("line_amount"));
  if (characters(line.reference) > 100 || hasControl(line.reference))
    issues.push(at("line_reference"));
  if (characters(line.description) > 200 || hasControl(line.description))
    issues.push(at("line_description"));
  if (!BANK_REF.test(line.bankRef)) issues.push(at("line_bank_ref"));
  else if (seenRefs.has(line.bankRef)) issues.push(at("line_bank_ref_repeat"));
  seenRefs.add(line.bankRef);
  return issues;
}

/** Deposits and withdrawals of the lines, exact; null while any line amount is invalid. */
export function csvTotals(lines: readonly ParsedCsvLine[]) {
  let deposits = 0n;
  let withdrawals = 0n;
  for (const { amountMinor } of lines) {
    if (amountMinor === null) return null;
    if (amountMinor > 0n) deposits += amountMinor;
    else withdrawals += amountMinor;
  }
  return { deposits, withdrawals };
}

/** §3 `amount_total`: opening, closing and both totals each within MAX in absolute value. */
export const withinAmountTotal = (...amounts: readonly bigint[]) =>
  amounts.every((value) => value <= MAX && -value <= MAX);
