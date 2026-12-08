import type { AiInterpretContext, InterpretClock } from "@erp/core/application";
import { tradeInvoicePageSchema } from "@erp/core/contracts/trade-documents";
import { afterEach } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "./ai-intent.ts";
import { interpretBody } from "./ai-interpret.ts";
import {
  FIXED_NOW,
  type Invoice,
  invoices,
  seedFixtureInvoices,
} from "./ai-interpret-invoice-list-data.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { type Call, httpCall } from "./textbook-http.ts";

// AI-18 (D1021) HTTP harness: the AI fixture on one injected clock behind a recording demo adapter
// or a copilot port whose wire payload is kept, with the list invoices of
// ai-interpret-invoice-list-data.ts written into its DEFAULT company.
const modes = {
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

export const fixedClock = (now = FIXED_NOW): InterpretClock => ({ now: () => now });

export type ListFilter = { party?: string; side?: "AP" | "AR"; from?: string; to?: string };

/** The interpret request for the list under `filter`; `overrides` replace top-level keys. */
export const listBody = (filter: object = {}, overrides: object = {}) =>
  interpretBody({
    company: "DEFAULT",
    month: "2026-03",
    scope: { kind: "tradeInvoiceList", ...filter },
    ...overrides,
  });

/** Registers the file's cleanup and returns `start(mode, clock, rows)`: the fixture, seeded. */
export function invoiceListHarness() {
  let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
  let tracking: { stop(): void } | undefined;
  afterEach(async () => {
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  });
  return async function start(
    mode: keyof typeof modes = "demo",
    clock = fixedClock(),
    rows: readonly Invoice[] = invoices,
  ) {
    tracking = trackSqliteConnections();
    const adapter = modes[mode]();
    fixture = await aiHttpFixture(adapter.port, adapter.provider, clock);
    await seedFixtureInvoices(fixture, rows);
    return { target: fixture, adapter, call: httpCall(fixture.base) };
  };
}

export const sentContext = (adapter: { calls: AiCall[] }) =>
  adapter.calls.at(-1)?.context as Extract<AiInterpretContext, { scope: "tradeInvoiceList" }>;

/** Every row of the list endpoint under `filter`, two per page so the cursor is exercised. */
export async function listAll(call: Call, filter: ListFilter = {}) {
  const query = new URLSearchParams({ company: "DEFAULT", limit: "2", ...filter });
  const items = [];
  for (let cursor: string | null = null; ; ) {
    if (cursor) query.set("cursor", cursor);
    const page = tradeInvoicePageSchema.parse(await call("GET", `/api/v1/trade/invoices?${query}`));
    items.push(...page.items);
    cursor = page.nextCursor;
    if (!cursor) return items;
  }
}

const minorOf = (amount: string) => Number(amount.replace(".", ""));

/** "side currency" → [rows, Σ gross minor] from the list endpoint's rows. */
export function listTotals(items: readonly { side: string; currency: string; gross: number }[]) {
  const totals = new Map<string, [number, number]>();
  for (const { side, currency, gross } of items) {
    const [count, sum] = totals.get(`${side} ${currency}`) ?? [0, 0];
    totals.set(`${side} ${currency}`, [count + 1, sum + gross]);
  }
  return totals;
}

/** The same totals from the sent groups, in their order. */
export const groupTotals = (context: {
  groups: readonly { side: string; currency: string; invoiceCount: number; gross: string }[];
}) =>
  new Map(
    context.groups.map((group) => [
      `${group.side} ${group.currency}`,
      [group.invoiceCount, minorOf(group.gross)] as [number, number],
    ]),
  );
