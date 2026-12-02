// INV-17a (D806): the count port the stocktake service needs, run inside the master-data store's
// transaction. Types only; infra `storage/inventory-count-repository.ts` implements it over the
// INV-14 count storage.
import type { JournalPlan, Page } from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import type { InventoryMovement } from "./trade-inventory-repository.ts";

export type InventoryCountState = "submitted" | "posted" | "rejected" | "cancelled";
export type InventoryCountEventKind = "approved" | "rejected" | "cancelled";

export interface InventoryCountHeader {
  readonly company: string;
  readonly countId: string;
  /** `SC-` and six digits, per company. */
  readonly number: string;
  readonly countDate: string;
  readonly note: string;
  readonly commandHash: string;
  readonly recordedAt: string;
}
export interface InventoryCountLine {
  readonly lineNo: number;
  readonly product: string;
  /** §16.3: the book quantity on the count date, read once at submission. */
  readonly bookQuantityMicros: number;
  readonly countedQuantityMicros: number;
  /** §16.5: the manual total cost of a surplus line; null uses the latest layer. */
  readonly surplusCostMinor: number | null;
}
export interface InventoryCountEvent {
  readonly company: string;
  readonly countId: string;
  readonly kind: InventoryCountEventKind;
  readonly accountingDate: string | null;
  /** Null when nothing was posted (every line without difference) and for rejections. */
  readonly journalId: string | null;
  readonly reason: string | null;
  readonly receiptKey: string;
  readonly recordedAt: string;
}
export interface InventoryCountSummary extends InventoryCountHeader {
  readonly state: InventoryCountState;
  readonly lineCount: number;
  readonly differenceCount: number;
  readonly accountingDate: string | null;
}
export interface InventoryCountRecord extends InventoryCountSummary {
  readonly events: readonly InventoryCountEvent[];
}
export type InventoryLatestLayer = {
  readonly sequence: number;
  readonly originalQuantityMicros: number;
  readonly originalCostMinor: number;
};
export interface InventoryCountLinesQuery {
  readonly cursor?: string;
  readonly onlyDifferences: boolean;
  readonly limit: number;
}
export interface InventoryCountPageQuery {
  readonly state?: InventoryCountState;
  readonly cursor?: string;
  readonly limit: number;
}

export interface InventoryCountRepository {
  insertCount(header: InventoryCountHeader, lines: readonly InventoryCountLine[]): Promise<void>;
  insertCountEvent(event: InventoryCountEvent): Promise<void>;
  readCount(company: string, countId: string): Promise<InventoryCountRecord | null>;
  countLines(
    company: string,
    countId: string,
    query: InventoryCountLinesQuery,
  ): Promise<Page<InventoryCountLine>>;
  countPage(company: string, query: InventoryCountPageQuery): Promise<Page<InventoryCountSummary>>;
  /** §16.3: the quantity on hand at the end of `day`, per product (0 when never moved). */
  bookAsOf(
    company: string,
    products: readonly string[],
    day: string,
  ): Promise<ReadonlyMap<string, number>>;
  /** §16.5: each product's highest-sequence receipt, sales return or surplus layer. */
  latestLayers(
    company: string,
    products: readonly string[],
  ): Promise<ReadonlyMap<string, InventoryLatestLayer>>;
  countMovements(company: string, countId: string): Promise<InventoryMovement[]>;
  /** The company's next free count number (`SC-000001` first). */
  nextCountNumber(company: string): Promise<string>;
}

/** D806: the repository a store transaction hands to the work, count port included. */
export type InventoryCountScope = MasterDataRepository & InventoryCountRepository;
export interface InventoryCountStore {
  read<T>(work: (repository: InventoryCountScope) => Promise<T>): Promise<T>;
  write<T>(work: (repository: InventoryCountScope) => Promise<T>): Promise<T>;
}

/** INV-17 decision 1: the service commands; 17b's contract checks their shape. */
export interface SubmitInventoryCount {
  readonly company: string;
  readonly countId: string;
  readonly countDate: string;
  readonly note: string;
  readonly lines: readonly {
    readonly product: string;
    readonly countedQuantity: string;
    readonly surplusCost?: string | null;
  }[];
}
export interface ApproveInventoryCount {
  readonly company: string;
  readonly countId: string;
  readonly accountingDate: string;
  readonly acknowledgeSimulated: boolean;
  /** The preview's fingerprint; required by `approve`, ignored by `previewApprove`. */
  readonly fingerprint?: string;
}
export interface RejectInventoryCount {
  readonly company: string;
  readonly countId: string;
  readonly reason: string;
}
export interface CancelInventoryCount {
  readonly company: string;
  readonly countId: string;
  readonly accountingDate: string;
  readonly fingerprint?: string;
}
/** D823: how many differing lines one direction moves and their cost, zero-cost lines included. */
export interface CountDirectionTotal {
  readonly lines: number;
  readonly costMinor: number;
}
export interface CountPreviewSummary {
  readonly shortage: CountDirectionTotal;
  readonly surplus: CountDirectionTotal;
}
/** What a preview shows and its action re-checks (§16.9): the fingerprint and journal plan. */
export interface InventoryCountPreview {
  readonly fingerprint: string;
  readonly journal: JournalPlan | null;
  readonly summary: CountPreviewSummary;
}
