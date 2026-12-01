import { tradeDocumentError, tradeEffective, tradeSegments, type OpenItem } from "@erp/core/domain";
import {
  journalOutcome,
  type TradeActionContext,
  type TradeBranchOutcome,
  type TradeCommandOf,
} from "./trade-action-context.ts";
import { assertNotRevalued } from "./fx-revaluation-guard.ts";
import { advanceFx } from "./trade-action-fx.ts";
import { cashAccountTxn } from "./trade-settlement-fx.ts";

type AdvanceCommand = TradeCommandOf<"advance">;
export async function prepareAdvance(
  ctx: TradeActionContext,
  command: AdvanceCommand,
): Promise<TradeBranchOutcome> {
  const { party, profile } = await advanceProfile(ctx, command);
  ctx.dependencies.push(party, profile);
  const { advanceAccount, cashAccount } = profile.data;
  await ctx.account(advanceAccount, "advanceAccount", command.side);
  await ctx.account(cashAccount, "cashAccount", command.side);
  const fx = await advanceFx(ctx, command);
  const cashTxn = await cashAccountTxn(ctx.repo, ctx.companyCode, cashAccount, command.currency);
  if (cashTxn) await assertNotRevalued(ctx.repo, ctx.companyCode, ctx.day, [], [cashAccount]);
  const gross = command.gross;
  const posted = fx ? fx.totals.grossAccMinor : gross;
  const debit = command.side === "AP";
  const defaults = party.data.defaultDimensions;
  if (fx) ctx.pushTxn(gross, advanceAccount, debit, posted, command.dimensions, defaults, false);
  else ctx.push(advanceAccount, debit, posted, command.dimensions, defaults, false);
  if (cashTxn) ctx.pushTxn(gross, cashAccount, !debit, posted, {}, {}, false);
  else ctx.push(cashAccount, !debit, posted, {}, {}, false);
  ctx.changes.push({
    before: null,
    after: advanceItem(ctx, command, advanceAccount, gross),
  });
  return { ...journalOutcome(gross), fx };
}
async function advanceProfile(
  { repo, companyCode, day }: TradeActionContext,
  command: AdvanceCommand,
) {
  const party = await repo.tradeConfig(companyCode, "tradeParty", command.party);
  if (party?.kind !== "tradeParty" || !tradeEffective(party, day))
    tradeDocumentError("party", "party");
  const profileCode = command.side === "AP" ? party.data.apProfile : party.data.arProfile;
  if (!profileCode) tradeDocumentError("party", "party");
  const profile = await repo.tradeConfig(companyCode, "tradeProfile", profileCode);
  if (
    profile?.kind !== "tradeProfile" ||
    !tradeEffective(profile, day) ||
    profile.data.side !== command.side
  )
    tradeDocumentError("party", "party");
  return { party, profile };
}
function advanceItem(
  { actionId, day }: TradeActionContext,
  command: AdvanceCommand,
  controlAccount: string,
  gross: number,
): OpenItem {
  return {
    kind: "advance",
    itemId: actionId,
    side: command.side,
    party: command.party,
    currency: command.currency,
    accountingDate: day,
    documentDate: command.documentDate,
    dueDate: command.documentDate,
    discountDate: command.documentDate,
    discountPercent: "0",
    allowPartialDiscount: false,
    externalNo: actionId,
    controlAccount,
    dimensions: command.dimensions,
    segments: tradeSegments([{ dimensions: command.dimensions, gross }]),
    gross,
    net: gross,
    tax: 0,
    remainingGross: gross,
    remainingNet: gross,
    remainingTax: 0,
    revision: 1,
    status: "open",
  };
}
