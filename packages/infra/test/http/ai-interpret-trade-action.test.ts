import { FxService } from "@erp/core/application";
import type { TradeActionCommand } from "@erp/core/domain";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  type ActionStarted,
  actionBody,
  actionInterpretHarness,
  cnyActions,
} from "../support/ai-interpret-action-http.ts";
import { tradeCompany } from "../support/ai-interpret-trade.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-24 (D1079) AC 1 and 3 (AC 2: ai-interpret-trade-action-context.test.ts) on company AI under
// the fixed clock 2026-03-10T12:00Z. Every marker invoice is 400.00 net + 52.00 tax = 452.00.
const start = actionInterpretHarness();
const otherFingerprint = "0".repeat(64);

/** Expects `body` to be refused with `status` before any adapter call. */
async function expectRefused(started: ActionStarted, body: unknown, status: number) {
  const reply = await started.interpret(body);
  expect(reply.status, JSON.stringify(reply.body)).toBe(status);
  expect(started.adapter.calls).toEqual([]);
  return reply;
}

it("accepts each kind with its current fingerprint and writes nothing (AC1, AC3)", async () => {
  const started = await start();
  const { invoices: _, ...commands } = await cnyActions(started);
  const quoted = { advance: "200.00", credit: "113.00", apply: "300.00" };
  for (const [kind, command] of Object.entries(commands)) {
    const { fingerprint } = await started.previewAction(command);
    await expectNoWritesTo(started.target.filename, async () => {
      const answer = await askInterpret(started.target, actionBody(command, fingerprint));
      const amount = quoted[kind as keyof typeof quoted] ?? "452.00";
      expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining(amount) });
    });
  }
  expect(started.adapter.calls).toHaveLength(5);
}, 60_000);

it("answers 400 to a malformed scope, a wrong company or a wrong month (AC1)", async () => {
  const started = await start();
  const { credit, advance } = await cnyActions(started);
  const { fingerprint } = await started.previewAction(credit);
  const { actionId: _, ...missing } = credit;
  const refused = [
    actionBody({ ...credit, extra: true } as never, fingerprint),
    actionBody(missing as never, fingerprint),
    actionBody({ ...advance, kind: "settle" } as never, fingerprint),
    actionBody({ ...credit, lines: [] }, fingerprint),
    actionBody(credit, fingerprint.toUpperCase()),
    actionBody(credit, fingerprint.slice(1)),
    actionBody(credit, fingerprint, { company: "DEFAULT" }),
    actionBody(credit, fingerprint, { month: "2026-02" }),
  ];
  await expectNoWritesTo(started.target.filename, async () => {
    for (const body of refused) await expectRefused(started, body, 400);
  });
}, 60_000);

it("refuses a command its preview refuses with the preview's status and code (AC1)", async () => {
  const started = await start();
  const { credit, apply, cancel } = await cnyActions(started);
  const commands: TradeActionCommand[] = [
    // More than the line's 3 units.
    { ...credit, lines: [{ sourceLineId: "LI21ZX1", quantity: "4" }] },
    // More than the advance's 300.00.
    { ...apply, gross: 30_001 },
    // The item's revision moves on once the credit is confirmed.
    { ...credit, actionId: crypto.randomUUID() },
    // An item that does not exist.
    { ...cancel, itemId: crypto.randomUUID() },
  ];
  await started.confirmAction(credit);
  for (const command of commands) {
    const preview = await started.previewActionOverHttp(command);
    expect(preview.status, JSON.stringify(preview.body)).toBeGreaterThanOrEqual(400);
    const reply = await expectRefused(
      started,
      actionBody(command, otherFingerprint),
      preview.status,
    );
    const { requestId: _, ...shared } = preview.body;
    expect(reply.body).toEqual({ ...shared, requestId: expect.any(String) });
  }
}, 60_000);

it("answers 409 fingerprint / stale once the data behind the preview changed (AC1, AC3)", async () => {
  const started = await start();
  await started.enableUsd();
  const command = started.advance("2026-03-05", "AP", "V1", "USD", 10_000);
  const { fingerprint } = await started.previewAction(command);
  await expectRefused(started, actionBody(command, otherFingerprint), 409);
  // A newer spot rate for the action day changes the preview behind the same command.
  await new FxService(started.target.store).addRate(tradeCompany, {
    ...{ type: "spot", currency: "USD", validFrom: "2026-03-04", rate: "7.25", factor: 1 },
  });
  await expectNoWritesTo(started.target.filename, async () => {
    const reply = await expectRefused(started, actionBody(command, fingerprint), 409);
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
