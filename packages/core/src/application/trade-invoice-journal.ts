import {
  formatMinor,
  tradeDocumentError,
  type CalculatedTradeLine,
  type DimensionMap,
  type JournalDraft,
  type JournalInputLine,
  type TradeCalculation,
  type TradeConfig,
  type TradeDocumentLine,
  type TradeInvoiceCommand,
  type TradeInventoryPlan,
  type TradeInvoiceLineInput,
  type TradeLineMatch,
} from "@erp/core/domain";
import { invoiceTaxPosting, type InvoiceResolvedLine } from "./trade-invoice-calculation.ts";
import { inventoryIssuePostings } from "./trade-inventory-journal.ts";
import { postedAmounts, type PostedAmounts } from "./trade-invoice-fx.ts";

export interface InvoiceJournalInput {
  readonly command: TradeInvoiceCommand;
  readonly party: TradeConfig<"tradeParty">;
  readonly profile: TradeConfig<"tradeProfile">;
  readonly resolved: readonly InvoiceResolvedLine[];
  readonly calculation: TradeCalculation;
  /** Per line, what it posts in the accounting currency (FX-05: converted when foreign). */
  readonly posted: readonly PostedAmounts[];
  readonly matches: readonly TradeLineMatch[];
  readonly inventory: TradeInventoryPlan;
  readonly scale: number;
}

export interface InvoiceJournalLines {
  readonly journalLines: JournalInputLine[];
  /** Master-data default dimensions, one per journal line. */
  readonly master: DimensionMap[];
  readonly controlIndexes: number[];
  readonly lines: TradeDocumentLine[];
  /** Original-currency minor units per journal line index; inventory lines have none. */
  readonly txn: ReadonlyMap<number, number>;
}

type Push = (
  account: string,
  side: "debit" | "credit",
  minor: number,
  dims: DimensionMap,
  defaults: DimensionMap,
  txnMinor?: number,
) => void;

interface Pusher {
  readonly journalLines: JournalInputLine[];
  readonly master: DimensionMap[];
  readonly txn: Map<number, number>;
  readonly push: Push;
}

/** Appends a journal line and its default dimensions together; zero amounts are skipped. */
function journalLinePusher(scale: number): Pusher {
  const journalLines: JournalInputLine[] = [];
  const master: DimensionMap[] = [];
  const txn = new Map<number, number>();
  const push: Push = (account, side, minor, dims, defaults, txnMinor) => {
    if (minor === 0) return;
    if (txnMinor !== undefined) txn.set(journalLines.length, txnMinor);
    const money = formatMinor(minor, scale);
    journalLines.push({
      account,
      debit: side === "debit" ? money : "",
      credit: side === "credit" ? money : "",
      dimensions: dims,
      suspense: null,
    });
    master.push(defaults);
  };
  return { journalLines, master, txn, push };
}

/**
 * Three passes: every control-account line first, then each line's expense / revenue and tax lines,
 * then a sale's cost of sales lines, one per account and dimension group (D662).
 * `confirm` reads the open item's control line through `controlIndexes[0]`.
 */
export function invoiceJournalLines(input: InvoiceJournalInput): InvoiceJournalLines {
  const { command } = input;
  const pusher = journalLinePusher(input.scale);
  const controlSide = command.side === "AP" ? "credit" : "debit",
    lineSide = command.side === "AP" ? "debit" : "credit";
  const controlIndexes = pushControlLines(input, pusher, controlSide);
  const lines: TradeDocumentLine[] = command.lines.map((line, index) =>
    pushDocumentLine(input, pusher, lineSide, line, index),
  );
  const group = (index: number) =>
    sortedJson([command.lines[index].dimensions, lineDefaults(input, index)]);
  for (const { index, account, side, minor } of inventoryIssuePostings(input.inventory, group))
    pusher.push(account, side, minor, command.lines[index].dimensions, lineDefaults(input, index));
  const { journalLines, master, txn } = pusher;
  return { journalLines, master, controlIndexes, lines, txn };
}

/** Lines with the same explicit and default dimensions resolve to the same journal dimensions. */
const sortedJson = (maps: readonly DimensionMap[]): string =>
  JSON.stringify(maps.map((map) => Object.entries(map).sort(([a], [b]) => (a < b ? -1 : 1))));

/** Master-data default dimensions of one invoice line: the party's, overridden by the product's. */
function lineDefaults({ party, resolved }: InvoiceJournalInput, index: number): DimensionMap {
  return { ...party.data.defaultDimensions, ...resolved[index].product.data.defaultDimensions };
}

function pushControlLines(
  input: InvoiceJournalInput,
  { journalLines, push }: Pusher,
  controlSide: "debit" | "credit",
): number[] {
  const { command, profile, calculation, posted } = input;
  const controlIndexes: number[] = [];
  for (const [index, line] of command.lines.entries()) {
    if (!posted[index].gross) continue;
    controlIndexes.push(journalLines.length);
    push(
      profile.data.controlAccount,
      controlSide,
      posted[index].gross,
      line.dimensions,
      lineDefaults(input, index),
      calculation.lines[index].gross,
    );
  }
  return controlIndexes;
}

function pushDocumentLine(
  input: InvoiceJournalInput,
  { push }: Pusher,
  lineSide: "debit" | "credit",
  line: TradeInvoiceLineInput,
  index: number,
): TradeDocumentLine {
  const { command, resolved, calculation, posted, matches } = input;
  const calc = calculation.lines[index];
  const original = postedAmounts(command.side, calc);
  const { account, tax } = resolved[index];
  const defaults = lineDefaults(input, index);
  push(account, lineSide, posted[index].expense, line.dimensions, defaults, original.expense);
  const taxPosting = invoiceTaxPosting(command, calc, tax);
  if (taxPosting.minor > 0) {
    if (taxPosting.account === null) tradeDocumentError(`lines.${index}.taxCode`, "account");
    push(taxPosting.account, lineSide, posted[index].tax, line.dimensions, defaults, original.tax);
  }
  return invoiceDocumentLine(command, line, index, calc, resolved[index], matches[index]);
}

function invoiceDocumentLine(
  command: TradeInvoiceCommand,
  line: TradeInvoiceLineInput,
  index: number,
  calc: CalculatedTradeLine,
  { product, account, tax }: InvoiceResolvedLine,
  match: TradeLineMatch | undefined,
): TradeDocumentLine {
  return {
    lineId: line.lineId,
    lineNo: index + 1,
    product: product.code,
    account,
    taxCode: tax.tax.code,
    taxRateId: tax.rate.id,
    ratePercent: tax.rate.ratePercent,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    discountPercent: line.discountPercent,
    taxableCharge: line.taxableCharge,
    net: calc.net,
    tax: calc.tax,
    gross: calc.gross,
    deductibleTax: calc.deductibleTax,
    orderId: command.orderId,
    orderLineId: line.orderLineId,
    expectedNet: match ? match.expectedNet : null,
    matchStatus: match ? (match.withinTolerance ? "matched" : "exception") : "notApplicable",
  };
}

export function invoiceDraft(
  command: TradeInvoiceCommand,
  external: string,
  journalLines: JournalInputLine[],
): JournalDraft {
  return {
    id: command.documentId,
    revision: 0,
    sourceRef: `TRADE-${command.side}-INV:${command.documentId}`,
    date: command.accountingDate,
    documentDate: command.documentDate,
    taxDate: command.taxDate,
    memo: `${command.side} invoice ${external}`.slice(0, 200),
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: command.headerDimensions,
    lines: journalLines,
  };
}
