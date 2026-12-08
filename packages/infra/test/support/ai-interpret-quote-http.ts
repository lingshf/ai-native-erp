import type { AiInterpretContext, InterpretClock } from "@erp/core/application";
import { tradeQuoteSchema } from "@erp/core/contracts/trade-quotes";
import { fa2Merchandising } from "@erp/core/textbook";
import type { TradeCycleScenario } from "@erp/core/textbook";
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { type Call, httpCall } from "./textbook-http.ts";
import { setupTradeCompany } from "./textbook-trade.ts";

// AI-17 (D1012) HTTP test harness: the AI fixture on one injected clock behind a recording demo
// adapter or a copilot port whose wire payload is kept, with FA-2's accounts saved as QF2 under
// unique marker codes and names, so a test can assert none of them reaches the adapter.
export const QF2 = "QF2";
export const FIXED_NOW = "2026-03-10T12:00:00.000Z";
export const markers = {
  customer: "CUSTQ17ZX",
  customerName: "晴川实验学校报价隐私标记Q17ZX长名称",
  vendor: "VENDQ17ZX",
  product: "PRODQ17ZX",
  productName: "报价标记笔记本Q17ZX",
  taxCode: "VTXQ17ZX",
};
const sample: TradeCycleScenario = {
  ...fa2Merchandising,
  taxCode: { code: markers.taxCode, ratePercent: "13" },
  parties: [
    { code: markers.vendor, name: "远山纸业Q17ZX", side: "AP" },
    { code: markers.customer, name: markers.customerName, side: "AR" },
  ],
  product: { code: markers.product, name: markers.productName, unitCost: "10" },
};

/** The recording demo adapter or a copilot port whose wire payload is kept. */
export const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};

/** A clock fixed at `now`. */
export const fixedClock = (now = FIXED_NOW): InterpretClock => ({ now: () => now });

/** The interpret request for one quote; `scope` adds to or replaces the tradeQuote scope. */
export const quoteBody = (quoteId: string, scope: object = {}, overrides: object = {}) =>
  interpretBody({
    company: QF2,
    month: "2026-03",
    scope: { kind: "tradeQuote", quoteId, ...scope },
    ...overrides,
  });

/** Registers the file's cleanup and returns `start(mode, clock)`: a fixture with QF2 set up. */
export function quoteInterpretHarness() {
  let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(mode: keyof typeof modes = "demo", clock = fixedClock()) {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider, clock);
    const call = httpCall(fixture.base);
    await setupTradeCompany(call, QF2, sample);
    return { target: fixture, adapter, call };
  };
}

export const sentContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "tradeQuote" }>;

/** Line `lineNo` of a quote: `quantity` × 100.00 less 10 % on even lines, so lines differ. */
const quoteLine = (lineNo: number, quantity = String(lineNo)) => ({
  lineId: `ln-q17-${lineNo}`,
  product: markers.product,
  taxCode: markers.taxCode,
  quantity,
  unitPrice: "100.00",
  discountPercent: lineNo % 2 === 0 ? "10" : "0",
  taxableCharge: "0",
});

/** Saves quote `quoteId` for the marker customer with `count` lines; returns the read endpoint's DTO. */
export async function saveQuote(
  call: Call,
  quoteId: string,
  { count = 2, quoteDate = "2026-03-10", validUntil = "2026-04-09" } = {},
) {
  await call("POST", "/api/v1/trade/quotes", {
    company: QF2,
    quoteId,
    party: markers.customer,
    currency: "CNY",
    quoteDate,
    validUntil,
    priceIncludesTax: false,
    rounding: "line",
    lines: Array.from({ length: count }, (_line, at) => quoteLine(at + 1)),
  });
  return readQuote(call, quoteId);
}

export async function readQuote(call: Call, quoteId: string) {
  return tradeQuoteSchema.parse(
    await call("GET", `/api/v1/trade/quotes/${quoteId}?company=${QF2}`),
  );
}

/** Converts `quoteId` into sales order `orderId` on the fixed business day. */
export const convertQuote = (call: Call, quoteId: string, orderId: string) =>
  call("POST", `/api/v1/trade/quotes/${quoteId}/convert`, {
    company: QF2,
    orderId,
    orderDate: FIXED_NOW.slice(0, 10),
  });
