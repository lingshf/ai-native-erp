import { randomUUID } from "node:crypto";
import type { AiInterpretContext } from "@erp/core/application";
import type { TradeActionCommand, TradeActionPreview, TradeSide } from "@erp/core/domain";
import type { AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import { invoiceMarkers, markerInvoice } from "./ai-interpret-invoice-markers.ts";
import { type Reply, settlementInterpretHarness } from "./ai-interpret-settlement-http.ts";
import { tradeCompany } from "./ai-interpret-trade.ts";

// AI-24 (D1079) HTTP test harness: the AI-23 settlement harness (company AI, CNY scale 2, the
// AI-06 trade masters, the AI-21 marker customer and, on request, USD at 7.10 / 7.30 / 7.20) plus
// adjustment commands at the items' current revisions, previewed and confirmed through
// TradeDocumentService and over HTTP.

type Started = Awaited<ReturnType<ReturnType<typeof settlementInterpretHarness>>>;
export type ActionStarted = Awaited<ReturnType<ReturnType<typeof actionInterpretHarness>>>;
export const cancelReason = "调整原因隐私标记A24ZX";

/** The interpret request for one adjustment preview, dated in the command's month. */
export const actionBody = (command: TradeActionCommand, fingerprint: string, overrides = {}) =>
  interpretBody({
    company: tradeCompany,
    month: command.accountingDate.slice(0, 7),
    scope: { kind: "tradeAction", command, fingerprint },
    ...overrides,
  });

export const sentActionContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "tradeAction" }>;

/** Registers the file's cleanup and returns `start(mode)`: company AI with trade and markers. */
export function actionInterpretHarness() {
  const startSettlement = settlementInterpretHarness();
  return async function start(mode?: Parameters<typeof startSettlement>[0]) {
    const started = await startSettlement(mode);
    return { ...started, ...actionSteps(started) };
  };
}

/** The rate a foreign advance's confirmation names; other actions carry none. */
const confirmRate = (preview: TradeActionPreview) =>
  preview.fx && "grossAccMinor" in preview.fx && !("netAccMinor" in preview.fx)
    ? { rate: { validFrom: preview.fx.rate.validFrom, version: preview.fx.rate.version } }
    : {};

type Service = Started["target"]["tradeDocs"];

async function revisionOf(service: Service, itemId: string) {
  const page = await service.openItems(tradeCompany, { limit: 500 });
  const item = page.items.find((entry) => entry.itemId === itemId);
  if (!item) throw new Error(`No open item ${itemId}`);
  return item.revision;
}

const header = (date: string) => ({
  company: tradeCompany,
  actionId: randomUUID(),
  accountingDate: date,
  documentDate: date,
  taxDate: date,
});

/** Previews, confirms and settles for company AI. */
function actionSteps(started: Started) {
  const service = started.target.tradeDocs;
  async function confirmAction(command: TradeActionCommand) {
    const preview = await service.previewAction(command);
    const confirmation = { idempotencyKey: randomUUID(), confirmation: "POST" as const };
    return service.confirmAction({
      command,
      fingerprint: preview.fingerprint,
      ...confirmation,
      ...confirmRate(preview),
    });
  }
  return {
    previewAction: (command: TradeActionCommand) => service.previewAction(command),
    confirmAction,
    previewActionOverHttp: (command: TradeActionCommand) =>
      posted(started, "/api/v1/trade/actions/preview", command),
    ...actionCommands(service),
    /** Confirms the marker customer's CNY receipt of `itemIds` in full; returns its payment id. */
    async settleInFull(date: string, picks: readonly [string, number][]) {
      const command = await started.markerCommand(date, picks);
      await started.confirm(command);
      return command.paymentId;
    },
    markerParty: invoiceMarkers.party,
  };
}

/** Commands for the five adjustments of company AI, at the items' current revisions. */
function actionCommands(service: Service) {
  const revision = (itemId: string) => revisionOf(service, itemId);
  return {
    advance: (date: string, side: TradeSide, party: string, currency: string, gross: number) =>
      ({
        ...header(date),
        kind: "advance",
        side,
        party,
        currency,
        gross,
        dimensions: {},
      }) as const satisfies TradeActionCommand,
    /** Credits `quantity` of each of `lineIds` of `invoiceId`. */
    async credit(date: string, invoiceId: string, lines: readonly [string, string][]) {
      return {
        ...header(date),
        kind: "credit",
        invoiceId,
        revision: await revision(invoiceId),
        lines: lines.map(([sourceLineId, quantity]) => ({ sourceLineId, quantity })),
      } as const satisfies TradeActionCommand;
    },
    async apply(date: string, sourceId: string, targetId: string, gross: number) {
      return {
        ...header(date),
        kind: "apply",
        sourceId,
        sourceRevision: await revision(sourceId),
        targetId,
        targetRevision: await revision(targetId),
        gross,
      } as const satisfies TradeActionCommand;
    },
    async cancel(date: string, itemId: string) {
      return {
        ...header(date),
        kind: "cancel",
        itemId,
        revision: await revision(itemId),
        relatedRevision: null,
        reason: cancelReason,
      } as const satisfies TradeActionCommand;
    },
    async reverse(date: string, settlementId: string, itemIds: readonly string[]) {
      const items = [];
      for (const itemId of itemIds) items.push({ itemId, revision: await revision(itemId) });
      return {
        ...header(date),
        kind: "reverse",
        settlementId,
        items,
        reason: cancelReason,
      } as const satisfies TradeActionCommand;
    },
  };
}

/**
 * One CNY command of each kind, all valid together on 2026-03-05 for the marker customer: an
 * advance of 200.00; a credit of one 100.00 line (113.00 with tax) of a 452.00 invoice; an apply of
 * a confirmed 300.00 advance to a second 452.00 invoice; a cancel of a third; a reversal of the
 * full receipt of a fourth.
 */
export async function cnyActions(started: ActionStarted) {
  const invoices: string[] = [];
  for (let n = 0; n < 4; n += 1) invoices.push(await started.post(markerInvoice("2026-03-02")));
  const [credited, applied, cancelled, paid] = invoices as [string, string, string, string];
  const advance = started.advance("2026-03-03", "AR", invoiceMarkers.party, "CNY", 30_000);
  await started.confirmAction(advance);
  const paymentId = await started.settleInFull("2026-03-04", [[paid, 45_200]]);
  const date = "2026-03-05";
  return {
    invoices,
    advance: started.advance(date, "AR", invoiceMarkers.party, "CNY", 20_000),
    credit: await started.credit(date, credited, [["LI21ZX1", "1"]]),
    apply: await started.apply(date, advance.actionId, applied, 30_000),
    cancel: await started.cancel(date, cancelled),
    reverse: await started.reverse(date, paymentId, [paid]),
  };
}

/** POSTs `body` to `path` and returns the status with the JSON body. */
async function posted(started: Started, path: string, body: unknown): Promise<Reply> {
  const response = await fetch(`${started.target.base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: (await response.json()) as Reply["body"] };
}
