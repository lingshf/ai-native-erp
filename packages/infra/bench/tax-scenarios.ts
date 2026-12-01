// TAX-05 (tax design §8, D722): T1–T3b statement preview and confirm, the T6 baseline and T6
// payment preview and confirm. Every write is put back untimed, so all samples see the same ledger.
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import {
  taxCancelPreviewSchema,
  taxConfirmResultSchema,
  taxPaymentPreviewSchema,
  taxPositionSchema,
  taxStatementPreviewSchema,
  type TaxEventDto,
} from "@erp/core/contracts";
import { BASELINE_PAYABLE_MINOR, COMPANY, type TaxPeriodLoad, taxLoad } from "./tax-fixture.ts";
import type { Measure, Sample, Scenario, Server } from "./tax.ts";

export const TAX_BASE = "/api/v1/tax-settlements";
export const POSITION_PATH = `${TAX_BASE}/position?company=${COMPANY}`;
const PATHS = {
  preview: `${TAX_BASE}/preview`,
  confirm: `${TAX_BASE}/confirm`,
  paymentPreview: `${TAX_BASE}/payments/preview`,
  paymentConfirm: `${TAX_BASE}/payments/confirm`,
  cancel: (eventId: string, step: "preview" | "confirm") =>
    `${TAX_BASE}/events/${eventId}/cancel/${step}`,
};
const PAYMENT_MINOR = 1_000;
const RESET = {
  preview: "none: a preview writes nothing",
  statement: "an untimed cancel of the confirmed statement after each sample releases its details",
  payment:
    "an untimed cancel of the confirmed payment after each sample; payable back to 1,000,000",
} as const;

/** Fixed UUIDv4 idempotency keys, apart from the fixture's `…-8000-…` ids. */
const idempotencyKey = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;

/** Untimed reads of the journal lines and claims an event wrote. */
export function ledgerProbe(filename: string) {
  const db = new Database(filename, { readonly: true });
  const lines = db.prepare("SELECT count(*) FROM journal_lines WHERE entry_id=?").pluck();
  const claims = db.prepare("SELECT count(*) FROM tax_detail_claims WHERE event_id=?").pluck();
  return {
    journalLines: (journalId: string) => Number(lines.get(journalId)),
    claims: (eventId: string) => Number(claims.get(eventId)),
    close: () => db.close(),
  };
}
type Probe = ReturnType<typeof ledgerProbe>;

/** Each action: its untimed preparation, then the request a sample times, with its checks. */
export function taxActions(server: Server, probe: Probe) {
  let keys = 0;
  const statementCommand = (load: TaxPeriodLoad) => ({
    company: COMPANY,
    taxPeriod: load.taxPeriod,
    accountingDate: load.endDay,
  });
  const paymentCommand = {
    company: COMPANY,
    accountingDate: taxLoad.C.endDay,
    amountMinor: PAYMENT_MINOR,
  };
  const confirmed = <C>(path: string, command: C, fingerprint: string) =>
    server.http(path, taxConfirmResultSchema, {
      ...command,
      fingerprint,
      idempotencyKey: idempotencyKey(++keys),
    });
  const recorded = (event: TaxEventDto | null, kind: TaxEventDto["kind"]) => {
    assert.ok(event, `no ${kind} event recorded`);
    assert.equal(event.kind, kind);
    return event;
  };

  async function previewStatement(load: TaxPeriodLoad) {
    const result = await server.http(
      PATHS.preview,
      taxStatementPreviewSchema,
      statementCommand(load),
    );
    const { status, groups, lines } = result.value;
    assert.equal(status, "ready");
    assert.equal(groups.length, load.groups);
    assert.equal(
      groups.reduce((sum, group) => sum + group.detailCount, 0),
      load.details,
    );
    assert.equal(lines.length, load.groups + 1);
    return result;
  }
  async function confirmStatement(load: TaxPeriodLoad) {
    const { value } = await previewStatement(load);
    const result = await confirmed(PATHS.confirm, statementCommand(load), value.fingerprint);
    const event = recorded(result.value.event, "statement");
    assert.ok(event.journalId);
    assert.equal(probe.journalLines(event.journalId), load.groups + 1);
    assert.equal(probe.claims(event.eventId), load.details);
    return { ...result, event };
  }
  async function cancel(target: TaxEventDto) {
    const command = { company: COMPANY, accountingDate: target.accountingDate };
    const planned = await server.http(
      PATHS.cancel(target.eventId, "preview"),
      taxCancelPreviewSchema,
      command,
    );
    const path = PATHS.cancel(target.eventId, "confirm");
    const result = await confirmed(path, command, planned.value.fingerprint);
    assert.equal(recorded(result.value.event, "cancel").cancels, target.eventId);
  }
  async function previewPayment() {
    const result = await server.http(PATHS.paymentPreview, taxPaymentPreviewSchema, paymentCommand);
    // The preview reports the payable after this payment, on the 1,000,000 baseline.
    assert.equal(result.value.payableMinor, BASELINE_PAYABLE_MINOR - PAYMENT_MINOR);
    assert.equal(result.value.lines.length, 2);
    return result;
  }
  async function confirmPayment() {
    const { value } = await previewPayment();
    const result = await confirmed(PATHS.paymentConfirm, paymentCommand, value.fingerprint);
    const event = recorded(result.value.event, "payment");
    assert.equal(event.amountMinor, PAYMENT_MINOR);
    return { ...result, event };
  }
  const position = async () => (await server.http(POSITION_PATH, taxPositionSchema)).value;
  async function expectPayable(payableMinor: number) {
    const current = await position();
    assert.equal(current.payableMinor, payableMinor);
    assert.deepEqual(current.credits, []);
  }
  return {
    previewStatement,
    confirmStatement,
    cancel,
    previewPayment,
    confirmPayment,
    position,
    expectPayable,
  };
}
type Actions = ReturnType<typeof taxActions>;

/** Runs a scenario and checks the position is the same before and after it. */
async function keepsPosition<T>(actions: Actions, scenario: () => Promise<T>): Promise<T> {
  const before = await actions.position();
  const result = await scenario();
  const after = await actions.position();
  assert.equal(after.payableMinor, before.payableMinor);
  assert.deepEqual(after.credits, before.credits);
  assert.equal(after.lastEvent?.eventId, before.lastEvent?.eventId);
  return result;
}

/** T1–T3b: statement preview and confirm of 1,000 and of 10,000 details; no budget yet (§8). */
export async function measureStatements(actions: Actions, measure: Measure) {
  const steps = [
    ["T1", "T2", taxLoad.A],
    ["T3a", "T3b", taxLoad.B],
  ] as const;
  const scenarios: Scenario[] = [];
  for (const [previewName, confirmName, load] of steps) {
    const preview = () => actions.previewStatement(load);
    const confirm = async () => {
      const result = await actions.confirmStatement(load);
      await actions.cancel(result.event);
      return result;
    };
    const suffix = `statement-%-${load.details}`;
    const run = (name: string, path: string, sample: () => Promise<Sample>, reset: string) =>
      keepsPosition(actions, () => measure(name, path, null, sample, reset));
    scenarios.push(
      await run(
        `${previewName}-${suffix.replace("%", "preview")}`,
        PATHS.preview,
        preview,
        RESET.preview,
      ),
      await run(
        `${confirmName}-${suffix.replace("%", "confirm")}`,
        PATHS.confirm,
        confirm,
        RESET.statement,
      ),
    );
  }
  return scenarios;
}

/** T6 baseline, untimed after T1–T3b: one settled statement of period C, payable 1,000,000. */
export async function settleBaseline(actions: Actions) {
  const { event } = await actions.confirmStatement(taxLoad.C);
  assert.equal(event.amountMinor, BASELINE_PAYABLE_MINOR);
  await actions.expectPayable(BASELINE_PAYABLE_MINOR);
  return { eventId: event.eventId, kind: event.kind, amountMinor: event.amountMinor };
}

/** T6: payment preview and confirm of 1,000 on the baseline, each at the posting budget. */
export async function measurePayments(actions: Actions, measure: Measure, budgetMs: number) {
  const preview = () => actions.previewPayment();
  const confirm = async () => {
    const result = await actions.confirmPayment();
    await actions.expectPayable(BASELINE_PAYABLE_MINOR - PAYMENT_MINOR);
    await actions.cancel(result.event);
    await actions.expectPayable(BASELINE_PAYABLE_MINOR);
    return result;
  };
  return [
    await keepsPosition(actions, () =>
      measure("T6-payment-preview", PATHS.paymentPreview, budgetMs, preview, RESET.preview),
    ),
    await keepsPosition(actions, () =>
      measure("T6-payment-confirm", PATHS.paymentConfirm, budgetMs, confirm, RESET.payment),
    ),
  ];
}
