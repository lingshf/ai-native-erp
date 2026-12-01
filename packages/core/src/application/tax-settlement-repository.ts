import type {
  SettlementAccountBalances,
  TaxAccountBalances,
  TaxDetail,
  TaxSettlementGroup,
} from "@erp/core/domain";

// TAX-02 (tax design §3, §6, §9): storage of settings, position events, statements and claims.
// Storage only: business rules (R5, R8, R10, R13) belong to the TAX-03 service.

/** A settings revision; `boundarySequence` is the last event sequence when it was saved (R5). */
export interface TaxSettlementSettings {
  readonly revision: number;
  readonly boundarySequence: number;
  readonly settlementAccount: string;
  readonly paymentAccount: string;
  readonly recordedAt: string;
}

export type TaxEventKind = "statement" | "payment" | "cancel";

/** A stored position event, in sequence order; cancelled events stay and are linked by `cancels`. */
export interface TaxStoredEvent {
  readonly sequence: number;
  readonly eventId: string;
  readonly kind: TaxEventKind;
  readonly cancels: string | null;
  readonly taxPeriod: string | null;
  readonly accountingDate: string;
  readonly amountMinor: number;
  readonly settlementAccount: string;
  readonly journalId: string | null;
  readonly settingsRevision: number;
  readonly recordedAt: string;
}

/** A stored event with the cancel event that cancelled it, if any. */
export interface TaxEventView extends TaxStoredEvent {
  readonly cancelledBy: string | null;
}

export interface TaxSettingsInsert {
  readonly company: string;
  readonly settlementAccount: string;
  readonly paymentAccount: string;
  readonly recordedAt: string;
}

interface TaxEventInsert {
  readonly company: string;
  readonly eventId: string;
  readonly accountingDate: string;
  readonly settingsRevision: number;
  readonly recordedAt: string;
}

/** Every group of the plan, zero groups included; `journalId` is null for a zero statement (R6). */
export interface TaxStatementInsert extends TaxEventInsert {
  readonly taxPeriod: string;
  readonly amountMinor: number;
  readonly settlementAccount: string;
  readonly journalId: string | null;
  readonly groups: readonly TaxSettlementGroup[];
}

export interface TaxPaymentInsert extends TaxEventInsert {
  readonly amountMinor: number;
  readonly settlementAccount: string;
  readonly journalId: string;
}

/** The cancel copies amount and settlement account from the event it cancels (R13). */
export interface TaxCancelInsert extends TaxEventInsert {
  readonly cancels: string;
  readonly journalId: string | null;
}

/** Legacy tax lines of a tax period: not settled, listed as "not included" (R4). */
export interface TaxLegacyDetails {
  readonly count: number;
  /** Debit − credit. */
  readonly netMinor: number;
}

/** The ledger totals `reconcileTax` compares (§6). */
export interface TaxReconciliationParts {
  readonly taxAccounts: readonly TaxAccountBalances[];
  readonly settlementAccounts: readonly SettlementAccountBalances[];
}

export interface TaxSettlementRepository {
  /** Unclaimed TRADE lines on tax accounts whose entry `tax_date` is in `taxPeriod` (R1–R3). */
  taxUnsettledDetails(company: string, taxPeriod: string): Promise<TaxDetail[]>;
  taxLegacyDetails(company: string, taxPeriod: string): Promise<TaxLegacyDetails>;
  /** Tax periods before `taxPeriod` that still have unclaimed details, oldest first (R12). */
  taxEarlierUnsettledPeriods(company: string, taxPeriod: string): Promise<string[]>;
  taxPositionEvents(company: string): Promise<TaxStoredEvent[]>;
  /** Up to limit events before eforeSequence (all when null), newest first. */
  taxEventsPage(
    company: string,
    beforeSequence: number | null,
    limit: number,
  ): Promise<TaxEventView[]>;
  taxEvent(company: string, eventId: string): Promise<TaxStoredEvent | null>;
  /** R5: whether any current or historical tax code version uses the account. */
  taxCodeAccountUsed(company: string, account: string): Promise<boolean>;
  /** The latest settings revision, or null before the first save. */
  taxSettlementSettings(company: string): Promise<TaxSettlementSettings | null>;
  taxReconciliationParts(company: string): Promise<TaxReconciliationParts>;
  insertTaxSettings(input: TaxSettingsInsert): Promise<TaxSettlementSettings>;
  /** Each insert returns the new event's sequence. */
  insertTaxStatement(input: TaxStatementInsert): Promise<number>;
  insertTaxPayment(input: TaxPaymentInsert): Promise<number>;
  /** Writes the cancel event and releases the cancelled statement's claims. */
  insertTaxCancel(input: TaxCancelInsert): Promise<number>;
}
