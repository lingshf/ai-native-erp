// AI-13 (D906): the settlement candidate. Checks that need no read come first; then one open-item
// read (50 + 1 probe), the deterministic allocation and the existing read-only settlement preview.
import {
  allocateIntentSettlement,
  formatMinor,
  intentAmountMinor,
  intentCountDate,
  intentDuplicateRef,
  intentSettlementItemLimit,
  type AiIntentContext,
  type AiIntentIssue,
  type AiIntentSettlement,
  type IntentSettlementLine,
  type TradeSettlementCommand,
} from "@erp/core/domain";
import { invalidIntent, previewed } from "./ai-intent-candidates.ts";
import type { FxService } from "./fx-rates.ts";
import type { TradeDocumentService } from "./trade-documents.ts";

export interface AiIntentSettlementReads {
  settlementItems: TradeDocumentService["openItems"];
  settlementPreview: TradeDocumentService["previewSettlement"];
  /** The scale of a foreign settlement currency; the base currency's is in the context. */
  settlementCurrency: FxService["currency"];
}
type SettlementContext = Pick<AiIntentContext, "company" | "period" | "currencies">;

const invalid = (issues: readonly AiIntentIssue[]) => invalidIntent("settlement", issues);

/** The currency and its scale, or the issue that stops the candidate before any open-item read. */
async function currencyOf(
  output: AiIntentSettlement,
  context: SettlementContext,
  reads: AiIntentSettlementReads,
) {
  const { company } = context;
  const currency = output.currency ?? company.currency;
  if (currency === company.currency) return { currency, scale: company.scale };
  if (!context.currencies.includes(currency)) return undefined;
  return { currency, scale: (await reads.settlementCurrency(company.code, currency)).scale };
}

type CheckedRequest =
  | { readonly issue: AiIntentIssue }
  | { readonly currency: string; readonly scale: number; readonly amount: bigint };

/** The checks before the read (D906 ③): a known currency, no repeated number, the amount's scale. */
async function checkedRequest(
  output: AiIntentSettlement,
  context: SettlementContext,
  reads: AiIntentSettlementReads,
): Promise<CheckedRequest> {
  const money = await currencyOf(output, context, reads);
  if (!money) return { issue: { path: ["currency"], code: "invalid" } };
  const duplicate = intentDuplicateRef(output.refs);
  if (duplicate) return { issue: duplicate };
  const amount = intentAmountMinor(output.amount, money.scale);
  if (amount === undefined) return { issue: { path: ["amount"], code: "amount_precision" } };
  return { ...money, amount };
}

/** D914: dated on the intent month's last day, like a count (D888), so the month's items fit. */
function settlementCommand(
  output: AiIntentSettlement,
  currency: string,
  lines: readonly IntentSettlementLine[],
  context: SettlementContext,
): Omit<TradeSettlementCommand, "paymentId"> {
  const date = intentCountDate(context.period.month);
  return {
    company: context.company.code,
    side: output.side,
    party: output.party,
    currency,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    items: lines.map(({ item, gross }) => ({
      itemId: item.itemId,
      revision: item.revision,
      gross,
      takeDiscount: false,
    })),
  };
}

/** D915: the card's rows; the command alone has no document number or due date. */
const cardLines = (lines: readonly IntentSettlementLine[], scale: number) =>
  lines.map(({ item, gross }) => ({
    externalNo: item.externalNo,
    dueDate: item.dueDate,
    openGross: formatMinor(item.remainingGross, scale),
    gross: formatMinor(gross, scale),
    partial: gross < item.remainingGross,
  }));

/** `paymentId` is preview-only (`previewOnly`); the settlement page opens with a new one. */
export async function settlementCandidate(
  output: AiIntentSettlement,
  paymentId: string,
  context: SettlementContext,
  reads: AiIntentSettlementReads,
) {
  const request = await checkedRequest(output, context, reads);
  if ("issue" in request) return invalid([request.issue]);
  const { currency, scale, amount } = request;
  const read = await reads.settlementItems(context.company.code, {
    side: output.side,
    party: output.party,
    currency,
    status: "open",
    limit: intentSettlementItemLimit + 1,
  });
  const allocation = allocateIntentSettlement(output, amount, read.items, scale);
  if (!allocation.ok) return invalid(allocation.issues);
  const command = settlementCommand(output, currency, allocation.lines, context);
  const checked = await previewed("settlement", () =>
    reads.settlementPreview({ ...command, paymentId }),
  );
  if ("failed" in checked) return checked.failed;
  return {
    status: "candidate" as const,
    kind: "settlement" as const,
    target: { page: "tradeSettlements" as const },
    command,
    previewOnly: ["paymentId"] as ["paymentId"],
    amount: formatMinor(Number(amount), scale),
    lines: cardLines(allocation.lines, scale),
    ...checked,
    explanation: output.explanation,
  };
}
