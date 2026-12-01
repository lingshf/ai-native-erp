// TAX-03 review: confirm replay, stale-first confirms and the bounded event history (tax design §4 R8).
import { describe, expect, it } from "vitest";
import { TAX_EVENTS_PAGE_SIZE } from "@erp/core/application";
import { withRawDatabase } from "../../../infra/test/support/tax-ledger.ts";
import {
  company,
  settlementAccount,
  useTaxSettlementApp,
} from "../../../infra/test/support/tax-settlement-app.ts";

const app = useTaxSettlementApp();
const stale = expect.objectContaining({ reason: "TAX_SETTLEMENT_STALE" });
const keyMisuse = { code: "CONFLICT", issue: { path: "idempotencyKey" } };

/** July settled to 400 payable. */
async function settledJuly() {
  await app().configure();
  await app().sale("2026-07-10", 1200);
  await app().purchase("2026-07-20", 800);
  await app().settle("2026-07", "2026-07-31");
}

async function confirmablePayment(amountMinor: number) {
  const request = { company, accountingDate: "2026-08-10", amountMinor };
  const { fingerprint } = await app().tax.previewPayment(request);
  return { ...request, fingerprint, idempotencyKey: app().tools.id() };
}

describe("replay", () => {
  it("rejects a repeated key whose request changed, even with the old fingerprint", async () => {
    await settledJuly();
    const confirm = await confirmablePayment(150);
    await app().tax.confirmPayment(confirm);
    const before = app().rowCounts();
    for (const changed of [{ amountMinor: 100 }, { accountingDate: "2026-08-11" }])
      await expect(app().tax.confirmPayment({ ...confirm, ...changed })).rejects.toMatchObject(
        keyMisuse,
      );
    const cancelUnderKey = { ...confirm, eventId: "TS-000001", accountingDate: "2026-08-10" };
    await expect(app().tax.confirmCancel(cancelUnderKey)).rejects.toMatchObject(keyMisuse);
    expect(app().rowCounts()).toEqual(before);
  });

  it("returns the original response after the event was cancelled", async () => {
    await settledJuly();
    const confirm = await confirmablePayment(150);
    const original = await app().tax.confirmPayment(confirm);
    await app().cancel("TP-000001", "2026-08-12");
    const before = app().rowCounts();
    expect(await app().tax.confirmPayment(confirm)).toEqual(original);
    expect(original.event?.cancelledBy).toBeNull();
    expect(app().rowCounts()).toEqual(before);
  });
});

describe("stale first", () => {
  it("answers a payment previewed before another payment with STALE, not the rule", async () => {
    await settledJuly();
    const full = await confirmablePayment(400);
    await app().pay("2026-08-10", 100);
    const before = app().rowCounts();
    await expect(app().tax.confirmPayment(full)).rejects.toEqual(stale);
    expect(app().rowCounts()).toEqual(before);
    const { fingerprint, idempotencyKey, ...fresh } = full;
    await expect(app().tax.previewPayment(fresh)).rejects.toMatchObject({
      reason: "TAX_PAYMENT_EXCEEDS",
    });
  });

  it("answers a cancel of an event that is no longer the latest with STALE", async () => {
    await settledJuly();
    await app().pay("2026-08-10", 100);
    const request = { company, eventId: "TP-000001", accountingDate: "2026-08-12" };
    const { fingerprint } = await app().tax.previewCancel(request);
    await app().pay("2026-08-11", 50);
    const before = app().rowCounts();
    const confirm = { ...request, fingerprint, idempotencyKey: app().tools.id() };
    await expect(app().tax.confirmCancel(confirm)).rejects.toEqual(stale);
    expect(app().rowCounts()).toEqual(before);
    await expect(app().tax.previewCancel(request)).rejects.toMatchObject({
      reason: "TAX_POSITION_NOT_LATEST",
    });
  });
});

describe("cancel date (D780)", () => {
  it("rejects a cancel dated before the event it cancels without writing", async () => {
    await settledJuly();
    await app().pay("2026-08-10", 100);
    const before = app().rowCounts();
    const early = { company, eventId: "TP-000001", accountingDate: "2026-08-09" };
    await expect(app().tax.previewCancel(early)).rejects.toEqual(
      expect.objectContaining({
        reason: "TAX_SETTLEMENT_DATE",
        params: { earliestDate: "2026-08-10" },
      }),
    );
    expect(app().rowCounts()).toEqual(before);
  });
});

/** Zero statements need no journal, so the history can be filled directly. */
function insertZeroStatements(count: number) {
  withRawDatabase(app().filename, (db) => {
    const insert = db.prepare(
      `INSERT INTO tax_position_events(company_id,sequence,event_id,kind,tax_period,accounting_date,
        amount_minor,settlement_account,settings_revision,recorded_at)
        VALUES(?,?,?,'statement','2026-01','2026-01-31',0,?,1,'2026-10-01T00:00:00.000Z')`,
    );
    for (let sequence = 1; sequence <= count; sequence++)
      insert.run(company, sequence, `TS-${String(sequence).padStart(6, "0")}`, settlementAccount);
  });
}

describe("history", () => {
  it("pages more than one page by cursor without gaps or duplicates", async () => {
    await app().configure();
    const total = TAX_EVENTS_PAGE_SIZE + 5;
    insertZeroStatements(total);
    const first = await app().tax.events(company);
    expect(first.items).toHaveLength(TAX_EVENTS_PAGE_SIZE);
    expect(first.nextCursor).toBe("6");
    const second = await app().tax.events(company, { cursor: first.nextCursor ?? "" });
    expect(second.nextCursor).toBeNull();
    const sequences = [...first.items, ...second.items].map((event) => event.sequence);
    expect(sequences).toEqual(Array.from({ length: total }, (_, index) => total - index));
  });
});
