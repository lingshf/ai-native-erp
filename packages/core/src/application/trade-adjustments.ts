import {
  tradeDocumentError,
  type TradeActionCommand,
  type TradeActionPreview,
} from "@erp/core/domain";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import { prepareAdvance } from "./trade-action-advance.ts";
import { prepareCancel } from "./trade-action-cancel.ts";
import {
  createTradeActionContext,
  required,
  type Repo,
  type TradeActionContext,
  type TradeBranchOutcome,
} from "./trade-action-context.ts";
import { prepareCredit } from "./trade-action-credit.ts";
import type { CreditFx } from "./trade-action-credit-fx.ts";
import { fxActionView, tradeFxView, type FxActionPlan } from "./trade-action-fx.ts";
import { fxFingerprintInputs, withTxnAmounts } from "./trade-fx-rows.ts";
import type { ExpectedRate } from "./trade-invoice-fx.ts";
import { emptyReversePlan, planTradeJournal, tradeJournalDraft } from "./trade-action-journal.ts";
import { prepareApply, prepareReverse } from "./trade-action-settlement.ts";
import type { TradeInventoryActionPlan } from "./trade-inventory-return.ts";

export async function prepareTradeAction(
  repo: Repo,
  journals: JournalService,
  tools: JournalTools,
  command: TradeActionCommand,
  confirming: { readonly rate?: ExpectedRate } | null = null,
): Promise<{
  preview: TradeActionPreview;
  journal: JournalPreview;
  inventory: TradeInventoryActionPlan | null;
  fx: CreditFx | null;
  fxRows: FxActionPlan | null;
}> {
  const { company: companyCode, actionId } = command;
  // §4.3: only an advance converts at its own rate; other kinds never name one.
  if (confirming?.rate !== undefined && command.kind !== "advance")
    tradeDocumentError("rate", "shape");
  const company = required(await repo.company(companyCode));
  if (
    (await repo.tradeAction(companyCode, actionId)) ||
    (await repo.journalEntry(companyCode, actionId)) ||
    (await repo.openItem(companyCode, actionId)) ||
    (await repo.tradePayment(companyCode, actionId))
  )
    tradeDocumentError("actionId", "duplicate", true);
  const sourceRef = `TRADE-${command.kind.toUpperCase()}:${actionId}`;
  if (await repo.journalSourceExists(companyCode, sourceRef))
    tradeDocumentError("actionId", "duplicate", true);
  const ctx = createTradeActionContext(repo, company, command, confirming);
  const outcome = await prepareKind(ctx, command);
  const draft = tradeJournalDraft(ctx, command, sourceRef, outcome);
  let journal = outcome.emptyReverse
    ? await emptyReversePlan(ctx, command, draft)
    : await planTradeJournal(ctx, journals, command, draft, outcome);
  const { dependencies, changes, creditLines, links } = ctx;
  const fxRows = outcome.fxRows ?? null;
  const fingerprint = tools.hash([
    "trade-action-preview-v1",
    command,
    journal.fingerprint,
    journal.plan,
    dependencies,
    changes,
    creditLines,
    ...fxFingerprintInputs(outcome.fx?.snapshot),
    ...(fxRows?.settingsRevision === undefined ? [] : [fxRows.settingsRevision]),
  ]);
  // The business fingerprint binds the complete two-sided subledger plan, including no-GL applications.
  journal = { ...journal, fingerprint };
  const fx = outcome.fx ?? null;
  const currency = fx?.snapshot.currency ?? (ctx.txn.size ? changes[0].after.currency : null);
  if (currency) journal = { ...journal, plan: withTxnAmounts(journal.plan, currency, ctx.txn) };
  return {
    journal,
    inventory: outcome.inventory ?? null,
    fx,
    fxRows,
    preview: {
      fingerprint,
      kind: command.kind,
      gross: outcome.gross,
      changes,
      creditLines,
      links: [...new Set(links)],
      journal: journal.plan,
      ...(fx && { fx: tradeFxView(fx, command.kind) }),
      ...(fxRows && { fx: fxActionView(fxRows) }),
    },
  };
}
function prepareKind(
  ctx: TradeActionContext,
  command: TradeActionCommand,
): Promise<TradeBranchOutcome> {
  if (command.kind === "advance") return prepareAdvance(ctx, command);
  if (command.kind === "apply") return prepareApply(ctx, command);
  if (command.kind === "credit") return prepareCredit(ctx, command);
  if (command.kind === "cancel") return prepareCancel(ctx, command);
  return prepareReverse(ctx, command);
}
