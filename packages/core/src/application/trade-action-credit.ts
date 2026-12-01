import { tradeDocumentError, tradeSegments, type OpenItem } from "@erp/core/domain";
import {
  journalOutcome,
  required,
  type TradeActionContext,
  type TradeBranchOutcome,
  type TradeCommandOf,
} from "./trade-action-context.ts";
import { creditBasis, type CreditBasis } from "./trade-action-credit-fx.ts";
import {
  creditLine,
  type CreditControl,
  type CreditLinePrice,
  type CreditPosting,
} from "./trade-action-credit-line.ts";
import { inventoryReturnSources } from "./trade-inventory-credit.ts";
import { planInventoryReturn } from "./trade-inventory-return.ts";

type CreditCommand = TradeCommandOf<"credit">;
type CreditSource = Awaited<ReturnType<typeof creditSource>>;
export async function prepareCredit(
  ctx: TradeActionContext,
  command: CreditCommand,
): Promise<TradeBranchOutcome> {
  const source = await creditSource(ctx, command);
  const returns = await inventoryReturnSources(ctx, command.invoiceId, command.lines);
  const returned = new Set(returns.map((line) => line.sourceLineId));
  const { original } = source;
  const basis = await creditBasis(ctx, source.invoice, original.side);
  const collected = await collectCreditLines(ctx, command, source, { returned, basis });
  const { creditControls, postings, prices } = collected;
  const sum = (key: "net" | "tax") => {
    const total = ctx.creditLines.reduce((n, l) => n + BigInt(l[key]), 0n);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) tradeDocumentError("lines", "shape");
    return Number(total);
  };
  const net = sum("net"),
    tax = sum("tax");
  const gross = net + tax;
  if (!Number.isSafeInteger(gross) || gross <= 0) tradeDocumentError("lines", "quantity");
  const fx = basis.fx(ctx.creditLines);
  for (const { gross, posted, dimensions } of creditControls)
    ctx.pushTxn(gross, original.controlAccount, original.side === "AP", posted, dimensions);
  for (const posting of postings) {
    if (!posting.amount) continue;
    await ctx.account(posting.account, posting.role, original.side);
    const { txn, account, amount, dimensions } = posting;
    ctx.pushTxn(txn, account, original.side === "AR", amount, dimensions);
  }
  const side = original.side;
  const inventory = await planInventoryReturn(ctx, {
    invoice: source.invoice,
    side,
    returns,
    prices,
  });
  ctx.changes.push(
    {
      before: original,
      after: { ...original, revision: original.revision + 1 },
    },
    {
      before: null,
      after: creditItem(ctx, command, original, { net, tax, creditControls }),
    },
  );
  return { ...journalOutcome(gross), inventory, fx };
}
async function creditSource(ctx: TradeActionContext, command: CreditCommand) {
  const { repo, companyCode } = ctx;
  // D30: opening items carry no trade document lines to credit.
  const document = await repo.tradeDocument(companyCode, command.invoiceId);
  if (
    !document &&
    (await repo.tradeOpeningItems(companyCode, [command.invoiceId])).has(command.invoiceId)
  )
    tradeDocumentError("invoiceId", "reference");
  const invoice = required(document);
  const original = await ctx.item(command.invoiceId, command.revision);
  const entry = required(await repo.journalEntry(companyCode, invoice.journalId));
  const prior = await repo.tradeCreditLines(companyCode, command.invoiceId);
  ctx.dependencies.push(invoice, entry, prior);
  await ctx.effective("tradeParty", original.party);
  await ctx.account(original.controlAccount, "controlAccount", original.side);
  return { invoice, original, entry, prior };
}
async function collectCreditLines(
  ctx: TradeActionContext,
  command: CreditCommand,
  { invoice, original, entry, prior }: CreditSource,
  { returned, basis }: { returned: ReadonlySet<string>; basis: CreditBasis },
) {
  const selected = new Map(command.lines.map((l) => [l.sourceLineId, l]));
  if (command.lines.some((l) => !invoice.lines.some((s) => s.lineId === l.sourceLineId)))
    tradeDocumentError("lines", "reference");
  const business = entry.lines.filter((l) => l.role === "business");
  const { invoicePosted } = basis;
  let position = invoice.snapshot.controlSegments
    ? invoicePosted.filter((l) => l.gross > 0).length
    : 1;
  let controlPosition = 0;
  const creditControls: CreditControl[] = [];
  const postings: CreditPosting[] = [];
  const prices = new Map<string, CreditLinePrice>();
  for (const [index, source] of invoice.lines.entries()) {
    const invoiced = invoicePosted[index];
    const control =
      invoice.snapshot.controlSegments && invoiced.gross
        ? business[controlPosition++]
        : business[0];
    const expenseLine = invoiced.expense ? business[position++] : null;
    const taxLine = invoiced.tax ? business[position++] : null;
    const selection = selected.get(source.lineId);
    if (!selection) continue;
    const input = {
      source,
      selection,
      prior,
      side: original.side,
      control,
      expenseLine,
      taxLine,
      returned: returned.has(source.lineId),
      basis,
    };
    prices.set(source.lineId, await creditLine(ctx, input, creditControls, postings));
  }
  return { creditControls, postings, prices };
}
function creditItem(
  { actionId, day }: TradeActionContext,
  command: CreditCommand,
  original: OpenItem,
  { net, tax, creditControls }: { net: number; tax: number; creditControls: CreditControl[] },
): OpenItem {
  const gross = net + tax;
  return {
    ...original,
    kind: "credit",
    itemId: actionId,
    externalNo: actionId,
    accountingDate: day,
    documentDate: command.documentDate,
    dueDate: command.documentDate,
    discountDate: command.documentDate,
    discountPercent: "0",
    allowPartialDiscount: false,
    segments: tradeSegments(creditControls),
    gross,
    net,
    tax,
    remainingGross: gross,
    remainingNet: net,
    remainingTax: tax,
    status: "open",
    revision: 1,
  };
}
