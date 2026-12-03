import { randomUUID } from "node:crypto";
import { errorSchema } from "@erp/core/contracts";
import {
  tradeItemDetailSchema,
  tradeReconciliationSchema,
  tradeReportSchema,
} from "@erp/core/contracts/trade-reporting";
import type { AiPort } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { aiHttpFixture, holdable } from "../support/ai-http.ts";
import { copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  arInvoice,
  enableUsd,
  seedHandFixture,
  seedSettledSignedLedger,
  seedTrade,
  tradeBody,
  tradeCompany,
} from "../support/ai-interpret-trade.ts";
import {
  ageingFromReport,
  reconciliationFromReport,
  tradeItemFromDetail,
} from "../support/ai-interpret-trade-parity.ts";
import { trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-06 (AI epic §2.1 AI-06 rows, D864) ACs 1, 3 and 7: row limits, equality with the trade report
// endpoints the pages show, and the errors (400, 404 passed through, 409 busy).
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

async function start(port: AiPort = copilotPort("Synthetic interpretation.").port) {
  tracking = trackSqliteConnections();
  const recorded = recordingPort(port);
  fixture = await aiHttpFixture(recorded.port, "copilot");
  return { target: fixture, recorded };
}
const contextOf = (recorded: { calls: readonly { context: unknown }[] }) =>
  recorded.calls.at(-1)?.context as Record<string, unknown>;
const report = async (target: Fixture, path: string) =>
  fetch(`${target.base}/api/v1/trade/reports/${path}company=${tradeCompany}&month=2026-02`);

it("sends the 10 most overdue items, by overdue days then itemId", async () => {
  const { target, recorded } = await start();
  const post = await seedTrade(target);
  // Due 5 days after the date: 2026-01-01 is 53 days overdue at 2026-02-28, 2026-01-11 is 43.
  const tie = [
    await post(arInvoice("C5", "2026-01-01", "1")),
    await post(arInvoice("C5", "2026-01-01", "2")),
  ];
  for (let day = 2; day <= 11; day++)
    await post(arInvoice("C5", `2026-01-${String(day).padStart(2, "0")}`, String(day + 2)));
  await askInterpret(target, tradeBody({ kind: "ageing" }));
  const overdue = contextOf(recorded).overdue as { remaining: string; overdueDays: number }[];
  const [first, second] =
    (tie[0] ?? "") < (tie[1] ?? "") ? ["113.00", "226.00"] : ["226.00", "113.00"];
  expect(overdue.map((item) => [item.remaining, item.overdueDays])).toEqual([
    [first, 53],
    [second, 53],
    ...Array.from({ length: 8 }, (_, index) => [`${(index + 4) * 113}.00`, 52 - index]),
  ]);
}, 60_000);

it("answers 50 reconciliation accounts and returns scope_too_large for 51", async () => {
  const { target, recorded } = await start();
  await seedHandFixture(target);
  const saveControl = (code: string) =>
    target.master.saveAccount(
      tradeCompany,
      {
        code,
        name: `Control ${code}`,
        category: "ASSET",
        reportGroup: "receivables",
        controlModule: "AR",
        purpose: "control",
        normalSide: "DEBIT",
        contraOf: null,
        active: true,
        manualAllowed: false,
      },
      0,
    );
  for (let index = 1; index <= 46; index++)
    await saveControl(`13${String(index).padStart(2, "0")}`);
  const body = tradeBody({ kind: "reconciliation" });
  expect(await askInterpret(target, body)).toMatchObject({ status: "answer" });
  expect(contextOf(recorded).accounts).toHaveLength(50);
  await saveControl("1399");
  expect(await askInterpret(target, body)).toEqual({
    status: "invalid",
    issues: [{ path: [], code: "scope_too_large" }],
  });
  expect(recorded.calls).toHaveLength(1);
}, 60_000);

it("matches the report endpoints field for field and keeps USD in its own group", async () => {
  const { target, recorded } = await start();
  const { post, x } = await seedHandFixture(target);
  await enableUsd(target);
  await post(arInvoice("C1", "2026-02-14", "3", "USD"));
  await seedSettledSignedLedger(target, post, x);

  const openItems = tradeReportSchema.parse(await (await report(target, "open-items?")).json());
  await askInterpret(target, tradeBody({ kind: "ageing" }));
  expect(contextOf(recorded)).toMatchObject(ageingFromReport(openItems));
  expect(contextOf(recorded).currencies).toMatchObject([
    { currency: "CNY", overdue1_30: "339.00", overdue31_60: "630.00", advanceGross: "300.00" },
    { currency: "USD", notDue: "339.00" },
  ]);

  const recon = tradeReconciliationSchema.parse(
    await (await report(target, "reconciliation?")).json(),
  );
  await askInterpret(target, tradeBody({ kind: "reconciliation" }));
  const accounts = contextOf(recorded).accounts as Record<string, string>[];
  expect(accounts.map(({ name: _, ...row }) => row)).toEqual(
    reconciliationFromReport(recon, "CNY"),
  );
  // Seven distinct amounts on 1300, so a swapped or sign-flipped field cannot match the report.
  const control = accounts.find((row) => row.code === "1300") ?? {};
  const amounts = Object.entries(control).filter(
    ([key]) => !["code", "name", "currency"].includes(key),
  );
  expect(new Set(amounts.map(([, value]) => value)).size).toBe(7);
  expect(control).toMatchObject({
    otherSource: "-7.00",
    tradeDifference: "-15.00",
    difference: "-22.00",
  });

  const detail = tradeItemDetailSchema.parse(
    await (await report(target, `open-items/${x}?`)).json(),
  );
  await askInterpret(target, tradeBody({ kind: "tradeItem", itemId: x }));
  expect(contextOf(recorded).item).toEqual(tradeItemFromDetail(detail));
  expect(contextOf(recorded).item).toMatchObject({
    settlementCount: 1,
    settledGross: "500.00",
    remaining: { gross: "630.00" },
  });
}, 60_000);

it("rejects unknown kinds with 400 and passes the detail endpoint's 404 through", async () => {
  const { target, recorded } = await start();
  await seedHandFixture(target);
  for (const scope of [
    { kind: "openItems" },
    { kind: "ageing", side: "XX" },
    { kind: "reconciliation", side: "AR" },
    { kind: "tradeItem" },
    { kind: "tradeItem", itemId: "not-a-uuid" },
  ])
    expect((await target.send("interpret", tradeBody(scope))).status, JSON.stringify(scope)).toBe(
      400,
    );
  const missing = randomUUID();
  const interpreted = await target.send(
    "interpret",
    tradeBody({ kind: "tradeItem", itemId: missing }),
  );
  const shown = await report(target, `open-items/${missing}?`);
  expect([interpreted.status, shown.status]).toEqual([404, 404]);
  const withoutRequest = async (response: Response) => {
    const { requestId: _, ...body } = errorSchema.parse(await response.json());
    return body;
  };
  expect(await withoutRequest(interpreted)).toEqual(await withoutRequest(shown));
  expect(recorded.calls).toHaveLength(0);
}, 60_000);

it("is busy (409) while another AI call holds the slot", async () => {
  const slot = holdable();
  const { target } = await start(slot.adapter);
  const { x } = await seedHandFixture(target);
  const running = slot.holdNext();
  const held = target.send("interpret", tradeBody({ kind: "ageing" }));
  await running;
  const busy = await target.send("interpret", tradeBody({ kind: "tradeItem", itemId: x }));
  expect(busy.status).toBe(409);
  expect(errorSchema.parse(await busy.json()).messageKey).toBe("api.error.ai.busy");
  slot.release();
  expect((await held).status).toBe(200);
}, 60_000);
