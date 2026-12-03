import { AiContextService, AiSettlementSuggestService, type AiPort } from "@erp/core/application";
import { errorSchema } from "@erp/core/contracts";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { holdable } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { interpretBody } from "../support/ai-interpret.ts";
import {
  askMatch,
  cloneItems,
  matchBody,
  matchFixture,
  scriptedPort,
  type MatchFixture,
} from "../support/ai-settlement.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-08 (D866): the `match` payload, the demo FIFO constants, server-side checks of the model's
// reply, stale pass-through, zero writes and the shared AI slot, against a real local API.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: MatchFixture | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
});

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
async function start(port: AiPort) {
  const target = await matchFixture(port, "demo");
  fixture = target;
  return target;
}
const demo = () => start(new DemoAiAdapter());

it("AC1 sends only the first 50 open AR items of the party and currency, key by key", async () => {
  const recording = recordingPort(new DemoAiAdapter());
  const target = await start(recording.port);
  const { a, b, c } = target.items;
  const ap = await target.postInvoice("AP", "M1", "2026-01-01", "10.00");
  const day = (d: string) => ({ document_date: d, due_date: d, discount_date: d });
  const clones = cloneItems(target.filename, a, Array(52).fill(day("2026-01-15")));
  const [otherParty, otherCurrency] = cloneItems(target.filename, a, [
    { ...day("2026-01-02"), party_id: "M2" },
    { ...day("2026-01-02"), currency: "USD" },
  ]);
  await askMatch(target, matchBody("3000.00", { prompt: "  先核旧的  " }));
  const sent = recording.calls[0] as { mode: string; prompt: string; context: never };
  const order = [a, ...[...clones].sort(), b, c];
  expect(sent.mode).toBe("match");
  expect(sent.prompt).toBe("先核旧的");
  const { openItems, ...header } = sent.context as { openItems: { itemId: string }[] };
  expect(header).toEqual({
    company: "AI",
    side: "AR",
    party: "M1",
    currency: "CNY",
    date: "2026-02-20",
    amount: "3000.00",
    language: "zh",
  });
  expect(openItems.map((item) => item.itemId)).toEqual(order.slice(0, 50));
  expect(openItems[0]).toEqual({
    itemId: a,
    externalNo: expect.stringMatching(/^INV-/u),
    documentDate: "2026-01-10",
    dueDate: "2026-01-10",
    discountDate: "2026-01-10",
    remainingGross: "1130.00",
  });
  expect(Object.keys(openItems[49]).sort()).toEqual(Object.keys(openItems[0]).sort());
  const ids = openItems.map((item) => item.itemId);
  for (const excluded of [ap, otherParty, otherCurrency]) expect(ids).not.toContain(excluded);
  expect(JSON.stringify(sent)).not.toMatch(/Fictional|CONSULT|M2/u);
}, 60_000);

it("AC2 demo settles first due first and its previewCommand previews identically", async () => {
  const target = await demo();
  const { a, b, c } = target.items;
  const first = await askMatch(target, matchBody("3000.00"));
  if (first.status !== "candidate") throw new Error(JSON.stringify(first));
  expect(first.items.map(({ itemId, gross }) => [itemId, gross])).toEqual([
    [a, 113000],
    [b, 187000],
  ]);
  expect(first.preview.gross).toBe(300000);
  expect(first.previewOnly).toEqual(["paymentId"]);
  expect(first.previewCommand.paymentId).toMatch(uuidV4);
  expect(first.previewCommand).toMatchObject({
    side: "AR",
    party: "M1",
    accountingDate: "2026-02-20",
    documentDate: "2026-02-20",
    taxDate: "2026-02-20",
  });
  const preview = await fetch(`${target.base}/api/v1/trade/settlements/preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(first.previewCommand),
  });
  expect(preview.status).toBe(200);
  expect(await preview.json()).toEqual(first.preview);
  const all = await askMatch(target, matchBody("5000.00", { language: "en" }));
  if (all.status !== "candidate") throw new Error(JSON.stringify(all));
  expect(all.items.map(({ itemId, gross }) => [itemId, gross])).toEqual([
    [a, 113000],
    [b, 226000],
    [c, 56500],
  ]);
  expect(all.preview.gross).toBe(395500);
  expect(all.explanation).toContain("3955.00 CNY");
  const again = await askMatch(target, matchBody("3000.00"));
  if (again.status !== "candidate") throw new Error("expected a candidate");
  expect(again.previewCommand.paymentId).toMatch(uuidV4);
  expect(again.previewCommand.paymentId).not.toBe(first.previewCommand.paymentId);
}, 60_000);

it("AC3 rejects each bad model reply with its reason code and never previews", async () => {
  const target = await demo();
  const { a, b } = target.items;
  const cases: [object, string][] = [
    [{ items: [{ itemId: crypto.randomUUID(), gross: "1.00" }] }, "unknown_item"],
    [
      {
        items: [
          { itemId: a, gross: "1.00" },
          { itemId: a, gross: "1.00" },
        ],
      },
      "duplicate_item",
    ],
    [{ items: [{ itemId: a, gross: "1130.01" }] }, "exceeds_remaining"],
    [
      {
        items: [
          { itemId: a, gross: "1130.00" },
          { itemId: b, gross: "1870.01" },
        ],
      },
      "exceeds_amount",
    ],
    [{ items: [] }, "empty"],
  ];
  const context = new AiContextService(target.store);
  for (const [reply, code] of cases) {
    const preview = vi.fn();
    const { port, calls } = scriptedPort(() => ({ ...reply, explanation: "Synthetic" }));
    const service = new AiSettlementSuggestService(
      { context: context.settlementMatch.bind(context), preview },
      port,
      journalTools,
      3000,
    );
    const result = await service.suggest(matchBody("3000.00") as never);
    expect(result.status, code).toBe("invalid");
    expect(result.status === "invalid" && result.issues.map((issue) => issue.code)).toContain(code);
    expect(calls).toHaveLength(1);
    expect(preview).not.toHaveBeenCalled();
  }
}, 60_000);

it("AC3 answers invalid without a model call when the party has no open items", async () => {
  const target = await demo();
  const { port, calls } = scriptedPort(() => ({}));
  const context = new AiContextService(target.store);
  const service = new AiSettlementSuggestService(
    { context: context.settlementMatch.bind(context), preview: vi.fn() },
    port,
    journalTools,
    3000,
  );
  for (const body of [matchBody("1.00", { party: "M2" }), matchBody("1.00", { side: "AP" })])
    expect(await service.suggest(body as never)).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "no_open_items" }],
    });
  expect(calls).toHaveLength(0);
}, 60_000);

it("AC4 passes a stale preview through when B changes between the two reads", async () => {
  let target: MatchFixture | undefined;
  const inner = new DemoAiAdapter();
  const port = {
    complete: async (input: Parameters<AiPort["complete"]>[0], signal?: AbortSignal) => {
      if (!target) throw new Error("no fixture");
      const { b } = target.items;
      const command = {
        company: "AI",
        paymentId: crypto.randomUUID(),
        side: "AR" as const,
        party: "M1",
        currency: "CNY",
        accountingDate: "2026-02-10",
        documentDate: "2026-02-10",
        taxDate: "2026-02-10",
        items: [{ itemId: b, revision: 1, gross: 10000, takeDiscount: false }],
      };
      const preview = await target.tradeDocs.previewSettlement(command);
      await target.tradeDocs.confirmSettlement({
        command,
        fingerprint: preview.fingerprint,
        idempotencyKey: crypto.randomUUID(),
        confirmation: "POST",
      });
      return inner.complete(input, signal);
    },
  };
  target = await start(port);
  expect(await askMatch(target, matchBody("3000.00"))).toEqual({
    status: "invalid",
    issues: [{ path: ["items", 1], code: "api.error.tradeDocument.stale" }],
  });
}, 60_000);

it("AC5 writes nothing for a candidate or an invalid answer", async () => {
  const target = await demo();
  for (const amount of ["3000.00", "0.001"])
    await expectNoWritesTo(target.filename, async () => {
      const result = await askMatch(target, matchBody(amount));
      expect(result.status).toBe(amount === "3000.00" ? "candidate" : "invalid");
    });
}, 60_000);

it("AC6 lists match and shares the one AI slot with interpret both ways", async () => {
  const hold = holdable();
  const target = await start(hold.adapter);
  const status = await fetch(`${target.base}/api/v1/ai/status`);
  expect((await status.json()).modes).toContain("match");
  const interpret = interpretBody();
  for (const [first, second, body, other] of [
    ["settlement-suggest", "interpret", matchBody("3000.00"), interpret],
    ["interpret", "settlement-suggest", interpret, matchBody("3000.00")],
  ] as const) {
    const held = hold.holdNext();
    const running = target.send(first, body);
    await held;
    const busy = await target.send(second, other);
    expect(busy.status).toBe(409);
    expect(errorSchema.parse(await busy.json()).messageKey).toBe("api.error.ai.busy");
    hold.release();
    expect((await running).status).toBe(200);
  }
}, 60_000);
