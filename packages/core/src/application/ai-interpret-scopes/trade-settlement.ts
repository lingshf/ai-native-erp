import {
  checkedTradeSettlement,
  formatMinor,
  tradeDocumentError,
  type FxEffect,
  type TradeFxItemShare,
  type TradeFxSettlement,
  type TradeSettlementAllocation,
  type TradeSettlementCommand,
  type TradeSide,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import type { TradeSettlementPreview } from "../trade-documents.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest, InterpretReaders } from "./index.ts";
import { currencyScale } from "./trade-amounts.ts";

export const TRADE_SETTLEMENT_MAX_ALLOCATIONS = 10;

/** AI-23 (D1072): the settlement preview, run on the interpretation's own read. */
export interface SettlementPreviewReader {
  previewSettlementOn(
    repo: MasterDataRepository,
    command: TradeSettlementCommand,
  ): Promise<TradeSettlementPreview>;
}

type Allocation = {
  readonly gross: string;
  readonly net: string;
  readonly tax: string;
  readonly discount: string;
  readonly cash: string;
  readonly discountAvailable: boolean;
  readonly takeDiscount: boolean;
  readonly settledGross: string;
  readonly remainingGross: string;
};
type SettlementFx = {
  readonly rate: string;
  readonly accountingCurrency: string;
  /** The net realized difference over every item, never negative; `realizedEffect` gives its side. */
  readonly realized: string;
  readonly realizedEffect: FxEffect;
};
/**
 * AI-23 `tradeSettlement` (D1072 ②): the only keys sent for one settlement preview. Amounts are the
 * preview's, as decimal strings in `currency` (`fx.realized` in `fx.accountingCurrency`). Never the
 * party, payment or item ids, revisions, document numbers, dates other than `accountingDate`,
 * dimensions, segments, the fingerprint, the journal plan, accounts or per-item FX detail.
 */
export interface TradeSettlementContext {
  readonly scope: "tradeSettlement";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly side: TradeSide;
  readonly currency: string;
  readonly accountingDate: string;
  readonly itemCount: number;
  readonly gross: string;
  readonly cash: string;
  readonly discount: string;
  /** In the command's order, at most 10. */
  readonly allocations: readonly Allocation[];
  /** Only on a foreign-currency settlement. */
  readonly fx?: SettlementFx;
}

const fingerprintPattern = /^[0-9a-f]{64}$/u;

/** The scope's command once the settlement preview's own command rules accept it. */
function settlementCommand(value: Readonly<Record<string, unknown>>): TradeSettlementCommand {
  const command = value as unknown as TradeSettlementCommand;
  checkedTradeSettlement(command);
  return command;
}

/** A valid command of the request's company, dated in the request's month, and a fingerprint. */
export function acceptsTradeSettlement({ scope, company, month }: AiInterpretRequest): boolean {
  if (scope.kind !== "tradeSettlement") return false;
  let command: TradeSettlementCommand;
  try {
    command = settlementCommand(scope.command);
  } catch {
    return false;
  }
  return (
    typeof scope.fingerprint === "string" &&
    fingerprintPattern.test(scope.fingerprint) &&
    command.company === company &&
    command.accountingDate.slice(0, 7) === month
  );
}

/** Each command item's allocation, in the command's order, cut to the first 10. */
export function settlementAllocations(
  command: TradeSettlementCommand,
  allocations: readonly TradeSettlementAllocation[],
  scale: number,
): Allocation[] {
  const byItem = new Map(allocations.map((allocation) => [allocation.itemId, allocation]));
  const amount = (minor: number) => formatMinor(minor, scale);
  return command.items.slice(0, TRADE_SETTLEMENT_MAX_ALLOCATIONS).map((item) => {
    const allocation = required(byItem.get(item.itemId) ?? null);
    return {
      gross: amount(allocation.gross),
      net: amount(allocation.net),
      tax: amount(allocation.tax),
      discount: amount(allocation.discount),
      cash: amount(allocation.cash),
      discountAvailable: allocation.discountAvailable,
      takeDiscount: item.takeDiscount,
      settledGross: amount(allocation.settledGross),
      remainingGross: amount(allocation.remainingGross),
    };
  });
}

/**
 * The net realized difference over every item (D1072 ⑤): the sign of `realizedAccMinor` is not the
 * direction, so each item counts by its own `realizedEffect` (gain +, loss −, none 0).
 */
export function netRealized(fx: { readonly items: readonly TradeFxItemShare[] }): {
  minor: number;
  effect: FxEffect;
} {
  const signed = { gain: 1, loss: -1, none: 0 } as const;
  const net = fx.items.reduce(
    (total, item) => total + signed[item.realizedEffect] * Math.abs(item.realizedAccMinor),
    0,
  );
  return { minor: Math.abs(net), effect: net > 0 ? "gain" : net < 0 ? "loss" : "none" };
}

function settlementFx(fx: TradeFxSettlement, company: { currency: string; scale: number }) {
  const { minor, effect } = netRealized(fx);
  return {
    rate: fx.rate.rate,
    accountingCurrency: company.currency,
    realized: formatMinor(minor, company.scale),
    realizedEffect: effect,
  };
}

/**
 * Recomputes the preview from the same command (D1072 ①): its own errors pass through unchanged,
 * and a fingerprint other than the request's is the 409 `fingerprint` / `stale` of a stale preview.
 */
export async function readTradeSettlementContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  _clock?: unknown,
  readers?: InterpretReaders,
): Promise<TradeSettlementContext> {
  if (input.scope.kind !== "tradeSettlement") throw new TypeError("tradeSettlement scope expected");
  if (!readers?.settlement) throw new TypeError("tradeSettlement needs the settlement preview");
  const command = settlementCommand(input.scope.command);
  const { fingerprint } = input.scope;
  const preview = await readers.settlement.previewSettlementOn(repo, command);
  if (preview.fingerprint !== fingerprint) tradeDocumentError("fingerprint", "stale", true);
  const company = required(await repo.company(input.company));
  const scale = await currencyScale(repo, company, command.currency);
  return {
    scope: "tradeSettlement",
    teaching: input.teaching,
    language: input.language,
    side: command.side,
    currency: command.currency,
    accountingDate: command.accountingDate,
    itemCount: command.items.length,
    gross: formatMinor(preview.gross, scale),
    cash: formatMinor(preview.cash, scale),
    discount: formatMinor(preview.discount, scale),
    allocations: settlementAllocations(command, preview.allocations, scale),
    ...(preview.fx && { fx: settlementFx(preview.fx, company) }),
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeSettlementInstructions = [
  "Interpret one settlement preview that is not posted yet: a payment to a supplier (`side` AP) or",
  "a receipt from a customer (`side` AR), in plain text only; its amounts are the preview's. Lead",
  "with the cash paid or received (`cash`) and the amount settled (`gross`). Each allocation's",
  "`gross` is made up of its net amount `net` and its tax `tax`; never call `net` and `tax` a split",
  "of the discount and do not work out tax on the discount. When `discount` is above 0, say the",
  "cash discount reduced the cash (`cash` = `gross` − `discount`). When an allocation's",
  "`remainingGross` is above 0, say that balance stays open on the item. When `itemCount` is above",
  "the allocations listed, say the rest are shown only on the page. When `fx` is present, say the",
  "realized exchange difference `fx.realized` (in `fx.accountingCurrency`) comes from the gap",
  "between the settlement rate `fx.rate` and the rate the items were booked at, and use",
  "`fx.realizedEffect` for gain or loss. Suggest no action and do not judge the party; the party,",
  "document numbers and accounts are not sent. Amounts are decimal strings in `currency`.",
].join(" ");

/** AI-23 (D1072): the registry entry; one preview, cut internally to 10 allocations. */
export const tradeSettlementScope = {
  accepts: acceptsTradeSettlement,
  read: readTradeSettlementContext,
  rows: () => 1,
  maxRows: 1,
};
