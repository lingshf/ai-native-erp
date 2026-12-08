import {
  DomainError,
  businessDay,
  checkedCode,
  checkedConversionDate,
  checkedConvertible,
  checkedPage,
  checkedQuoteConversion,
  checkedTradeQuote,
  quoteOrderCommand,
  quoteStatus,
  tradeDocumentError,
  type Page,
  type PageQuery,
  type TradeCalculation,
  type TradeOrder,
  type TradeOrderPreview,
  type TradeQuote,
  type TradeQuoteCommand,
  type TradeQuoteConvertCommand,
  type TradeQuoteSummary,
  type WithQuoteStatus,
} from "@erp/core/domain";
import type { JournalTools } from "./journals.ts";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import type { TradeDocumentService } from "./trade-documents.ts";
import { recordAiOrigin, withAiOrigin, type AiLabelled } from "./ai-origins.ts";

export type LabelledQuote = AiLabelled<WithQuoteStatus<TradeQuote>>;

export interface TradeQuoteConversionRecord {
  readonly quoteId: string;
  readonly orderId: string;
  readonly commandHash: string;
  readonly recordedAt: string;
}
export interface TradeQuoteRepository {
  /** The quote with its lines and, once converted, its order number. */
  tradeQuote(company: string, quoteId: string): Promise<TradeQuote | null>;
  tradeQuoteConversion(
    company: string,
    quoteId: string,
  ): Promise<TradeQuoteConversionRecord | null>;
  insertTradeQuote(company: string, quote: TradeQuote): Promise<void>;
  insertTradeQuoteConversion(company: string, record: TradeQuoteConversionRecord): Promise<void>;
  /** One statement per page: keyset on quoteId, line totals grouped in storage. */
  tradeQuotePage(company: string, query: PageQuery): Promise<Page<TradeQuoteSummary>>;
  /**
   * AI-20 (D1032): one SQL statement grouping all the company's quotes by currency, each quote's
   * status derived on business day `day` by the same rule as `quoteStatus`.
   */
  tradeQuoteListSummary(company: string, day: string): Promise<readonly TradeQuoteListSummaryRow[]>;
}
/**
 * AI-20 (D1032): one currency group of the quote list, in minor units. The three status counts add
 * up to `quoteCount` and their gross amounts to `grossMinor`. Amounts are exact bigints end to end
 * (a sum may pass 2^53); only counts are numbers.
 */
export interface TradeQuoteListSummaryRow {
  readonly currency: string;
  readonly quoteCount: number;
  readonly aiFilledCount: number;
  readonly lineCount: number;
  readonly netMinor: bigint;
  readonly taxMinor: bigint;
  readonly grossMinor: bigint;
  readonly openCount: number;
  readonly expiredCount: number;
  readonly convertedCount: number;
  readonly openGrossMinor: bigint;
  readonly expiredGrossMinor: bigint;
  readonly convertedGrossMinor: bigint;
}

function required<T>(value: T | null): T {
  if (value === null) throw new DomainError("NOT_FOUND");
  return value;
}

/**
 * The one quote read (D1012): the quote with its status on business day `day` and its AI label.
 * An unknown quote or one of another company is NOT_FOUND. The read endpoint and the `tradeQuote`
 * interpretation both call it inside their own read transaction.
 */
export async function readLabelledQuote(
  repo: MasterDataRepository,
  company: string,
  quoteId: string,
  day: string,
): Promise<LabelledQuote> {
  const quote = required(await repo.tradeQuote(company, quoteId));
  const labelled = { ...quote, status: quoteStatus(quote, day) };
  return withAiOrigin(repo, company, "tradeQuote", quoteId, labelled);
}
// A quote prices like the sales order it describes, dated on the quote date.
const quoteAsOrder = (command: TradeQuoteCommand) =>
  quoteOrderCommand(command.company, command, {
    orderId: command.quoteId,
    orderDate: command.quoteDate,
  });

/**
 * QUO-01 sales quotes: added once, never changed, and converted to at most one sales order.
 * Pricing and order creation are the order service's, so a quote and its order share the rules.
 */
export class TradeQuoteService {
  private readonly store: MasterDataStore;
  private readonly orders: TradeDocumentService;
  private readonly tools: JournalTools;
  constructor(store: MasterDataStore, orders: TradeDocumentService, tools: JournalTools) {
    this.store = store;
    this.orders = orders;
    this.tools = tools;
  }

  /** Read-only: never checks or reserves quoteId. */
  async previewQuote(command: TradeQuoteCommand): Promise<TradeOrderPreview> {
    checkedTradeQuote(command);
    return this.orders.previewOrder(quoteAsOrder(command));
  }

  async createQuote(command: TradeQuoteCommand, aiFilled = false): Promise<LabelledQuote> {
    checkedTradeQuote(command);
    const commandHash = this.tools.hash(["trade-quote-v1", command]);
    const { company, quoteId } = command;
    return this.store.write(async (repo) => {
      const existing = await repo.tradeQuote(company, quoteId);
      if (existing) {
        if (existing.commandHash !== commandHash) tradeDocumentError("quoteId", "duplicate", true);
        return withAiOrigin(repo, company, "tradeQuote", quoteId, this.withStatus(existing));
      }
      const calculation = await this.orders.priceOrder(repo, quoteAsOrder(command));
      const quote = this.pricedQuote(command, commandHash, calculation);
      await repo.insertTradeQuote(command.company, quote);
      await repo.businessAudit(
        command.company,
        `TRADE-QUOTE:${command.quoteId}`,
        "trade.quote.create",
        { commandHash, party: command.party, lines: command.lines.length },
        quote.recordedAt,
      );
      await recordAiOrigin(repo, company, "tradeQuote", quoteId, quote.recordedAt, aiFilled);
      return { ...this.withStatus(quote), aiFilled };
    });
  }

  /**
   * Converts once: a retry of the same conversion returns its order; anything else is a 409.
   * The order is derived from the quote, so it is never "AI drafted" (D870).
   */
  async convertQuote(command: TradeQuoteConvertCommand): Promise<AiLabelled<TradeOrder>> {
    checkedQuoteConversion(command);
    const commandHash = this.tools.hash(["trade-quote-convert-v1", command]);
    return this.store.write(async (repo) => {
      const quote = required(await repo.tradeQuote(command.company, command.quoteId));
      const converted = await repo.tradeQuoteConversion(command.company, command.quoteId);
      if (converted) {
        const order = await this.replayedConversion(repo, command.company, converted, commandHash);
        return { ...order, aiFilled: false };
      }
      checkedConvertible(quote, this.businessDay());
      checkedConversionDate(quote, command.orderDate);
      if (await repo.tradeOrder(command.company, command.orderId))
        tradeDocumentError("orderId", "duplicate", true);
      const order = await this.convertedOrder(repo, command, quote);
      await this.recordConversion(repo, command, commandHash, order.recordedAt);
      return { ...order, aiFilled: false };
    });
  }

  async quote(company: string, quoteId: string): Promise<LabelledQuote> {
    checkedCode(company);
    checkedCode(quoteId);
    return this.store.read((repo) => readLabelledQuote(repo, company, quoteId, this.businessDay()));
  }

  async listQuotes(
    company: string,
    query: PageQuery,
  ): Promise<Page<WithQuoteStatus<TradeQuoteSummary>>> {
    checkedCode(company);
    checkedPage(query);
    if (query.cursor !== undefined) checkedCode(query.cursor);
    const page = await this.store.read(async (repo) => {
      required(await repo.company(company));
      return repo.tradeQuotePage(company, query);
    });
    return { ...page, items: page.items.map((quote) => this.withStatus(quote)) };
  }

  /** The server's business day (UTC date): it decides expiry and dates new forms (D659). */
  async currentBusinessDay(): Promise<string> {
    return this.businessDay();
  }

  private businessDay(): string {
    return businessDay(this.tools.now());
  }

  /** Status is derived on every read, so it follows the business day without a stored flag. */
  private withStatus<T extends Pick<TradeQuote, "orderId" | "validUntil">>(
    quote: T,
  ): WithQuoteStatus<T> {
    return { ...quote, status: quoteStatus(quote, this.businessDay()) };
  }

  private pricedQuote(
    command: TradeQuoteCommand,
    commandHash: string,
    calculation: TradeCalculation,
  ): TradeQuote {
    const { company: _, lines, ...header } = command;
    return {
      ...header,
      commandHash,
      recordedAt: this.tools.now(),
      orderId: null,
      lines: lines.map((line, index) => ({
        ...line,
        lineNo: index + 1,
        net: calculation.lines[index].net,
        tax: calculation.lines[index].tax,
        gross: calculation.lines[index].gross,
      })),
    };
  }

  private async replayedConversion(
    repo: MasterDataRepository,
    company: string,
    converted: TradeQuoteConversionRecord,
    commandHash: string,
  ): Promise<TradeOrder> {
    if (converted.commandHash !== commandHash) tradeDocumentError("quoteId", "converted", true);
    return required(await repo.tradeOrder(company, converted.orderId));
  }

  // The order is priced afresh with the master data and tax rates in force on its order date.
  private async convertedOrder(
    repo: MasterDataRepository,
    command: TradeQuoteConvertCommand,
    quote: TradeQuote,
  ): Promise<TradeOrder> {
    const order = quoteOrderCommand(command.company, quote, command);
    const calculation = await this.orders.priceOrder(repo, order);
    return this.orders.insertOrder(repo, order, calculation);
  }

  private async recordConversion(
    repo: MasterDataRepository,
    command: TradeQuoteConvertCommand,
    commandHash: string,
    recordedAt: string,
  ): Promise<void> {
    const { company, quoteId, orderId } = command;
    await repo.insertTradeQuoteConversion(company, { quoteId, orderId, commandHash, recordedAt });
    await repo.businessAudit(
      company,
      `TRADE-QUOTE:${quoteId}`,
      "trade.quote.convert",
      { commandHash, orderId, orderDate: command.orderDate },
      recordedAt,
    );
  }
}
