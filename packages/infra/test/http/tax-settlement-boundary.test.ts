// TAX-03 acceptance 8: the entry-boundary table of the task book over HTTP. Every rejection
// answers its status and rule reason and writes nothing.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  addManyTaxAccounts,
  company,
  otherSettlementAccount,
  outputTax,
  paymentAccount,
  receivables,
  settlementAccount,
  useTaxSettlementApp,
} from "../support/tax-settlement-app.ts";
import {
  confirmVia,
  rejection,
  startTaxApi,
  type TaxCall,
  type TaxResponse,
} from "../support/tax-settlement-http.ts";

const app = useTaxSettlementApp();
const settings = { company, settlementAccount, paymentAccount };
const july = { company, taxPeriod: "2026-07", accountingDate: "2026-07-31" };
const payment = (amountMinor: unknown) => ({ company, accountingDate: "2026-08-10", amountMinor });
const confirmation = () => ({ fingerprint: "a".repeat(64), idempotencyKey: randomUUID() });
const parseError = (response: TaxResponse) =>
  expect(response.status, JSON.stringify(response.body)).toBe(400);

/** Settings saved and July (output 1,200, input 800) posted; `settled` also confirms July. */
async function julyApi(settled = false): Promise<TaxCall> {
  const call = await startTaxApi(app().tax);
  await call("POST", "/settings", settings);
  await app().sale("2026-07-10", 1200);
  await app().purchase("2026-07-20", 800);
  if (settled) await confirmVia(call, "", july);
  return call;
}

/** Runs `reject` and checks the evidence tables did not change. */
async function withoutWrites(reject: () => Promise<void>) {
  const before = app().rowCounts();
  await reject();
  expect(app().rowCounts()).toEqual(before);
}

describe("TAX-03 taxPeriod and accountingDate", () => {
  it("rejects a missing, malformed or out-of-range period and a missing or invalid date", async () => {
    const call = await julyApi();
    await withoutWrites(async () => {
      for (const taxPeriod of [undefined, "2026-7", "2026-00", "2026-13"])
        parseError(await call("POST", "/preview", { ...july, taxPeriod }));
      for (const accountingDate of [undefined, "2026-02-30", "31/07/2026"])
        parseError(await call("POST", "/preview", { ...july, accountingDate }));
    });
  });

  it("rejects a date before the period ends", async () => {
    const call = await julyApi();
    const early = await call("POST", "/preview", { ...july, accountingDate: "2026-07-30" });
    expect(rejection(early)).toEqual({ status: 400, reason: "TAX_SETTLEMENT_DATE" });
    expect(early.body.params).toMatchObject({ earliestDate: "2026-07-31" });
  });

  it("rejects a statement above 500 journal lines", async () => {
    const call = await julyApi();
    const accounts = addManyTaxAccounts(app().filename);
    for (const half of [accounts.slice(0, 250), accounts.slice(250)])
      await app().postJournal("TRADE", "2026-07-11", [
        [receivables, half.length],
        ...half.map((account) => [account, -1] as const),
      ]);
    const tooLarge = await call("POST", "/preview", july);
    expect(rejection(tooLarge)).toEqual({ status: 400, reason: "TAX_SETTLEMENT_TOO_LARGE" });
  });
});

describe("TAX-03 settings", () => {
  it("rejects missing, invalid and locked settings", async () => {
    const call = await startTaxApi(app().tax);
    await app().sale("2026-07-10", 1200);
    await withoutWrites(async () => {
      const missing = await call("POST", "/preview", july);
      expect(rejection(missing)).toEqual({ status: 409, reason: "TAX_SETTLEMENT_ACCOUNT_MISSING" });
      const invalid = await call("POST", "/settings", {
        ...settings,
        settlementAccount: outputTax,
      });
      expect(rejection(invalid)).toEqual({ status: 400, reason: "TAX_SETTLEMENT_ACCOUNT_INVALID" });
    });
    await call("POST", "/settings", settings);
    await confirmVia(call, "", july);
    await app().addOtherSettlementAccount();
    const changed = { ...settings, settlementAccount: otherSettlementAccount };
    const locked = await call("POST", "/settings", changed);
    expect(rejection(locked)).toEqual({ status: 409, reason: "TAX_SETTLEMENT_SETTINGS_LOCKED" });
  });
});

describe("TAX-03 amount and fingerprint", () => {
  it("rejects a zero, negative or fractional amount and one above the payable", async () => {
    const call = await julyApi(true);
    await withoutWrites(async () => {
      for (const amountMinor of [0, -1, 1.5, "100", undefined])
        parseError(await call("POST", "/payments/preview", payment(amountMinor)));
      const tooMuch = await call("POST", "/payments/preview", payment(401));
      expect(rejection(tooMuch)).toEqual({ status: 409, reason: "TAX_PAYMENT_EXCEEDS" });
    });
  });

  it("rejects a missing, short or stale fingerprint", async () => {
    const call = await julyApi();
    const { body } = await call("POST", "/preview", july);
    await app().sale("2026-07-25", 50);
    await withoutWrites(async () => {
      const key = { idempotencyKey: randomUUID() };
      parseError(await call("POST", "/confirm", { ...july, ...key }));
      parseError(await call("POST", "/confirm", { ...july, ...key, fingerprint: "a".repeat(63) }));
      const stale = await call("POST", "/confirm", {
        ...july,
        ...key,
        fingerprint: body.fingerprint,
      });
      expect(rejection(stale)).toEqual({ status: 409, reason: "TAX_SETTLEMENT_STALE" });
    });
  });
});

describe("TAX-03 cancel target", () => {
  const cancel = { company, accountingDate: "2026-08-10" };
  const previewCancel = (call: TaxCall, id: string) =>
    call("POST", `/events/${id}/cancel/preview`, cancel);

  it("rejects a malformed or unknown id and one that is not the latest", async () => {
    const call = await julyApi(true);
    await confirmVia(call, "/payments", payment(100));
    await withoutWrites(async () => {
      parseError(await previewCancel(call, "TX-000001"));
      expect((await previewCancel(call, "TS-000009")).status).toBe(404);
      const earlier = await previewCancel(call, "TS-000001");
      expect(rejection(earlier)).toEqual({ status: 409, reason: "TAX_POSITION_NOT_LATEST" });
      const confirm = { ...cancel, ...confirmation() };
      parseError(
        await call("POST", "/events/TS-000001/cancel/confirm", { ...confirm, company: "" }),
      );
    });
  });

  it("rejects an event already cancelled and one before the settings boundary", async () => {
    const call = await julyApi(true);
    await confirmVia(call, "/payments", payment(400));
    await confirmVia(call, "/events/TP-000001/cancel", cancel);
    const cancelled = await previewCancel(call, "TP-000001");
    expect(rejection(cancelled)).toEqual({ status: 409, reason: "TAX_POSITION_NOT_LATEST" });
    await confirmVia(call, "/payments", payment(400));
    await app().addOtherSettlementAccount();
    await call("POST", "/settings", { ...settings, settlementAccount: otherSettlementAccount });
    await withoutWrites(async () => {
      const boundary = await previewCancel(call, "TP-000002");
      expect(rejection(boundary)).toEqual({
        status: 409,
        reason: "TAX_POSITION_SETTINGS_BOUNDARY",
      });
    });
  });
});
