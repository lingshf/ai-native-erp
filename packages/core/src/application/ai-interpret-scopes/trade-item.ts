import { checkedJournalId, formatMinor, type AgeingBucket, type TradeSide } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { readTradeItemDetail, required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";
import { currencyScale, monthReportDates } from "./trade-amounts.ts";

type Amounts = { readonly gross: string; readonly net: string; readonly tax: string };
/**
 * AI-06 `tradeItem` (AI epic §2.1, D864): the only keys sent for this scope. One open item as
 * `GET …/open-items/:itemId` shows it for the month, amounts as decimal strings in its currency.
 * Never its party, document number, product names, journal or itemId.
 */
export interface TradeItemContext {
  readonly scope: "tradeItem";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly item: {
    readonly kind: "invoice" | "credit" | "advance" | "opening";
    readonly side: TradeSide;
    readonly currency: string;
    readonly documentDate: string;
    readonly dueDate: string | null;
    readonly discountDate: string | null;
    readonly original: Amounts;
    readonly remaining: Amounts;
    readonly bucket: AgeingBucket | null;
    readonly overdueDays: number | null;
    readonly settlementCount: number;
    readonly settledGross: string;
    /** Invoices with a saved document only. */
    readonly lines: { readonly count: number; readonly taxCodes: readonly string[] } | null;
  };
}

export function acceptsTradeItem({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "tradeItem") return false;
  try {
    checkedJournalId(scope.itemId);
    return true;
  } catch {
    return false;
  }
}

/** An unknown item, or one of another company, is the detail endpoint's NOT_FOUND. */
export async function readTradeItemContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<TradeItemContext> {
  if (input.scope.kind !== "tradeItem") throw new TypeError("tradeItem scope expected");
  const { detail, opening } = await readTradeItemDetail(
    repo,
    input.company,
    input.scope.itemId,
    monthReportDates(input.month),
  );
  const { selected, current, document } = detail;
  const owner = required(await repo.company(input.company));
  const scale = await currencyScale(repo, owner, selected.currency);
  const money = (minor: number) => formatMinor(minor, scale);
  const settled = detail.settlements.flatMap((s) =>
    s.allocations.filter((a) => a.itemId === selected.documentId),
  );
  return {
    scope: "tradeItem",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    item: {
      kind: opening ? "opening" : selected.kind,
      side: selected.side,
      currency: selected.currency,
      documentDate: selected.documentDate,
      dueDate: selected.dueDate,
      discountDate: current.discountDate || null,
      original: { gross: money(current.gross), net: money(current.net), tax: money(current.tax) },
      remaining: {
        gross: money(selected.remainingGrossMinor),
        net: money(selected.remainingNetMinor),
        tax: money(selected.remainingTaxMinor),
      },
      bucket: selected.ageingBucket,
      overdueDays: selected.overdueDays,
      settlementCount: detail.settlements.length,
      settledGross: money(settled.reduce((sum, a) => sum + a.gross, 0)),
      lines: document && {
        count: document.lines.length,
        taxCodes: [...new Set(document.lines.map((line) => line.taxCode))].sort(),
      },
    },
  };
}
