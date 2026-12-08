import {
  checkedTradeAction,
  formatMinor,
  tradeDocumentError,
  type FxEffect,
  type OpenItem,
  type TradeActionCommand,
  type TradeActionPreview,
  type TradeCreditLine,
  type TradeFxAction,
  type TradeSide,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest, InterpretReaders } from "./index.ts";
import { currencyScale } from "./trade-amounts.ts";
import { netRealized } from "./trade-settlement.ts";

export const TRADE_ACTION_MAX_ROWS = 10;

/** AI-24 (D1079): the adjustment preview, run on the interpretation's own read. */
export interface ActionPreviewReader {
  previewActionOn(
    repo: MasterDataRepository,
    command: TradeActionCommand,
  ): Promise<TradeActionPreview>;
}

type Change = {
  readonly itemKind: OpenItem["kind"];
  /** Null for an item the action creates. */
  readonly beforeRemaining: string | null;
  readonly afterRemaining: string;
  readonly status: OpenItem["status"];
};
type CreditLine = {
  readonly quantity: string;
  readonly net: string;
  readonly tax: string;
  readonly deductibleTax: string;
  /** Only on returned goods, in the accounting currency like the inventory cost. */
  readonly returnCost?: string;
  readonly marginEffect?: string;
};
/** An advance's conversion at its accounting date's rate, or a credit's at the original invoice's rate. */
type ConvertedFx = {
  readonly rate: string;
  readonly accountingCurrency: string;
  readonly accountingGross: string;
};
/** An apply's, cancel's or reversal's net realized difference over every item (D1072 ⑤). */
type RealizedFx = {
  readonly accountingCurrency: string;
  readonly realized: string;
  readonly realizedEffect: FxEffect;
};
/**
 * AI-24 `tradeAction` (D1079 ②): the only keys sent for one adjustment preview. Amounts are the
 * preview's, as decimal strings in `currency` (`returnCost`, `marginEffect` and `fx` amounts in the
 * accounting currency). Never the reason, any id or revision, the party, document numbers, control
 * accounts, dimensions, segments, links, the journal plan, the fingerprint or per-item FX detail.
 */
export interface TradeActionContext {
  readonly scope: "tradeAction";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly kind: TradeActionCommand["kind"];
  readonly side: TradeSide;
  readonly currency: string;
  readonly accountingDate: string;
  readonly gross: string;
  readonly changeCount: number;
  /** In the preview's order, at most 10. */
  readonly changes: readonly Change[];
  /** Only on a credit, at most 10. */
  readonly creditLines?: readonly CreditLine[];
  readonly creditLineCount?: number;
  /** Only on a foreign-currency action. */
  readonly fx?: ConvertedFx | RealizedFx;
}

const fingerprintPattern = /^[0-9a-f]{64}$/u;

/** The scope's command once the adjustment preview's own command rules accept it. */
function actionCommand(value: Readonly<Record<string, unknown>>): TradeActionCommand {
  const command = value as unknown as TradeActionCommand;
  checkedTradeAction(command);
  return command;
}

/** A valid command of the request's company, dated in the request's month, and a fingerprint. */
export function acceptsTradeAction({ scope, company, month }: AiInterpretRequest): boolean {
  if (scope.kind !== "tradeAction") return false;
  let command: TradeActionCommand;
  try {
    command = actionCommand(scope.command);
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

/** Each changed item's remaining balance before and after, in the preview's order, cut to 10. */
export function actionChanges(preview: TradeActionPreview, scale: number): Change[] {
  return preview.changes.slice(0, TRADE_ACTION_MAX_ROWS).map(({ before, after }) => ({
    itemKind: after.kind,
    beforeRemaining: before ? formatMinor(before.remainingGross, scale) : null,
    afterRemaining: formatMinor(after.remainingGross, scale),
    status: after.status,
  }));
}

/** A credit's lines without their source line ids, cut to 10; return amounts only when present. */
export function actionCreditLines(
  lines: readonly TradeCreditLine[],
  scale: number,
  accountingScale: number,
): CreditLine[] {
  const accounting = (minor: number | undefined) =>
    minor === undefined ? undefined : formatMinor(minor, accountingScale);
  return lines.slice(0, TRADE_ACTION_MAX_ROWS).map((line) => {
    const [returnCost, marginEffect] = [line.returnCost, line.marginEffect].map(accounting);
    return {
      quantity: line.quantity,
      net: formatMinor(line.net, scale),
      tax: formatMinor(line.tax, scale),
      deductibleTax: formatMinor(line.deductibleTax, scale),
      ...(returnCost !== undefined && { returnCost }),
      ...(marginEffect !== undefined && { marginEffect }),
    };
  });
}

/** The conversion of an advance or credit, or the realized difference of an item action. */
export function actionFx(
  fx: TradeFxAction,
  company: { readonly currency: string; readonly scale: number },
): ConvertedFx | RealizedFx {
  const amount = (minor: number) => formatMinor(minor, company.scale);
  if ("items" in fx) {
    const { minor, effect } = netRealized(fx);
    return {
      accountingCurrency: company.currency,
      realized: amount(minor),
      realizedEffect: effect,
    };
  }
  return {
    rate: fx.rate.rate,
    accountingCurrency: company.currency,
    accountingGross: amount(fx.grossAccMinor),
  };
}

/**
 * Recomputes the preview from the same command (D1079 ①): its own errors pass through unchanged,
 * and a fingerprint other than the request's is the 409 `fingerprint` / `stale` of a stale preview.
 */
export async function readTradeActionContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  _clock?: unknown,
  readers?: InterpretReaders,
): Promise<TradeActionContext> {
  if (input.scope.kind !== "tradeAction") throw new TypeError("tradeAction scope expected");
  if (!readers?.action) throw new TypeError("tradeAction needs the adjustment preview");
  const command = actionCommand(input.scope.command);
  const preview = await readers.action.previewActionOn(repo, command);
  if (preview.fingerprint !== input.scope.fingerprint)
    tradeDocumentError("fingerprint", "stale", true);
  const first = required(preview.changes[0] ?? null).after;
  const company = required(await repo.company(input.company));
  const scale = await currencyScale(repo, company, first.currency);
  const credit = command.kind === "credit" && {
    creditLines: actionCreditLines(preview.creditLines, scale, company.scale),
    creditLineCount: preview.creditLines.length,
  };
  return {
    scope: "tradeAction",
    teaching: input.teaching,
    language: input.language,
    kind: preview.kind,
    side: first.side,
    currency: first.currency,
    accountingDate: command.accountingDate,
    gross: formatMinor(preview.gross, scale),
    changeCount: preview.changes.length,
    changes: actionChanges(preview, scale),
    ...credit,
    ...(preview.fx && { fx: actionFx(preview.fx, company) }),
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeActionInstructions = [
  "Interpret one trade adjustment preview that is not posted yet, in plain text only; its amounts",
  "are the preview's. Lead with the kind of adjustment and its amount `gross`. By `kind`: an",
  "`advance` is a payment to a supplier (`side` AP) or from a customer (`side` AR) made before any",
  "invoice, and opens a new item; a `credit` opens a credit item for the original invoice, whose",
  "balance falls only once the credit is applied, and on",
  "returned goods `returnCost` is the cost of the goods back in stock and `marginEffect` the effect",
  "on gross margin; an `apply` offsets an advance or credit against an invoice, so both balances",
  "fall; a `cancel` closes an open item; a `reverse` undoes a settlement, so the items' balances",
  "come back. Use each change's `beforeRemaining` → `afterRemaining` (null before: a new item) to",
  "say how the balances move. When `changeCount` is above the changes listed, or `creditLineCount`",
  "above the credit lines listed, say the rest are shown only on the page. When `fx` has `rate`,",
  "say the accounting-currency amount `fx.accountingGross` (in `fx.accountingCurrency`) comes from",
  "the rate of the advance's accounting date, or for a `credit` from the original invoice's booked",
  "rate that the preview uses, not the day's rate; when `fx` has `realized`, use",
  "`fx.realizedEffect` for an exchange gain or loss.",
  "Do not judge the reason and suggest no action; the reason, party, document numbers and accounts",
  "are not sent. Amounts are decimal strings in `currency`; `returnCost` and `marginEffect` are in",
  "the accounting currency.",
].join(" ");

/** AI-24 (D1079): the registry entry; one preview, cut internally to 10 changes and 10 lines. */
export const tradeActionScope = {
  accepts: acceptsTradeAction,
  read: readTradeActionContext,
  rows: () => 1,
  maxRows: 1,
};
