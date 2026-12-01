// FX-05 (fx design §5.2, §6.4): what a posted foreign trade document records besides its journal —
// the original amounts on its journal lines, its control segments and its side-table rows.
import type { DimensionMap, JournalPlan } from "@erp/core/domain";
import type { InvoiceFx } from "./trade-invoice-fx.ts";
import type { FxAccTotals, FxJournalLineRow, FxSnapshot, FxTradeRows } from "./trade-fx-amounts.ts";

/** Appended to a foreign document's fingerprint inputs; accounting documents add nothing. */
export const fxFingerprintInputs = (snapshot: FxSnapshot | undefined): unknown[] =>
  snapshot
    ? [
        [
          snapshot.rateType,
          snapshot.currency,
          snapshot.validFrom,
          snapshot.version,
          snapshot.rateE8,
          snapshot.factor,
        ],
      ]
    : [];

/**
 * Marks the transaction lines of the first planned journal with their original amounts; `txn`
 * maps a draft line index to the original-currency minor units merged into it.
 */
export function withTxnAmounts(
  plan: JournalPlan,
  currency: string,
  txn: ReadonlyMap<number, number>,
): JournalPlan {
  const [first, ...rest] = plan.journals;
  if (!first) return plan;
  const lines = first.lines.map((line, index) => {
    const minor = txn.get(index);
    if (minor === undefined) return line;
    const fx = {
      currency,
      debitTxnMinor: line.debit ? minor : 0,
      creditTxnMinor: line.debit ? 0 : minor,
    };
    return { ...line, fx };
  });
  return { ...plan, journals: [{ ...first, lines }, ...rest] };
}

/**
 * The open item's control segments in its own (original) currency. A line whose control amount
 * converts to 0 has no control line (zero conversion rule 3); its original gross joins the first
 * segment so the segments still add up to the item's gross. Accounting documents never have one.
 */
export function txnControlSegments(
  plan: JournalPlan,
  controlIndexes: readonly number[],
  gross: number,
): { dimensions: DimensionMap; gross: number }[] {
  const segments = controlIndexes.map((index) => {
    const line = plan.journals[0].lines[index];
    const fx = line.fx;
    return {
      dimensions: line.dimensions,
      gross: fx ? fx.debitTxnMinor + fx.creditTxnMinor : line.debit + line.credit,
    };
  });
  const unposted = gross - segments.reduce((sum, segment) => sum + segment.gross, 0);
  if (unposted !== 0 && segments.length > 0)
    segments[0] = { ...segments[0], gross: segments[0].gross + unposted };
  return segments;
}

/** journal_line_currency rows of a posted plan marked by {@link withTxnAmounts}. */
function journalLineRows(entryId: string, plan: JournalPlan): FxJournalLineRow[] {
  return (plan.journals[0]?.lines ?? []).flatMap((line, index) =>
    line.fx
      ? [
          {
            entryId,
            lineNo: index + 1,
            account: line.account,
            debitTxnMinor: line.fx.debitTxnMinor,
            creditTxnMinor: line.fx.creditTxnMinor,
          },
        ]
      : [],
  );
}

/** The side-table rows of one posted foreign document; `document` is set for invoices only. */
export function fxTradeRows(
  snapshot: FxSnapshot,
  itemId: string,
  totals: FxAccTotals,
  posted: { readonly entryId: string; readonly plan: JournalPlan },
  document: FxTradeRows["document"],
): FxTradeRows {
  const { netAccMinor, taxAccMinor, grossAccMinor } = totals;
  return {
    snapshot,
    document,
    item: { itemId, netAccMinor, taxAccMinor, grossAccMinor },
    journalLines: journalLineRows(posted.entryId, posted.plan),
  };
}

/** A foreign invoice's rows: the document, its lines (zero lines included), item and journal. */
export function invoiceFxRows(
  record: {
    readonly documentId: string;
    readonly journalId: string;
    readonly lines: readonly { readonly lineId: string }[];
  },
  fx: InvoiceFx,
  plan: JournalPlan,
): FxTradeRows {
  const { netAccMinor, taxAccMinor, grossAccMinor } = fx.view;
  const totals = { netAccMinor, taxAccMinor, grossAccMinor };
  const lines = fx.lines.map((line, index) => ({ lineId: record.lines[index].lineId, ...line }));
  const document = { documentId: record.documentId, ...totals, lines };
  const posted = { entryId: record.journalId, plan };
  return fxTradeRows(fx.snapshot, record.documentId, totals, posted, document);
}
