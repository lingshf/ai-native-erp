import { FxService } from "@erp/core/application";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { markerInvoice } from "../support/ai-interpret-invoice-markers.ts";
import {
  settlementBody,
  settlementInterpretHarness,
} from "../support/ai-interpret-settlement-http.ts";
import { tradeCompany } from "../support/ai-interpret-trade.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-23 (D1072) AC 1 and 3 (AC 2: ai-interpret-trade-settlement-context.test.ts) on company AI
// under the fixed clock 2026-03-10T12:00Z. The marker AR invoice is 400.00 net + 52.00 tax =
// 452.00 gross; N30 gives 1.5 % of the net until seven days after its date (6.00 here).
const start = settlementInterpretHarness();
const otherFingerprint = "0".repeat(64);

type Started = Awaited<ReturnType<typeof start>>;
/** Expects `body` to be refused with `status` before any adapter call. */
async function expectRefused(started: Started, body: unknown, status: number) {
  const reply = await started.interpret(body);
  expect(reply.status, JSON.stringify(reply.body)).toBe(status);
  expect(started.adapter.calls).toEqual([]);
  return reply;
}

it("accepts a valid command with its current fingerprint and writes nothing (AC1, AC3)", async () => {
  const started = await start();
  const id = await started.post(markerInvoice("2026-03-02"));
  const command = await started.markerCommand("2026-03-05", [[id, 45200, true]]);
  const { fingerprint } = await started.preview(command);
  await expectNoWritesTo(started.target.filename, async () => {
    const answer = await askInterpret(started.target, settlementBody(command, fingerprint));
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("446.00") });
  });
  expect(started.adapter.calls).toHaveLength(1);
}, 60_000);

it("answers 400 to a malformed scope, a wrong company or a wrong month (AC1)", async () => {
  const started = await start();
  const id = await started.post(markerInvoice("2026-03-02"));
  const command = await started.markerCommand("2026-03-05", [[id, 45200]]);
  const { fingerprint } = await started.preview(command);
  const { paymentId: _, ...missing } = command;
  const refused = [
    settlementBody({ ...command, extra: true } as never, fingerprint),
    settlementBody(missing as never, fingerprint),
    settlementBody(command, fingerprint.toUpperCase()),
    settlementBody(command, fingerprint.slice(1)),
    settlementBody(command, fingerprint, { company: "DEFAULT" }),
    settlementBody(command, fingerprint, { month: "2026-02" }),
    settlementBody({ ...command, items: [] }, fingerprint),
  ];
  await expectNoWritesTo(started.target.filename, async () => {
    for (const body of refused) await expectRefused(started, body, 400);
  });
}, 60_000);

it("refuses a command its preview refuses with the preview's status and code (AC1)", async () => {
  const started = await start();
  const late = await started.post(markerInvoice("2026-01-30"));
  const open = await started.post(markerInvoice("2026-03-02"));
  const paid = await started.markerCommand("2026-03-05", [[open, 10000]]);
  const commands = [
    // 2026-03-05 is after the discount date 2026-02-06: the discount is not available.
    await started.markerCommand("2026-03-05", [[late, 45200, true]]),
    // More than the item's 452.00 open balance.
    await started.markerCommand("2026-03-05", [[open, 45201]]),
    // The item's revision moves on once `paid` is confirmed.
    paid,
  ];
  await started.confirm({ ...paid, paymentId: crypto.randomUUID() });
  for (const command of commands) {
    const preview = await started.previewOverHttp(command);
    expect(preview.status, JSON.stringify(preview.body)).toBeGreaterThanOrEqual(400);
    const reply = await expectRefused(
      started,
      settlementBody(command, otherFingerprint),
      preview.status,
    );
    const { requestId: _, ...shared } = preview.body;
    expect(reply.body).toEqual({ ...shared, requestId: expect.any(String) });
  }
}, 60_000);

it("answers 409 fingerprint / stale once the data behind the preview changed (AC1, AC3)", async () => {
  const started = await start();
  await started.enableUsd();
  const id = await started.usdInvoice("AP", "2026-02-10", "100.00");
  const command = await started.command("AP", "V1", "USD", "2026-03-05", [[id, 10000]]);
  const { fingerprint } = await started.preview(command);
  await expectRefused(started, settlementBody(command, otherFingerprint), 409);
  // A newer spot rate for the settlement day changes the preview behind the same command.
  await new FxService(started.target.store).addRate(tradeCompany, {
    ...{ type: "spot", currency: "USD", validFrom: "2026-03-04", rate: "7.25", factor: 1 },
  });
  await expectNoWritesTo(started.target.filename, async () => {
    const reply = await expectRefused(started, settlementBody(command, fingerprint), 409);
    // The body the web panel's stale check (interpret-panel.tsx) recognises.
    expect(reply.body).toEqual({
      code: "CONFLICT",
      messageKey: "api.error.conflict",
      params: {},
      fieldErrors: [{ path: "fingerprint", messageKey: "api.error.tradeDocument.stale" }],
      requestId: expect.any(String),
      retryable: false,
    });
  });
}, 60_000);
