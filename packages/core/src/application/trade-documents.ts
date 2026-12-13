import {
  DomainError,
  addTradeDays,
  assertTradeAccount,
  calculateTrade,
  checkedCode,
  checkedJournalId,
  checkedPage,
  checkedTradeInvoice,
  checkedTradeOrder,
  checkedTradeSettlement,
  checkedTradeAction,
  tradeSegments,
  formatMicros,
  normalizeExternalInvoice,
  selectTradeTax,
  tradeDocumentError,
  tradeEffective,
  tradeOrderInvoicingStatuses,
  type Account,
  type OpenItem,
  type Page,
  type PageQuery,
  type PoMatch,
  type TradeAccountRole,
  type TradeCalculation,
  type TradeConfig,
  type TradeDocumentLine,
  type TradeDocumentRecord,
  type TradeDocumentSummary,
  type TradeInvoiceCommand,
  type TradeInvoiceConfirm,
  type TradeInventoryPlan,
  type TradeInvoiceReceipt,
  type TradeLineMatch,
  type TradeOrder,
  type TradeOrderCommand,
  type TradeOrderInvoicingStatus,
  type TradeOrderPreview,
  type TradeOrderSummary,
  type TradeSide,
  type TradeSettlementCommand,
  type TradeSettlementAllocation,
  type TradeSettlementReceipt,
  type TradePaymentRecord,
  type TradeActionCommand,
  type TradeActionConfirm,
  type TradeActionPreview,
  type TradeActionReceipt,
  type TradeActionRecord,
  type TradeCreditLine,
  type TradeReportQuery,
  type TradeFxInvoiceAmounts,
  type TradeFxSettlement,
} from "@erp/core/domain";
import { readTradeReport, readTradeReconciliation, tradeReportDates } from "./trade-reporting.ts";
import { readTradeItemDetail, required } from "./trade-item-detail.ts";
import { prepareTradeAction } from "./trade-adjustments.ts";
import { fxActionRows } from "./trade-action-fx.ts";
import { withRealizedEffect } from "./trade-fx-effects.ts";
import { readInvoiceDetail } from "./trade-invoice-detail.ts";
import { invoiceAccountRoleInputs } from "./trade-invoice-account-roles.ts";
import { calculateInvoice, type InvoiceResolvedLine } from "./trade-invoice-calculation.ts";
import { writeTradeInventory } from "./trade-inventory-return-write.ts";
import { invoiceLineAccount } from "./trade-inventory-lines.ts";
import {
  inventoryReceiptField,
  planInvoiceInventory,
  writeInvoiceInventory,
} from "./trade-inventory-invoice.ts";
import { inventoryIssueAccountUses } from "./trade-inventory-journal.ts";
import { invoiceDraft, invoiceJournalLines } from "./trade-invoice-journal.ts";
import {
  checkedExpectedRate,
  documentCurrency,
  invoicePosting,
  sameRate,
  type DocumentCurrency,
  type ExpectedRate,
  type InvoiceFx,
} from "./trade-invoice-fx.ts";
import {
  fxFingerprintInputs,
  fxTradeRows,
  invoiceFxRows,
  txnControlSegments,
  withTxnAmounts,
} from "./trade-fx-rows.ts";
import { invoicePoMatch, matchInvoiceOrder } from "./trade-invoice-order-match.ts";
import {
  assertNewSettlementPayment,
  settlementSelections,
  settlementTotals,
} from "./trade-settlement-allocation.ts";
import {
  checkSettlementDimensions,
  settlementAccountRoleInputs,
  settlementDraft,
  settlementJournalLines,
} from "./trade-settlement-journal.ts";
import {
  settlementCurrency,
  settlementFxRows,
  settlementFxView,
  settlementPosting,
} from "./trade-settlement-fx.ts";
import { FxError } from "./fx-errors.ts";
import type { CashForecastQuery } from "@erp/core/contracts/cash-forecast";
import { readCashForecast } from "./cash-forecast.ts";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import { recordAiOrigin, withAiOrigin, type AiLabelled } from "./ai-origins.ts";

export type OpenItemWithStock = OpenItem & { readonly stockLines: readonly string[] };
export interface OpenItemQuery extends PageQuery {
  readonly party?: string;
  readonly status?: OpenItem["status"];
  /** FX-08b: only items in this document currency. */
  readonly currency?: string;
  /** AI-08 (D866): only items on this side. */
  readonly side?: TradeSide;
}
/** TORD-05: optional filters, combined with AND; the keyset stays on orderId. */
export interface TradeOrderListQuery extends PageQuery {
  readonly party?: string;
  readonly side?: TradeSide;
  readonly from?: string;
  readonly to?: string;
  /** TORD-06: stored invoicing status of the order. */
  readonly invoicing?: TradeOrderInvoicingStatus;
}
/** TINV-05: optional filters, combined with AND; the keyset stays on the sequence cursor. */
export interface TradeInvoiceListQuery extends PageQuery {
  readonly party?: string;
  readonly side?: TradeSide;
  /** Inclusive accounting-date range. */
  readonly from?: string;
  readonly to?: string;
}
/** AI-18 (D1021): the invoice list's applied filters without paging. */
export type TradeInvoiceListFilter = Omit<TradeInvoiceListQuery, keyof PageQuery>;
/**
 * AI-18 (D1021): one side × currency group of the invoice list under a filter, in minor units.
 * `remainingMinor` is the open items' current remaining gross; the five buckets split it exactly.
 * Amounts are exact bigints end to end (a sum may pass 2^53); only counts are numbers.
 */
export interface TradeInvoiceListSummaryRow {
  readonly side: TradeSide;
  readonly currency: string;
  readonly invoiceCount: number;
  readonly aiFilledCount: number;
  readonly grossMinor: bigint;
  readonly openCount: number;
  readonly settledCount: number;
  readonly cancelledCount: number;
  readonly cancelledGrossMinor: bigint;
  readonly remainingMinor: bigint;
  readonly notDueMinor: bigint;
  readonly overdue1_30Minor: bigint;
  readonly overdue31_60Minor: bigint;
  readonly overdue61_90Minor: bigint;
  readonly overdue91PlusMinor: bigint;
}
/** AI-18 (D1021) reuses this for `tradeInvoiceList`: the same party, side and day rules. */
export function checkedListFilters(query: TradeInvoiceListFilter): void {
  if (query.party !== undefined) checkedCode(query.party);
  if (query.side !== undefined && query.side !== "AP" && query.side !== "AR")
    tradeDocumentError("side", "shape");
  if (query.from !== undefined) checkedOrderDay(query.from, "from");
  if (query.to !== undefined) checkedOrderDay(query.to, "to");
  if (query.from !== undefined && query.to !== undefined && query.from > query.to)
    tradeDocumentError("to", "shape");
}
/** AI-19 (D1026): the order list's applied filters without paging. */
export type TradeOrderListFilter = Omit<TradeOrderListQuery, keyof PageQuery>;
/**
 * AI-19 (D1026): one side × currency group of the order list under a filter, in minor units.
 * The three invoicing counts add up to `orderCount` and their gross amounts to `grossMinor`.
 * Amounts are exact bigints end to end (a sum may pass 2^53); only counts are numbers.
 */
export interface TradeOrderListSummaryRow {
  readonly side: TradeSide;
  readonly currency: string;
  readonly orderCount: number;
  readonly aiFilledCount: number;
  readonly lineCount: number;
  readonly netMinor: bigint;
  readonly taxMinor: bigint;
  readonly grossMinor: bigint;
  readonly noneCount: number;
  readonly partialCount: number;
  readonly fullCount: number;
  readonly noneGrossMinor: bigint;
  readonly partialGrossMinor: bigint;
  readonly fullGrossMinor: bigint;
}
/** TORD-05 / TORD-06, reused by AI-19 `tradeOrderList`: the list filters plus the stored status. */
export function checkedOrderListFilters(filter: TradeOrderListFilter): void {
  checkedListFilters(filter);
  if (
    filter.invoicing !== undefined &&
    !(tradeOrderInvoicingStatuses as readonly string[]).includes(filter.invoicing)
  )
    tradeDocumentError("invoicing", "shape");
}
function checkedOrderDay(day: string, path: string): void {
  const time = Date.parse(`${day}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d\d-\d\d$/u.test(day) ||
    Number.isNaN(time) ||
    new Date(time).toISOString().slice(0, 10) !== day
  )
    tradeDocumentError(path, "shape");
}
export interface TradeDocumentRepository {
  tradeAction(company: string, id: string, byReceipt?: boolean): Promise<TradeActionRecord | null>;
  tradeItemActions(company: string, itemId: string): Promise<readonly TradeActionRecord[]>;
  tradeUndo(company: string, kind: "cancel" | "reverse", relatedId: string): Promise<boolean>;
  tradeItemSource(
    company: string,
    itemId: string,
  ): Promise<{
    readonly journalId: string;
    readonly originalId: string | null;
    /** M2-03b legacy opening item: no trade document; only settlement and apply may use it. */
    readonly opening: boolean;
  } | null>;
  /** Subset of itemIds that are M2-03b legacy opening items, in one query. */
  tradeOpeningItems(company: string, itemIds: readonly string[]): Promise<ReadonlySet<string>>;
  tradeCreditLines(company: string, invoiceId: string): Promise<readonly TradeCreditLine[]>;
  insertTradeItem(
    company: string,
    item: OpenItem,
    journalId: string,
    originalId: string | null,
  ): Promise<void>;
  changeOpenItem(company: string, before: OpenItem, after: OpenItem): Promise<void>;
  insertTradeAction(company: string, record: TradeActionRecord): Promise<void>;
  tradeOrder(company: string, orderId: string): Promise<TradeOrder | null>;
  tradeOrderLatestDate(company: string, orderId: string): Promise<string>;
  insertTradeOrder(company: string, order: TradeOrder): Promise<void>;
  /** One statement per page: keyset on orderId (party filter via trade_orders_party), line totals grouped in storage. */
  tradeOrderPage(company: string, query: TradeOrderListQuery): Promise<Page<TradeOrderSummary>>;
  /**
   * Exact invoiced quantity in micros per requested order line, aggregated in storage, net of credit
   * notes; creditedMicros is the credited quantity already subtracted (TORD-08).
   */
  tradeOrderInvoiced(
    company: string,
    orderId: string,
    orderLineIds: readonly string[],
  ): Promise<
    readonly {
      readonly orderLineId: string;
      readonly micros: bigint;
      readonly creditedMicros: bigint;
    }[]
  >;
  /** Current configs, or with `at` each code's latest history snapshot recorded by then. */
  tradeConfigsByCodes<K extends TradeConfig["kind"]>(
    company: string,
    kind: K,
    codes: readonly string[],
    at?: string,
  ): Promise<readonly TradeConfig<K>[]>;
  tradeDocument(company: string, documentId: string): Promise<TradeDocumentRecord | null>;
  tradeDocumentByReceipt(company: string, key: string): Promise<TradeDocumentRecord | null>;
  tradeDocumentByExternal(
    company: string,
    party: string,
    normalized: string,
  ): Promise<string | null>;
  insertTradeDocument(company: string, document: TradeDocumentRecord): Promise<void>;
  /** One statement per page: sequence keyset (party filter via trade_documents_party). */
  tradeDocumentPage(
    company: string,
    query: TradeInvoiceListQuery,
  ): Promise<Page<TradeDocumentSummary>>;
  /**
   * AI-18 (D1021): one SQL statement grouping the list's invoices under `filter` by side and
   * currency, overdue days counted from `day`.
   */
  tradeInvoiceListSummary(
    company: string,
    filter: TradeInvoiceListFilter,
    day: string,
  ): Promise<readonly TradeInvoiceListSummaryRow[]>;
  /**
   * AI-19 (D1026): one SQL statement grouping the list's orders under `filter` by side and
   * currency, with the stored invoicing status split.
   */
  tradeOrderListSummary(
    company: string,
    filter: TradeOrderListFilter,
  ): Promise<readonly TradeOrderListSummaryRow[]>;
  openItem(company: string, itemId: string): Promise<OpenItem | null>;
  /**
   * FX-14 (D895): the immutable kind and side of these items in one query; only for filling the
   * realized direction of settlement receipts stored before FX-14.
   */
  openItemSides(
    company: string,
    itemIds: readonly string[],
  ): Promise<readonly Pick<OpenItem, "itemId" | "kind" | "side">[]>;
  /** §15.11 D707: each item with its invoice's stock line ids; empty for other items. */
  openItemPage(company: string, query: OpenItemQuery): Promise<Page<OpenItemWithStock>>;
  tradePayment(
    company: string,
    paymentId: string,
    byReceipt?: boolean,
  ): Promise<TradePaymentRecord | null>;
  insertTradePayment(company: string, record: TradePaymentRecord): Promise<void>;
  settleOpenItem(
    company: string,
    paymentId: string,
    receiptKey: string,
    journalId: string,
    day: string,
    at: string,
    allocation: TradeSettlementAllocation,
  ): Promise<void>;
  itemSettlements(company: string, itemId: string): Promise<readonly TradeSettlementReceipt[]>;
  latestSettlementDate(company: string, itemId: string): Promise<string>;
}
export interface TradeOrderInvoicing {
  readonly order: AiLabelled<TradeOrder>;
  readonly invoiced: readonly {
    readonly lineId: string;
    readonly invoicedQuantity: string;
    readonly creditedQuantity: string;
  }[];
}
export interface TradeInvoicePreview {
  readonly fingerprint: string;
  readonly side: TradeSide;
  readonly externalNoNormalized: string;
  readonly calculation: TradeCalculation;
  readonly poMatch: PoMatch;
  readonly matches: readonly TradeLineMatch[];
  readonly dueDate: string;
  readonly discountDate: string;
  readonly controlAccount: string;
  readonly inventory: TradeInventoryPlan;
  readonly journal: JournalPreview["plan"];
  /** Only on foreign-currency invoices. */
  readonly fx?: TradeFxInvoiceAmounts;
}
export interface TradeInvoiceDetail {
  readonly aiFilled: boolean;
  readonly actions: readonly TradeActionRecord[];
  readonly document: Omit<TradeDocumentRecord, "snapshot"> & { fx?: TradeFxInvoiceAmounts };
  readonly calculation: TradeCalculation;
  readonly matches: readonly TradeLineMatch[];
  readonly receipt: TradeInvoiceReceipt;
  readonly openItem: OpenItem;
  readonly settlements: readonly TradeSettlementReceipt[];
}
export interface TradeSettlementPreview {
  readonly fingerprint: string;
  readonly gross: number;
  readonly cash: number;
  readonly discount: number;
  readonly allocations: readonly TradeSettlementAllocation[];
  readonly journal: JournalPreview["plan"];
  /** Only on foreign-currency settlements (FX-06). */
  readonly fx?: TradeFxSettlement;
}
interface Prepared {
  readonly preview: TradeInvoicePreview;
  readonly journal: JournalPreview;
  readonly commandHash: string;
  readonly lines: readonly TradeDocumentLine[];
  readonly controlIndexes: readonly number[];
  readonly fx: InvoiceFx | null;
  readonly settlementTerms: {
    readonly discountPercent: string;
    readonly allowPartialDiscount: boolean;
  };
}
function cursorNumber(cursor: string | undefined): void {
  if (cursor !== undefined && !/^[1-9]\d{0,15}$/u.test(cursor))
    tradeDocumentError("cursor", "shape");
}
type Repo = MasterDataRepository;

export class TradeDocumentService {
  private readonly store: MasterDataStore;
  private readonly journals: JournalService;
  private readonly tools: JournalTools;
  constructor(store: MasterDataStore, journals: JournalService, tools: JournalTools) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
  }
  report(company: string, query: TradeReportQuery) {
    return this.store.read((repo) => readTradeReport(repo, this.tools, company, query));
  }
  cashForecast(query: CashForecastQuery) {
    return this.store.read((repo) => this.cashForecastOn(repo, query));
  }
  /** FG27-A (D1185 ②): the forecast on a caller's read, for the `cashForecast` interpret scope. */
  cashForecastOn(repo: Repo, query: CashForecastQuery) {
    return readCashForecast(repo, this.tools, query);
  }
  reconciliation(company: string, month?: string) {
    return this.store.read((repo) => readTradeReconciliation(repo, this.tools, company, month));
  }
  itemDetail(company: string, id: string, month?: string) {
    checkedCode(company);
    checkedJournalId(id);
    const dates = tradeReportDates(month, this.tools.now());
    return this.store.read(
      async (repo) => (await readTradeItemDetail(repo, company, id, dates)).detail,
    );
  }
  async previewAction(command: TradeActionCommand): Promise<TradeActionPreview> {
    checkedTradeAction(command);
    return this.store.read((repo) => this.previewActionOn(repo, command));
  }
  /** AI-24 (D1079): the same read-only preview on a caller's open read (the interpretation's). */
  async previewActionOn(repo: Repo, command: TradeActionCommand): Promise<TradeActionPreview> {
    checkedTradeAction(command);
    return (await prepareTradeAction(repo, this.journals, this.tools, command)).preview;
  }
  async confirmAction(input: TradeActionConfirm): Promise<TradeActionReceipt> {
    if (
      input?.confirmation !== "POST" ||
      typeof input.fingerprint !== "string" ||
      !/^[0-9a-f]{64}$/u.test(input.fingerprint)
    )
      tradeDocumentError("fingerprint", "shape");
    checkedJournalId(input.idempotencyKey);
    checkedTradeAction(input.command);
    checkedExpectedRate(input.rate);
    const command = input.command;
    // §4.3: only an advance converts at its own rate; other kinds never name one, even on replay.
    if (input.rate !== undefined && command.kind !== "advance") tradeDocumentError("rate", "shape");
    return this.store.write(async (repo) => {
      const commandHash = this.tools.hash(["trade-action-v1", command]);
      const previous = await repo.tradeAction(command.company, input.idempotencyKey, true);
      if (previous) {
        const fx = previous.receipt.fx;
        if (
          previous.commandHash !== commandHash ||
          previous.receipt.fingerprint !== input.fingerprint ||
          (command.kind === "advance" &&
            !sameRate(fx && "rate" in fx ? fx.rate : undefined, input.rate))
        )
          tradeDocumentError("idempotencyKey", "idempotency", true);
        return (await withRealizedEffect.action(repo, command.company, previous)).receipt;
      }
      if (await repo.journalReceipt(command.company, input.idempotencyKey))
        tradeDocumentError("idempotencyKey", "idempotency", true);
      const confirming = { rate: input.rate };
      const prepared = await prepareTradeAction(
        repo,
        this.journals,
        this.tools,
        command,
        confirming,
      );
      if (prepared.preview.fingerprint !== input.fingerprint)
        tradeDocumentError("fingerprint", "stale", true);
      const posted = await this.journals.commit(repo, prepared.journal, input.idempotencyKey);
      const { journal: _, ...preview } = prepared.preview;
      const receipt: TradeActionReceipt = {
        ...preview,
        company: command.company,
        actionId: command.actionId,
        idempotencyKey: input.idempotencyKey,
        sourceRef: posted.sourceRef,
        journalIds: posted.journalIds,
        postedAt: posted.postedAt,
      };
      for (const change of receipt.changes) {
        if (change.before) await repo.changeOpenItem(command.company, change.before, change.after);
        else
          await repo.insertTradeItem(
            command.company,
            change.after,
            posted.journalIds[0],
            command.kind === "credit" ? command.invoiceId : null,
          );
      }
      if (prepared.fx) {
        const plan = { entryId: posted.journalIds[0], plan: prepared.journal.plan };
        const { snapshot, totals } = prepared.fx;
        const rows = fxTradeRows(snapshot, command.actionId, totals, plan, null);
        await repo.insertFxTradeAmounts(command.company, rows);
      }
      await repo.insertTradeAction(command.company, { command, commandHash, receipt });
      if (prepared.fxRows) {
        const { actionId, accountingDate } = command;
        const entry = posted.journalIds[0];
        const plan = prepared.journal.plan;
        const rows = fxActionRows(prepared.fxRows, actionId, accountingDate, entry, plan);
        await repo.insertFxActionRows(command.company, rows);
      }
      if (prepared.inventory)
        await writeTradeInventory(repo, prepared.inventory, posted.journalIds[0]);
      await repo.businessAudit(
        command.company,
        posted.sourceRef,
        `trade.${command.kind}.confirm`,
        {
          actionId: command.actionId,
          links: receipt.links,
          reason: "reason" in command ? command.reason : null,
        },
        posted.postedAt,
      );
      return receipt;
    });
  }
  async actions(company: string, itemId: string): Promise<readonly TradeActionRecord[]> {
    checkedCode(company);
    checkedJournalId(itemId);
    return this.store.read(async (repo) => {
      required(await repo.openItem(company, itemId));
      return withRealizedEffect.actions(
        repo,
        company,
        await repo.tradeItemActions(company, itemId),
      );
    });
  }
  private async prepareSettlement(
    repo: Repo,
    command: TradeSettlementCommand,
    confirming: { readonly rate?: ExpectedRate } | null = null,
  ) {
    await assertNewSettlementPayment(repo, command);
    const company = required(await repo.company(command.company));
    const currency = await settlementCurrency(repo, company, command.currency);
    const party = await this.config(
      repo,
      command.company,
      "tradeParty",
      command.party,
      command.accountingDate,
      "party",
    );
    const profileCode = command.side === "AP" ? party.data.apProfile : party.data.arProfile;
    if (profileCode === null) tradeDocumentError("party", "party");
    const profile = await this.config(
      repo,
      command.company,
      "tradeProfile",
      profileCode,
      command.accountingDate,
      "party",
    );
    if (profile.data.side !== command.side) tradeDocumentError("party", "party");
    if (await repo.journalSourceExists(command.company, `TRADE-PAY:${command.paymentId}`))
      tradeDocumentError("paymentId", "duplicate", true);
    const selections = await settlementSelections(repo, command);
    const { allocations, controls } = selections;
    const totals = settlementTotals(allocations);
    const { gross, cash, discount } = totals;
    const accounts = await this.accountRoles(
      repo,
      command.company,
      settlementAccountRoleInputs(command, profile, controls, totals),
    );
    const { cashAccount } = profile.data;
    const fx = await settlementPosting(
      repo,
      command,
      currency,
      selections,
      {
        cash,
        cashAccount,
      },
      confirming,
    );
    const { lines, controlLines, txn } = settlementJournalLines(
      command,
      profile,
      selections,
      totals,
      currency.company.scale,
      fx?.lines,
    );
    if (fx && lines.length === 0)
      throw new FxError("FX_AMOUNT_ZERO", { currency: command.currency });
    const journal = await this.journals.adapter("TRADE").plan(
      repo,
      command.company,
      settlementDraft(command, lines),
      lines.map(() => ({})),
    );
    checkSettlementDimensions(journal, controlLines);
    const commandHash = this.tools.hash(["trade-settlement-v1", command]);
    const fingerprint = this.tools.hash([
      "trade-settlement-preview-v1",
      commandHash,
      journal.fingerprint,
      controls,
      party,
      profile,
      accounts,
      ...(fx ? [...fxFingerprintInputs(fx.snapshot), fx.settings.revision] : []),
    ]);
    const preview: TradeSettlementPreview = {
      fingerprint,
      gross,
      cash,
      discount,
      allocations,
      journal: fx ? withTxnAmounts(journal.plan, command.currency, txn) : journal.plan,
      ...(fx && { fx: settlementFxView(fx) }),
    };
    return { journal, commandHash, preview, fx };
  }
  async previewSettlement(command: TradeSettlementCommand): Promise<TradeSettlementPreview> {
    checkedTradeSettlement(command);
    return this.store.read((repo) => this.previewSettlementOn(repo, command));
  }
  /** AI-23 (D1072): the same read-only preview on a caller's open read (the interpretation's). */
  async previewSettlementOn(
    repo: Repo,
    command: TradeSettlementCommand,
  ): Promise<TradeSettlementPreview> {
    checkedTradeSettlement(command);
    return (await this.prepareSettlement(repo, command)).preview;
  }
  async confirmSettlement(input: {
    readonly command: TradeSettlementCommand;
    readonly fingerprint: string;
    readonly idempotencyKey: string;
    readonly confirmation: "POST";
    readonly rate?: ExpectedRate;
  }): Promise<TradeSettlementReceipt> {
    if (
      input?.confirmation !== "POST" ||
      typeof input.fingerprint !== "string" ||
      !/^[0-9a-f]{64}$/u.test(input.fingerprint)
    )
      tradeDocumentError("fingerprint", "shape");
    checkedJournalId(input.idempotencyKey);
    checkedTradeSettlement(input.command);
    checkedExpectedRate(input.rate);
    const command = input.command;
    return this.store.write(async (repo) => {
      const previous = await repo.tradePayment(command.company, input.idempotencyKey, true);
      if (previous) {
        if (
          previous.commandHash !== this.tools.hash(["trade-settlement-v1", command]) ||
          previous.receipt.fingerprint !== input.fingerprint ||
          !sameRate(previous.receipt.fx?.rate, input.rate)
        )
          tradeDocumentError("idempotencyKey", "idempotency", true);
        return withRealizedEffect.settlement(repo, command.company, previous.receipt);
      }
      if (await repo.journalReceipt(command.company, input.idempotencyKey))
        tradeDocumentError("idempotencyKey", "idempotency", true);
      const prepared = await this.prepareSettlement(repo, command, { rate: input.rate });
      if (prepared.preview.fingerprint !== input.fingerprint)
        tradeDocumentError("fingerprint", "stale", true);
      const posted = await this.journals.commit(repo, prepared.journal, input.idempotencyKey);
      const { journal: _, ...preview } = prepared.preview;
      const receipt: TradeSettlementReceipt = {
        ...preview,
        company: command.company,
        paymentId: command.paymentId,
        idempotencyKey: input.idempotencyKey,
        sourceRef: posted.sourceRef,
        journalIds: posted.journalIds,
        postedAt: posted.postedAt,
      };
      await repo.insertTradePayment(command.company, {
        commandHash: prepared.commandHash,
        receipt,
      });
      for (const a of preview.allocations)
        await repo.settleOpenItem(
          command.company,
          command.paymentId,
          input.idempotencyKey,
          posted.journalIds[0],
          command.accountingDate,
          posted.postedAt,
          a,
        );
      if (prepared.fx) {
        const plan = prepared.preview.journal;
        const rows = settlementFxRows(prepared.fx, command, posted.journalIds[0], plan);
        await repo.insertFxSettlementRows(command.company, rows);
      }
      await repo.businessAudit(
        command.company,
        posted.sourceRef,
        "trade.settlement.confirm",
        {
          paymentId: command.paymentId,
          gross: preview.gross,
          cash: preview.cash,
          discount: preview.discount,
        },
        posted.postedAt,
      );
      return receipt;
    });
  }
  private async config<K extends TradeConfig["kind"]>(
    repo: Repo,
    company: string,
    kind: K,
    code: string,
    day: string,
    path: string,
  ): Promise<TradeConfig<K>> {
    const found = (await repo.tradeConfig(company, kind, code)) as TradeConfig<K> | null;
    if (!found || !tradeEffective(found as TradeConfig, day)) tradeDocumentError(path, "reference");
    return found;
  }
  private async party(repo: Repo, company: string, side: TradeSide, code: string, day: string) {
    const party = await this.config(repo, company, "tradeParty", code, day, "party");
    const profileCode = side === "AP" ? party.data.apProfile : party.data.arProfile;
    if (profileCode === null) tradeDocumentError("party", "party");
    const profile = await this.config(repo, company, "tradeProfile", profileCode, day, "party");
    if (profile.data.side !== side) tradeDocumentError("party", "party");
    const terms = await this.config(repo, company, "tradeTerms", party.data.terms, day, "party");
    return { party, profile, terms };
  }
  /** Resolves every line with one batched read per config kind, keyed by distinct codes. */
  private async resolveLines(
    repo: Repo,
    company: string,
    side: TradeSide,
    party: TradeConfig<"tradeParty">,
    lines: readonly { readonly product: string; readonly taxCode: string | null }[],
    day: string,
    taxDay: string,
  ) {
    const products = new Map(
      (
        await repo.tradeConfigsByCodes(company, "tradeProduct", [
          ...new Set(lines.map((line) => line.product)),
        ])
      ).map((product) => [product.code, product]),
    );
    type Checked = Omit<InvoiceResolvedLine, "tax">;
    const checked = new Map<string, Checked>();
    for (const [index, line] of lines.entries()) {
      if (checked.has(line.product)) continue;
      const path = `lines.${index}.product`;
      const product = products.get(line.product);
      if (!product || !tradeEffective(product, day)) tradeDocumentError(path, "reference");
      checked.set(line.product, { product, ...invoiceLineAccount(side, product, path) });
    }
    const taxCodes = new Set(
      [...checked.values()].flatMap(({ product }) =>
        party.data.allowedTaxCodes.filter((code) => product.data.allowedTaxCodes.includes(code)),
      ),
    );
    const taxes = await repo.tradeConfigsByCodes(company, "taxCode", [...taxCodes].sort());
    const resolved = lines.map((line, index) => {
      const { product, ...posting } = checked.get(line.product) as Checked;
      return {
        product,
        ...posting,
        tax: this.select(party, product, taxes, taxDay, line.taxCode, `lines.${index}`),
      };
    });
    return {
      resolved,
      configs: [...[...checked.values()].map((item) => item.product), ...taxes],
    };
  }
  /** Re-checks account roles at use time: accounts may be edited after configuration is saved. */
  private async accountRoles(
    repo: Repo,
    company: string,
    uses: readonly {
      code: string;
      role: TradeAccountRole;
      /** The alternate role applies only when this item is a legacy opening item. */
      alternate?: TradeAccountRole;
      openingItem?: string;
      side?: TradeSide;
      path: string;
    }[],
  ): Promise<readonly Account[]> {
    const accounts = await repo.accountsByCodes(company, [...new Set(uses.map((use) => use.code))]);
    const byCode = new Map(accounts.map((account) => [account.code, account]));
    // Looked up once and only after a primary role mismatch, so M1 items cost no extra query.
    let opening: ReadonlySet<string> | undefined;
    for (const use of uses) {
      try {
        try {
          assertTradeAccount(byCode.get(use.code) ?? null, use.role, use.side);
        } catch (error) {
          if (!(error instanceof DomainError) || !use.alternate || !use.openingItem) throw error;
          opening ??= await repo.tradeOpeningItems(
            company,
            uses.flatMap((item) => (item.openingItem ? [item.openingItem] : [])),
          );
          if (!opening.has(use.openingItem)) throw error;
          assertTradeAccount(byCode.get(use.code) ?? null, use.alternate, use.side);
        }
      } catch (error) {
        if (error instanceof DomainError) tradeDocumentError(use.path, "account");
        throw error;
      }
    }
    return accounts;
  }
  private select(
    party: TradeConfig<"tradeParty">,
    product: TradeConfig<"tradeProduct">,
    taxes: readonly TradeConfig<"taxCode">[],
    day: string,
    selected: string | null,
    path: string,
  ) {
    try {
      return selectTradeTax(party, product, taxes, day, selected ?? undefined);
    } catch (error) {
      if (
        error instanceof DomainError &&
        error.issue &&
        "scope" in error.issue &&
        error.issue.scope === "trade"
      )
        throw new DomainError(error.code, { ...error.issue, path: `${path}.${error.issue.path}` });
      throw error;
    }
  }
  /** The order or invoice currency: the accounting one or a registered, active one (FX-AC-3). */
  private async currency(repo: Repo, code: string, currency: string): Promise<DocumentCurrency> {
    return documentCurrency(repo, required(await repo.company(code)), currency);
  }

  /**
   * The resolve-and-calculate step shared by createOrder and previewOrder, so a preview and the
   * save that follows it get their amounts from the same code (TORD-04).
   */
  private async calculateOrder(
    repo: Repo,
    command: TradeOrderCommand,
    { company, scale }: DocumentCurrency,
  ) {
    const day = command.orderDate;
    const { party } = await this.party(repo, command.company, command.side, command.party, day);
    const taxes = (
      await this.resolveLines(repo, command.company, command.side, party, command.lines, day, day)
    ).resolved.map((item) => item.tax);
    return calculateTrade({
      side: command.side === "AP" ? "ap" : "ar",
      currency: command.currency,
      accountingCurrency: company.currency,
      scale,
      priceMode: command.priceIncludesTax ? "inclusive" : "exclusive",
      rounding: command.rounding,
      lines: command.lines.map((line, index) => ({
        id: line.lineId,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountPercent: line.discountPercent,
        taxableCharges: line.taxableCharge,
        tax: {
          code: taxes[index].tax.code,
          treatment:
            taxes[index].tax.data.mode === "ordinary" ? "standard" : taxes[index].tax.data.mode,
          ratePercent: taxes[index].rate.ratePercent,
          deductiblePercent: taxes[index].tax.data.deductiblePercent,
        },
      })),
    });
  }

  /** Read-only: never checks or reserves orderId; saving still answers 409 for a taken number. */
  async previewOrder(command: TradeOrderCommand): Promise<TradeOrderPreview> {
    checkedTradeOrder(command);
    return this.store.read(async (repo) => {
      const calculation = await this.priceOrder(repo, command);
      const lines = command.lines.map((line, index) => ({
        lineId: line.lineId,
        lineNo: index + 1,
        net: calculation.lines[index].net,
        tax: calculation.lines[index].tax,
        gross: calculation.lines[index].gross,
      }));
      const total = (key: "net" | "tax" | "gross") =>
        lines.reduce((sum, line) => sum + line[key], 0);
      return { lines, net: total("net"), tax: total("tax"), gross: total("gross") };
    });
  }

  async createOrder(command: TradeOrderCommand, aiFilled = false): Promise<AiLabelled<TradeOrder>> {
    checkedTradeOrder(command);
    const commandHash = this.orderHash(command);
    const { company, orderId } = command;
    return this.store.write(async (repo) => {
      const currency = await this.currency(repo, company, command.currency);
      const existing = await repo.tradeOrder(company, orderId);
      if (existing) {
        if (existing.commandHash !== commandHash) tradeDocumentError("orderId", "duplicate", true);
        return withAiOrigin(repo, company, "tradeOrder", orderId, existing);
      }
      const calculation = await this.calculateOrder(repo, command, currency);
      const order = await this.insertOrder(repo, command, calculation);
      await recordAiOrigin(repo, company, "tradeOrder", orderId, order.recordedAt, aiFilled);
      return { ...order, aiFilled };
    });
  }

  /** The idempotency hash of an order command; a converted quote's order uses it too (QUO-01). */
  orderHash(command: TradeOrderCommand): string {
    return this.tools.hash(["trade-order-v1", command]);
  }

  /** Checks the order's currency and prices a valid order inside the caller's transaction. */
  async priceOrder(repo: Repo, command: TradeOrderCommand): Promise<TradeCalculation> {
    const currency = await this.currency(repo, command.company, command.currency);
    return this.calculateOrder(repo, command, currency);
  }

  /** Stores a priced, not yet existing order and its audit inside the caller's write transaction. */
  async insertOrder(
    repo: Repo,
    command: TradeOrderCommand,
    calculation: TradeCalculation,
  ): Promise<TradeOrder> {
    const { company: _, lines, ...header } = command;
    const order: TradeOrder = {
      ...header,
      commandHash: this.orderHash(command),
      recordedAt: this.tools.now(),
      lines: lines.map((line, index) => ({
        ...line,
        lineNo: index + 1,
        net: calculation.lines[index].net,
        tax: calculation.lines[index].tax,
        gross: calculation.lines[index].gross,
      })),
    };
    await repo.insertTradeOrder(command.company, order);
    await repo.businessAudit(
      command.company,
      `TRADE-ORDER:${command.orderId}`,
      "trade.order.create",
      {
        commandHash: order.commandHash,
        side: command.side,
        party: command.party,
        lines: lines.length,
      },
      order.recordedAt,
    );
    return order;
  }

  /** `confirming` is null for a preview; a confirmation names the previewed rate (§4.3). */
  private async prepare(
    repo: Repo,
    command: TradeInvoiceCommand,
    confirming: { readonly rate?: ExpectedRate } | null = null,
  ): Promise<Prepared> {
    const commandHash = this.tools.hash(["trade-invoice-v1", command]);
    const currency = await this.currency(repo, command.company, command.currency);
    const company = currency.company;
    const day = command.accountingDate;
    const { party, profile, terms } = await this.party(
      repo,
      command.company,
      command.side,
      command.party,
      day,
    );
    // Tax rates follow taxDate; accounts and other configuration follow accountingDate.
    const { resolved, configs } = await this.resolveLines(
      repo,
      command.company,
      command.side,
      party,
      command.lines,
      day,
      command.taxDate,
    );
    const calculation = calculateInvoice(command, company, resolved, currency.scale);
    const lineAmounts = calculation.lines;
    const { posted, fx } = await invoicePosting(repo, command, currency, lineAmounts, confirming);
    const inventory = await planInvoiceInventory(repo, command, resolved, calculation, posted);
    const { order, matches } = await matchInvoiceOrder(repo, command, calculation);
    const poMatch = invoicePoMatch(command, order, matches);
    const { journalLines, master, controlIndexes, lines, txn } = invoiceJournalLines({
      command,
      party,
      profile,
      resolved,
      calculation,
      posted,
      matches,
      inventory,
      scale: company.scale,
    });
    const external = normalizeExternalInvoice(command.externalInvoice);
    const accounts = await this.accountRoles(repo, command.company, [
      ...invoiceAccountRoleInputs(command, profile, resolved, calculation),
      ...inventoryIssueAccountUses(inventory),
    ]);
    const draft = invoiceDraft(command, external, journalLines);
    const journal = await this.journals.adapter("TRADE").plan(repo, command.company, draft, master);
    const dueDate = addTradeDays(command.documentDate, terms.data.dueDays);
    const discountDate = addTradeDays(command.documentDate, terms.data.discountDays);
    const fingerprint = this.tools.hash([
      "trade-invoice-preview-v1",
      commandHash,
      journal.fingerprint,
      party,
      profile,
      terms,
      configs,
      accounts,
      order,
      matches,
      inventory,
      ...fxFingerprintInputs(fx?.snapshot),
    ]);
    return {
      commandHash,
      journal,
      lines,
      controlIndexes,
      fx,
      settlementTerms: {
        discountPercent: terms.data.discountPercent,
        allowPartialDiscount: terms.data.allowPartialDiscount,
      },
      preview: {
        fingerprint,
        side: command.side,
        externalNoNormalized: external,
        calculation,
        poMatch,
        matches,
        dueDate,
        discountDate,
        controlAccount: profile.data.controlAccount,
        inventory,
        journal: fx ? withTxnAmounts(journal.plan, command.currency, txn) : journal.plan,
        ...(fx && { fx: fx.view }),
      },
    };
  }
  private async unique(repo: Repo, command: TradeInvoiceCommand) {
    if (
      (await repo.openItem(command.company, command.documentId)) ||
      (await repo.tradeAction(command.company, command.documentId)) ||
      (await repo.tradePayment(command.company, command.documentId))
    )
      tradeDocumentError("documentId", "duplicate", true);
    if (
      await repo.tradeDocumentByExternal(
        command.company,
        command.party,
        normalizeExternalInvoice(command.externalInvoice),
      )
    )
      tradeDocumentError("externalInvoice", "duplicate", true);
    if (
      await repo.journalSourceExists(
        command.company,
        `TRADE-${command.side}-INV:${command.documentId}`,
      )
    )
      tradeDocumentError("documentId", "duplicate", true);
  }

  async preview(command: TradeInvoiceCommand): Promise<TradeInvoicePreview> {
    checkedTradeInvoice(command);
    return this.store.read(async (repo) => {
      await this.unique(repo, command);
      return (await this.prepare(repo, command)).preview;
    });
  }

  async confirm(input: TradeInvoiceConfirm): Promise<TradeInvoiceReceipt> {
    if (
      !input ||
      typeof input !== "object" ||
      input.confirmation !== "POST" ||
      typeof input.fingerprint !== "string" ||
      !/^[0-9a-f]{64}$/u.test(input.fingerprint)
    )
      tradeDocumentError("fingerprint", "shape");
    try {
      checkedJournalId(input.idempotencyKey);
    } catch {
      tradeDocumentError("idempotencyKey", "shape");
    }
    checkedTradeInvoice(input.command);
    checkedExpectedRate(input.rate);
    const command = input.command;
    return this.store.write(async (repo) => {
      const previous = await repo.tradeDocumentByReceipt(command.company, input.idempotencyKey);
      if (previous) {
        if (
          previous.commandHash !== this.tools.hash(["trade-invoice-v1", command]) ||
          previous.fingerprint !== input.fingerprint ||
          !sameRate(previous.snapshot.receipt.fx?.rate, input.rate)
        )
          tradeDocumentError("idempotencyKey", "idempotency", true);
        return previous.snapshot.receipt;
      }
      if (await repo.journalReceipt(command.company, input.idempotencyKey))
        tradeDocumentError("idempotencyKey", "idempotency", true);
      await this.unique(repo, command);
      const prepared = await this.prepare(repo, command, { rate: input.rate });
      if (prepared.preview.fingerprint !== input.fingerprint)
        tradeDocumentError("fingerprint", "stale", true);
      const journal = await this.journals.commit(repo, prepared.journal, input.idempotencyKey);
      const preview = prepared.preview;
      const controlLine = journal.journalIds.length
        ? prepared.journal.plan.journals[0].lines[prepared.controlIndexes[0]]
        : null;
      const receipt: TradeInvoiceReceipt = {
        company: command.company,
        documentId: command.documentId,
        idempotencyKey: input.idempotencyKey,
        fingerprint: input.fingerprint,
        sourceRef: journal.sourceRef,
        journalIds: journal.journalIds,
        poMatch: preview.poMatch,
        gross: preview.calculation.gross,
        postedAt: journal.postedAt,
        ...inventoryReceiptField(preview.inventory),
        ...(preview.fx && { fx: preview.fx }),
      };
      const record: TradeDocumentRecord = {
        documentId: command.documentId,
        side: command.side,
        party: command.party,
        externalNo: command.externalInvoice.trim(),
        externalNoNormalized: preview.externalNoNormalized,
        currency: command.currency,
        accountingDate: command.accountingDate,
        documentDate: command.documentDate,
        taxDate: command.taxDate,
        dueDate: preview.dueDate,
        discountDate: preview.discountDate,
        orderId: command.orderId,
        poMatch: preview.poMatch,
        exceptionReason: command.matchingException?.reason.trim() ?? null,
        net: preview.calculation.net,
        tax: preview.calculation.tax,
        gross: preview.calculation.gross,
        journalId: journal.journalIds[0],
        receiptKey: input.idempotencyKey,
        fingerprint: input.fingerprint,
        commandHash: prepared.commandHash,
        postedAt: journal.postedAt,
        controlAccount: preview.controlAccount,
        controlDimensions: controlLine?.dimensions ?? {},
        lines: prepared.lines,
        snapshot: {
          version: 1,
          command,
          calculation: preview.calculation,
          matches: preview.matches,
          receipt,
          settlementTerms: prepared.settlementTerms,
          controlSegments: tradeSegments(
            txnControlSegments(preview.journal, prepared.controlIndexes, preview.calculation.gross),
          ),
        },
      };
      await repo.insertTradeDocument(command.company, record);
      const { aiFilled } = input;
      await recordAiOrigin(
        repo,
        command.company,
        "tradeInvoice",
        record.documentId,
        record.postedAt,
        aiFilled,
      );
      if (prepared.fx) {
        const rows = invoiceFxRows(record, prepared.fx, preview.journal);
        await repo.insertFxTradeAmounts(command.company, rows);
      }
      const { company, documentId, accountingDate } = command;
      const posted = { company, documentId, accountingDate, journalId: record.journalId };
      await writeInvoiceInventory(repo, posted, preview.inventory);
      await repo.businessAudit(
        command.company,
        journal.sourceRef,
        "trade.invoice.confirm",
        {
          documentId: command.documentId,
          journalIds: journal.journalIds,
          fingerprint: input.fingerprint,
          poMatch: preview.poMatch,
          exceptionReason: record.exceptionReason,
        },
        journal.postedAt,
      );
      return receipt;
    });
  }

  async list(company: string, query: TradeInvoiceListQuery): Promise<Page<TradeDocumentSummary>> {
    checkedCode(company);
    checkedPage(query);
    cursorNumber(query.cursor);
    checkedListFilters(query);
    return this.store.read(async (repo) => {
      required(await repo.company(company));
      return repo.tradeDocumentPage(company, query);
    });
  }
  async detail(company: string, documentId: string): Promise<TradeInvoiceDetail> {
    checkedCode(company);
    if (typeof documentId !== "string" || !/^[0-9a-f-]{36}$/u.test(documentId))
      tradeDocumentError("documentId", "shape");
    return this.store.read((repo) => readInvoiceDetail(repo, company, documentId));
  }
  async order(company: string, orderId: string): Promise<AiLabelled<TradeOrder>> {
    checkedCode(company);
    checkedCode(orderId);
    return this.store.read(async (repo) => {
      const order = required(await repo.tradeOrder(company, orderId));
      return withAiOrigin(repo, company, "tradeOrder", orderId, order);
    });
  }
  /**
   * TINV-01: invoiced quantity per order line from the same tradeOrderInvoiced used by matching.
   * TORD-08: plus the credited quantity already netted out of it.
   */
  async orderInvoicing(company: string, orderId: string): Promise<TradeOrderInvoicing> {
    checkedCode(company);
    checkedCode(orderId);
    return this.store.read(async (repo) => {
      const order = required(await repo.tradeOrder(company, orderId));
      const invoiced = new Map(
        (
          await repo.tradeOrderInvoiced(
            company,
            order.orderId,
            order.lines.map((line) => line.lineId),
          )
        ).map((row) => [row.orderLineId, row]),
      );
      return {
        order: await withAiOrigin(repo, company, "tradeOrder", orderId, order),
        invoiced: order.lines.map((line) => {
          const row = invoiced.get(line.lineId);
          return {
            lineId: line.lineId,
            invoicedQuantity: formatMicros(row?.micros ?? 0n),
            creditedQuantity: formatMicros(row?.creditedMicros ?? 0n),
          };
        }),
      };
    });
  }
  async listOrders(company: string, query: TradeOrderListQuery): Promise<Page<TradeOrderSummary>> {
    checkedCode(company);
    checkedPage(query);
    if (query.cursor !== undefined) checkedCode(query.cursor);
    checkedOrderListFilters(query);
    return this.store.read(async (repo) => {
      required(await repo.company(company));
      return repo.tradeOrderPage(company, query);
    });
  }
  async openItems(company: string, query: OpenItemQuery): Promise<Page<OpenItem>> {
    checkedCode(company);
    checkedPage(query);
    if (query.party !== undefined) checkedCode(query.party);
    if (query.status !== undefined && !["open", "settled", "cancelled"].includes(query.status))
      tradeDocumentError("status", "shape");
    if (query.currency !== undefined && !/^[A-Z]{3}$/u.test(query.currency))
      tradeDocumentError("currency", "shape");
    if (query.side !== undefined && query.side !== "AP" && query.side !== "AR")
      tradeDocumentError("side", "shape");
    if (query.cursor !== undefined && !/^\d{4}-\d\d-\d\d\|[0-9a-f-]{36}$/u.test(query.cursor))
      tradeDocumentError("cursor", "shape");
    return this.store.read(async (repo) => {
      required(await repo.company(company));
      return repo.openItemPage(company, query);
    });
  }
}
