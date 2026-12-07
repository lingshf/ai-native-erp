import { DomainError, checkedCode, checkedPage, type Page, type PageQuery } from "@erp/core/domain";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";

export type InventoryMovementKind =
  | "receipt"
  | "issue"
  | "receipt_reversal"
  | "issue_reversal"
  | "purchase_return"
  | "sales_return"
  | "purchase_return_reversal"
  | "sales_return_reversal"
  | "count_surplus"
  | "count_shortage"
  | "count_surplus_reversal"
  | "count_shortage_reversal";
export interface InventoryBalance {
  readonly product: string;
  readonly name: string;
  readonly quantityMicros: number;
  readonly valueMinor: number;
}
/** One movement with signed quantity and cost (in positive) and the balance after it. */
export interface InventoryMovementLine {
  readonly sequence: number;
  readonly kind: InventoryMovementKind;
  readonly accountingDate: string;
  /** INV-14 (§16.7): the invoice columns are null on count movements, the count columns otherwise. */
  readonly documentId: string | null;
  readonly side: "AP" | "AR" | null;
  readonly externalNo: string | null;
  readonly countId: string | null;
  readonly countNumber: string | null;
  readonly quantityMicros: number;
  readonly costMinor: number;
  readonly balanceQuantityMicros: number;
  readonly balanceValueMinor: number;
}
export interface InventoryLayerLine {
  readonly sequence: number;
  readonly receivedOn: string;
  readonly inventoryAccount: string;
  readonly originalQuantityMicros: number;
  readonly originalCostMinor: number;
  readonly remainingQuantityMicros: number;
  readonly remainingCostMinor: number;
}
/** One movement kind's count and signed totals up to a day (in positive, out negative). */
export interface InventoryKindTotal {
  readonly kind: InventoryMovementKind;
  readonly count: number;
  /** Exact: a kind's sum can pass 2^53, or 2^63, even when every movement and the balance fit. */
  readonly quantityMicros: bigint;
  readonly costMinor: bigint;
}
/** AI-15 (D995): what the `inventoryItem` interpretation reads besides the balance. */
export interface InventoryInterpretFacts {
  /** Only kinds that occur up to `asOf`, in no particular order. */
  readonly kinds: readonly InventoryKindTotal[];
  /** The first `layerLimit` current layers with quantity left, by sequence. */
  readonly layers: readonly InventoryLayerLine[];
  readonly openLayers: number;
  readonly exhaustedLayers: number;
}
/** `asOf` absent means now (open layers); present means signed movements up to that day. */
export interface InventoryListQuery extends PageQuery {
  readonly asOf?: string;
  readonly prefix?: string;
}
export interface InventoryMovementQuery extends PageQuery {
  readonly asOf?: string;
}

/** INV-06 read side; every method is a fixed number of statements, independent of page size. */
export interface InventoryPageRepository {
  isStockProduct(company: string, product: string): Promise<boolean>;
  inventoryPage(company: string, query: InventoryListQuery): Promise<Page<InventoryBalance>>;
  inventoryBalance(
    company: string,
    product: string,
    asOf: string | undefined,
  ): Promise<InventoryBalance | null>;
  inventoryMovementPage(
    company: string,
    product: string,
    query: InventoryMovementQuery,
  ): Promise<Page<InventoryMovementLine>>;
  inventoryLayerPage(
    company: string,
    product: string,
    query: PageQuery,
  ): Promise<Page<InventoryLayerLine>>;
  /** Two statements: one GROUP BY kind, one for the first layers and the layer counts. */
  inventoryInterpretFacts(
    company: string,
    product: string,
    asOf: string | undefined,
    layerLimit: number,
  ): Promise<InventoryInterpretFacts>;
}

const dayPattern = /^\d{4}-\d{2}-\d{2}$/u;
const movementCursor = /^\d{4}-\d{2}-\d{2}\.[1-9]\d{0,15}$/u;
const layerCursor = /^[1-9]\d{0,15}$/u;

function invalid(): never {
  throw new DomainError("INVALID_INPUT");
}
/** INVALID_INPUT unless `value` is absent or a real `YYYY-MM-DD` day. */
export function checkedInventoryDay(value: string | undefined): void {
  if (value === undefined) return;
  if (
    !dayPattern.test(value) ||
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) !== value
  )
    invalid();
}
function checkedCursor(cursor: string | undefined, pattern: RegExp): void {
  if (cursor !== undefined && !pattern.test(cursor)) invalid();
}
function required<T>(value: T | null): T {
  if (value === null) throw new DomainError("NOT_FOUND");
  return value;
}

/** INV-06: on-hand list, one product's balance, its movement ledger and its open cost layers. */
export class InventoryService {
  private readonly store: MasterDataStore;
  constructor(store: MasterDataStore) {
    this.store = store;
  }

  async balances(company: string, query: InventoryListQuery): Promise<Page<InventoryBalance>> {
    checkedPage(query);
    checkedInventoryDay(query.asOf);
    if (query.prefix !== undefined) checkedCode(query.prefix);
    if (query.cursor !== undefined) checkedCode(query.cursor);
    return this.readCompany(company, (repo) => repo.inventoryPage(company, query));
  }

  async balance(company: string, product: string, asOf?: string): Promise<InventoryBalance> {
    checkedCode(product);
    checkedInventoryDay(asOf);
    return this.readCompany(company, async (repo) =>
      required(await repo.inventoryBalance(company, product, asOf)),
    );
  }

  async movements(
    company: string,
    product: string,
    query: InventoryMovementQuery,
  ): Promise<Page<InventoryMovementLine>> {
    checkedPage(query);
    checkedInventoryDay(query.asOf);
    checkedCursor(query.cursor, movementCursor);
    return this.readStock(company, product, (repo) =>
      repo.inventoryMovementPage(company, product, query),
    );
  }

  async layers(
    company: string,
    product: string,
    query: PageQuery,
  ): Promise<Page<InventoryLayerLine>> {
    checkedPage(query);
    checkedCursor(query.cursor, layerCursor);
    return this.readStock(company, product, (repo) =>
      repo.inventoryLayerPage(company, product, query),
    );
  }

  /** Reads after confirming the company exists; a missing company is NOT_FOUND. */
  private readCompany<T>(
    company: string,
    work: (repo: MasterDataRepository) => Promise<T>,
  ): Promise<T> {
    checkedCode(company);
    return this.store.read(async (repo) => {
      required(await repo.company(company));
      return work(repo);
    });
  }

  /** Reads after confirming `product` is a stock product of the company; otherwise NOT_FOUND. */
  private readStock<T>(
    company: string,
    product: string,
    work: (repo: MasterDataRepository) => Promise<T>,
  ): Promise<T> {
    checkedCode(product);
    return this.readCompany(company, async (repo) => {
      if (!(await repo.isStockProduct(company, product))) throw new DomainError("NOT_FOUND");
      return work(repo);
    });
  }
}
