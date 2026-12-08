import { randomUUID } from "node:crypto";
import { type AiInterpretContext, FxService } from "@erp/core/application";
import { tradeInvoiceDetailSchema } from "@erp/core/contracts/trade-documents";
import type { TradeSettlementCommand, TradeSide } from "@erp/core/domain";
import { afterEach } from "vitest";
import { aiHttpFixture } from "./ai-http.ts";
import type { AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import { invoiceMarkers, saveMarkerMasters } from "./ai-interpret-invoice-markers.ts";
import { fixedClock, modes } from "./ai-interpret-quote-http.ts";
import { foreignInvoice, seedFxSettings } from "./ai-interpret-tax-fx.ts";
import { seedTrade, tradeCompany } from "./ai-interpret-trade.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { httpCall } from "./textbook-http.ts";

// AI-23 (D1072) HTTP test harness: company AI of aiHttpFixture (CNY, scale 2) with the AI-06 trade
// masters (2026-01..03 open; N30 = 30 days, 1.5 % within 7 days), the AI-21 marker customer and,
// on request, USD booked at spot 7.10 (from 2026-01-01), 7.30 (from 2026-02-15) and settled at
// 7.20 (from 2026-03-01). Settlements are previewed and confirmed through TradeDocumentService.

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
/** [item id, gross paid in minor units, take the cash discount]. */
export type Pick = readonly [itemId: string, gross: number, takeDiscount?: boolean];
export interface Reply {
  readonly status: number;
  readonly body: Record<string, unknown>;
}

/** The interpret request for one settlement preview, dated in the command's month. */
export const settlementBody = (
  command: TradeSettlementCommand,
  fingerprint: string,
  overrides: object = {},
) =>
  interpretBody({
    company: tradeCompany,
    month: command.accountingDate.slice(0, 7),
    scope: { kind: "tradeSettlement", command, fingerprint },
    ...overrides,
  });

export const sentSettlementContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "tradeSettlement" }>;

/** Registers the file's cleanup and returns `start(mode)`: company AI with trade and markers. */
export function settlementInterpretHarness() {
  let fixture: Fixture | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(mode: keyof typeof modes = "demo") {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider, fixedClock());
    const target = fixture;
    const post = await seedTrade(target);
    await saveMarkerMasters(target.store);
    return { target, adapter, post, ...settlementSteps(target, post) };
  };
}

/** POSTs `body` to `path` and returns the status with the JSON body. */
async function posted(target: Fixture, path: string, body: unknown): Promise<Reply> {
  const response = await fetch(`${target.base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: (await response.json()) as Reply["body"] };
}

/** Settlement commands, previews and confirmations, and USD invoices, on company AI. */
function settlementSteps(target: Fixture, post: Awaited<ReturnType<typeof seedTrade>>) {
  const service = target.tradeDocs;
  const call = httpCall(target.base);
  const revision = async (itemId: string) =>
    tradeInvoiceDetailSchema.parse(
      await call("GET", `/api/v1/trade/invoices/${itemId}?company=${tradeCompany}`),
    ).openItem.revision;
  /** The command paying `picks` of `party` in `currency` on `date`, at each item's revision. */
  async function command(
    side: TradeSide,
    party: string,
    currency: string,
    date: string,
    picks: readonly Pick[],
  ): Promise<TradeSettlementCommand> {
    const items = [];
    for (const [itemId, gross, takeDiscount = false] of picks)
      items.push({ itemId, revision: await revision(itemId), gross, takeDiscount });
    const dates = { accountingDate: date, documentDate: date, taxDate: date };
    return {
      company: tradeCompany,
      ...dates,
      paymentId: randomUUID(),
      side,
      party,
      currency,
      items,
    };
  }
  return {
    command,
    /** The marker customer's CNY receipt of `picks` on `date`. */
    markerCommand: (date: string, picks: readonly Pick[]) =>
      command("AR", invoiceMarkers.party, "CNY", date, picks),
    preview: (settlement: TradeSettlementCommand) => service.previewSettlement(settlement),
    async confirm(settlement: TradeSettlementCommand) {
      const { fingerprint } = await service.previewSettlement(settlement);
      const confirmation = { idempotencyKey: randomUUID(), confirmation: "POST" as const };
      return service.confirmSettlement({ command: settlement, fingerprint, ...confirmation });
    },
    interpret: (body: unknown) => posted(target, "/api/v1/ai/interpret", body),
    previewOverHttp: (settlement: TradeSettlementCommand) =>
      posted(target, "/api/v1/trade/settlements/preview", settlement),
    /** USD at 7.10 from 2026-01-01, 7.30 from 2026-02-15 and 7.20 from 2026-03-01. */
    async enableUsd() {
      await seedFxSettings(target, ["USD"], post);
      const fx = new FxService(target.store);
      const spot = { type: "spot" as const, currency: "USD", factor: 1 };
      await fx.addRate(tradeCompany, { ...spot, validFrom: "2026-02-15", rate: "7.3" });
      await fx.addRate(tradeCompany, { ...spot, validFrom: "2026-03-01", rate: "7.2" });
    },
    /** A USD invoice of `gross` on `date`: AR to C1 or AP from V1. */
    usdInvoice: (side: TradeSide, date: string, gross: string) =>
      post(foreignInvoice(side, "USD", gross, date)),
  };
}
