// TAX-03 acceptance 8: every tax settlement route over the real service and a SQLite ledger,
// including idempotent replays, 405 and 503. Entry-boundary rejections are in
// tax-settlement-boundary.test.ts.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  company,
  paymentAccount,
  settlementAccount,
  useTaxSettlementApp,
} from "../support/tax-settlement-app.ts";
import {
  confirmVia,
  rejection,
  startTaxApi,
  type TaxCall,
} from "../support/tax-settlement-http.ts";

const app = useTaxSettlementApp();
const settings = { company, settlementAccount, paymentAccount };
const july = { company, taxPeriod: "2026-07", accountingDate: "2026-07-31" };

/** Settings saved and July (output 1,200, input 800) posted, through the API where it can. */
async function julyApi(): Promise<TaxCall> {
  const call = await startTaxApi(app().tax);
  expect((await call("POST", "/settings", settings)).status).toBe(200);
  await app().sale("2026-07-10", 1200);
  await app().purchase("2026-07-20", 800);
  return call;
}

describe("TAX-03 settings routes", () => {
  it("reads no settings, saves them and reads them back", async () => {
    const call = await startTaxApi(app().tax);
    expect(await call("GET", `/settings?company=${company}`)).toEqual({
      status: 200,
      body: { settings: null },
    });
    const saved = await call("POST", "/settings", settings);
    expect(saved).toMatchObject({
      status: 200,
      body: { revision: 1, boundarySequence: 0, settlementAccount, paymentAccount },
    });
    const read = await call("GET", `/settings?company=${company}`);
    expect(read.body).toEqual({ settings: saved.body });
  });
});

describe("TAX-03 statement, payment and cancel routes", () => {
  it("settles July, pays part of it and cancels the payment", async () => {
    const call = await julyApi();
    const statement = await confirmVia(call, "", july);
    expect(statement.preview).toMatchObject({
      status: 200,
      body: { status: "ready", amountMinor: 400, creditOffsetMinor: 0, payableAfterMinor: 400 },
    });
    expect(statement.confirmed).toMatchObject({
      status: 201,
      body: { status: "recorded", event: { eventId: "TS-000001", amountMinor: 400 } },
    });
    const payment = await confirmVia(call, "/payments", {
      company,
      accountingDate: "2026-08-10",
      amountMinor: 150,
    });
    expect(payment.preview).toMatchObject({ status: 200, body: { payableMinor: 250 } });
    expect(payment.confirmed).toMatchObject({
      status: 201,
      body: { event: { eventId: "TP-000001" } },
    });
    const cancel = await confirmVia(call, "/events/TP-000001/cancel", {
      company,
      accountingDate: "2026-08-10",
    });
    expect(cancel.preview).toMatchObject({
      status: 200,
      body: { target: { eventId: "TP-000001" } },
    });
    expect(cancel.confirmed).toMatchObject({
      status: 201,
      body: { event: { eventId: "TC-000001", cancels: "TP-000001" } },
    });
    expect(await call("GET", `/position?company=${company}`)).toMatchObject({
      status: 200,
      body: { payableMinor: 400, lastEvent: { eventId: "TS-000001" } },
    });
  });

  it("lists events newest first from a cursor and reconciles", async () => {
    const call = await julyApi();
    await confirmVia(call, "", july);
    await confirmVia(call, "/payments", {
      company,
      accountingDate: "2026-08-10",
      amountMinor: 100,
    });
    const events = await call("GET", `/events?company=${company}`);
    expect(events.status).toBe(200);
    expect(events.body).toMatchObject({
      items: [{ eventId: "TP-000001" }, { eventId: "TS-000001" }],
      nextCursor: null,
    });
    const older = await call("GET", `/events?company=${company}&cursor=2`);
    expect(older.body).toMatchObject({ items: [{ eventId: "TS-000001" }], nextCursor: null });
    expect(await call("GET", `/reconciliation?company=${company}`)).toMatchObject({
      status: 200,
      body: { positionDifferenceMinor: 0, balanced: true },
    });
  });
});

describe("TAX-03 idempotent confirms", () => {
  it("replays the original event and rejects another request under the same key", async () => {
    const call = await julyApi();
    const { confirmed, confirmation } = await confirmVia(call, "", july);
    const replayed = await call("POST", "/confirm", { ...july, ...confirmation });
    expect(replayed).toEqual(confirmed);
    const payment = { company, accountingDate: "2026-08-10", amountMinor: 100 };
    const { body } = await call("POST", "/payments/preview", payment);
    const reused = {
      ...payment,
      fingerprint: body.fingerprint,
      idempotencyKey: confirmation.idempotencyKey,
    };
    expect((await call("POST", "/payments/confirm", reused)).status).toBe(409);
    expect((await call("GET", `/events?company=${company}`)).body.items).toHaveLength(1);
  });

  it("answers 200 when a confirm records nothing", async () => {
    const call = await julyApi();
    await confirmVia(call, "", july);
    const { confirmed } = await confirmVia(call, "", july);
    expect(confirmed).toEqual({ status: 200, body: { status: "unchanged", event: null } });
  });
});

describe("TAX-03 route boundary", () => {
  it("answers 405 for other methods and 503 without the service", async () => {
    const call = await startTaxApi(app().tax);
    expect((await call("POST", `/position?company=${company}`)).status).toBe(405);
    expect((await call("PUT", "/settings", settings)).status).toBe(405);
    expect((await call("GET", "/confirm")).status).toBe(405);
    const missing = await startTaxApi();
    const unavailable = await missing("GET", `/position?company=${company}`);
    expect(unavailable).toMatchObject({ status: 503, body: { retryable: true } });
    const key = { fingerprint: "a".repeat(64), idempotencyKey: randomUUID() };
    expect((await missing("POST", "/confirm", { ...july, ...key })).status).toBe(503);
  });

  it("returns a rejected rule as its reason with its parameters", async () => {
    const call = await julyApi();
    await confirmVia(call, "", july);
    const tooMuch = { company, accountingDate: "2026-08-10", amountMinor: 401 };
    const response = await call("POST", "/payments/preview", tooMuch);
    expect(rejection(response)).toEqual({ status: 409, reason: "TAX_PAYMENT_EXCEEDS" });
    expect(response.body.params).toEqual({ reason: "TAX_PAYMENT_EXCEEDS", payableMinor: "400" });
  });
});
