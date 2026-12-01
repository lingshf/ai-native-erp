// INV-13 (inventory design §15.12, INV-AC-29): S7 preview, S8 confirm and S9 cancel of a
// 100-line physical-return credit, timed separately for the purchase (P) and the sale (S)
// fixture invoice. Every sample leaves the ledger as it found it, so all samples are alike.
import assert from "node:assert/strict";
import {
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeInvoiceDetailSchema,
} from "@erp/core/contracts";
import type { TradeActionCommand } from "@erp/core/domain";
import { fixedId, returnLineId, returnLoad } from "./inventory-fixture.ts";
import type { Measure, Scenario, Server } from "./inventory.ts";

/** On or after both fixture invoices; repeated credits and cancels on one day keep the date chain. */
const CREDIT_DAY = "2026-06-03";
const RETURN_UNITS = "1";
/** Fixed-id range for the credit and cancel actions; idempotency keys sit `KEY_OFFSET` above. */
const ACTION_IDS = 40_000;
const KEY_OFFSET = 100_000;
const PREVIEW_PATH = "/api/v1/trade/actions/preview";
const CONFIRM_PATH = "/api/v1/trade/actions";
const RESET = {
  preview: "none: a preview writes nothing",
  confirm: "an untimed cancel of the confirmed credit after each sample",
  cancel: "an untimed confirm of a fresh credit before each sample",
} as const;

/** One direction's invoice and its open-item revision, which every credit and cancel bumps. */
interface Target {
  readonly tag: "P" | "S";
  readonly invoiceId: string;
  revision: number;
}
interface Credit {
  readonly creditId: string;
  readonly revision: number;
}

const header = (actionNo: number) => ({
  company: "DEFAULT",
  actionId: fixedId(actionNo),
  accountingDate: CREDIT_DAY,
  documentDate: CREDIT_DAY,
  taxDate: CREDIT_DAY,
});

const creditCommand = (target: Target, actionNo: number): TradeActionCommand => ({
  ...header(actionNo),
  kind: "credit",
  invoiceId: target.invoiceId,
  revision: target.revision,
  lines: Array.from({ length: returnLoad.lines }, (_, index) => ({
    sourceLineId: returnLineId(index),
    quantity: RETURN_UNITS,
    movement: "return" as const,
  })),
});

const cancelCommand = (target: Target, credit: Credit, actionNo: number): TradeActionCommand => ({
  ...header(actionNo),
  kind: "cancel",
  itemId: credit.creditId,
  revision: credit.revision,
  relatedRevision: target.revision,
  reason: "INV-13 bench reset",
});

type ActionPreview = ReturnType<typeof tradeActionPreviewSchema.parse>;
function assertReturnPlan(preview: ActionPreview) {
  assert.equal(preview.kind, "credit");
  assert.equal(preview.creditLines.length, returnLoad.lines);
  for (const line of preview.creditLines) assert.ok(line.returnCost, line.sourceLineId);
}

/** Preview and confirm through production HTTP; only the confirm request is returned for timing. */
function returnActions(server: Server) {
  let nextAction = ACTION_IDS;
  const preview = (command: TradeActionCommand) =>
    server.http(PREVIEW_PATH, tradeActionPreviewSchema, command);
  async function confirm(target: Target, command: TradeActionCommand) {
    const planned = await preview(command);
    const result = await server.http(CONFIRM_PATH, tradeActionReceiptSchema, {
      command,
      fingerprint: planned.value.fingerprint,
      idempotencyKey: fixedId(Number(command.actionId.slice(-12)) + KEY_OFFSET),
      confirmation: "POST",
    });
    assert.equal(result.value.kind, command.kind);
    const revisionOf = (itemId: string) =>
      result.value.changes.find((change) => change.after.itemId === itemId)?.after.revision;
    target.revision = revisionOf(target.invoiceId) ?? target.revision;
    return { result, revisionOf };
  }
  async function credit(target: Target) {
    const command = creditCommand(target, nextAction++);
    const confirmed = await confirm(target, command);
    assert.equal(confirmed.result.value.creditLines.length, returnLoad.lines);
    const revision = confirmed.revisionOf(command.actionId);
    assert.ok(revision, `credit ${command.actionId} has no open item`);
    return { ...confirmed, credit: { creditId: command.actionId, revision } };
  }
  const cancel = (target: Target, credit: Credit) =>
    confirm(target, cancelCommand(target, credit, nextAction++));
  const previewCredit = async (target: Target) => {
    const result = await preview(creditCommand(target, nextAction));
    assertReturnPlan(result.value);
    return result;
  };
  return { previewCredit, credit, cancel };
}

async function targets(server: Server): Promise<Target[]> {
  const { purchase, sale } = returnLoad;
  return Promise.all(
    [
      { tag: "P", n: purchase.n },
      { tag: "S", n: sale.n },
    ].map(async ({ tag, n }) => {
      const invoiceId = fixedId(n);
      const path = `/api/v1/trade/invoices/${invoiceId}?company=DEFAULT`;
      const detail = await server.http(path, tradeInvoiceDetailSchema);
      return { tag: tag as Target["tag"], invoiceId, revision: detail.value.openItem.revision };
    }),
  );
}

/** S7–S9 for both directions, each direction and step its own p95, at the posting budget. */
export async function measureReturns(
  server: Server,
  measure: Measure,
  budgetMs: number,
): Promise<Scenario[]> {
  const actions = returnActions(server);
  const steps = [
    {
      name: "S7-%-return-credit-preview-100",
      path: PREVIEW_PATH,
      reset: RESET.preview,
      run: (target: Target) => actions.previewCredit(target),
    },
    {
      name: "S8-%-return-credit-confirm-100",
      path: CONFIRM_PATH,
      reset: RESET.confirm,
      run: async (target: Target) => {
        const { result, credit } = await actions.credit(target);
        await actions.cancel(target, credit);
        return result;
      },
    },
    {
      name: "S9-%-return-credit-cancel-100",
      path: CONFIRM_PATH,
      reset: RESET.cancel,
      run: async (target: Target) => {
        const { credit } = await actions.credit(target);
        return (await actions.cancel(target, credit)).result;
      },
    },
  ];
  const directions = await targets(server);
  const scenarios: Scenario[] = [];
  for (const step of steps)
    for (const target of directions) {
      const name = step.name.replace("%", target.tag);
      const run = () => step.run(target);
      scenarios.push(await measure(name, step.path, budgetMs, run, step.reset));
    }
  return scenarios;
}
