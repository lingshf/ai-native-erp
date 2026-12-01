// FX-05 (fx design §5.2, §13.3): the side-table rows a foreign invoice or credit note writes, and
// the stored invoice amounts a credit inherits. Accounting-currency documents write none of them.

/** The fx_rates row a document was converted with; `rateE8` is the rate × 10^8. */
export interface FxSnapshot {
  readonly rateType: "spot" | "closing";
  readonly currency: string;
  readonly validFrom: string;
  readonly version: number;
  readonly rateE8: number;
  readonly factor: number;
}
/** One document line converted component by component (D734); `gross` is their sum. */
export interface FxAccLine {
  readonly net: number;
  readonly deductibleTax: number;
  readonly expenseTax: number;
  readonly gross: number;
}
export interface FxAccTotals {
  readonly netAccMinor: number;
  readonly taxAccMinor: number;
  readonly grossAccMinor: number;
}
/** A foreign invoice's fx_document_amounts row with its fx_document_line_amounts rows. */
export interface StoredFxDocument extends FxAccTotals {
  readonly snapshot: FxSnapshot;
  readonly lines: readonly ({ readonly lineId: string } & FxAccLine)[];
}
/** One journal_line_currency row: the original-currency amounts of a posted transaction line. */
export interface FxJournalLineRow {
  readonly entryId: string;
  readonly lineNo: number;
  readonly account: string;
  readonly debitTxnMinor: number;
  readonly creditTxnMinor: number;
}
/** Everything one foreign invoice (`document` set) or credit note (`document` null) writes. */
export interface FxTradeRows {
  readonly snapshot: FxSnapshot;
  readonly document: ({ readonly documentId: string } & Omit<StoredFxDocument, "snapshot">) | null;
  readonly item: { readonly itemId: string } & FxAccTotals;
  readonly journalLines: readonly FxJournalLineRow[];
}
export interface FxTradeAmountsRepository {
  /** Inserts in foreign-key order: document, its lines, the item, the journal lines. */
  insertFxTradeAmounts(company: string, rows: FxTradeRows): Promise<void>;
  fxDocumentAmounts(company: string, documentId: string): Promise<StoredFxDocument | null>;
}
