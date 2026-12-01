// TAX-03 acceptance 7–8: cancels, zero statements, settings changes, the position and the §6
// reconciliation on a real SQLite ledger (tax design §4 R5, R9, R13, §6).
import { describe, expect, it } from "vitest";
import {
  company,
  inputTax,
  otherSettlementAccount,
  outputTax,
  settlementAccount,
  useTaxSettlementApp,
} from "../../../infra/test/support/tax-settlement-app.ts";
import { invoice, line } from "../../../infra/test/support/trade-ledger.ts";

const app = useTaxSettlementApp();
const rejectedWith = (reason: string, params: Record<string, string> = {}) =>
  expect.objectContaining({ reason, params });

/** Settles 400 payable for July: output 1,200 and input 800. */
async function settleJuly() {
  await app().sale("2026-07-10", 1200);
  await app().purchase("2026-07-20", 800);
  return (await app().settle("2026-07", "2026-07-31")).result;
}

describe("cancel latest", () => {
  it("cancels only the latest event and lets its details be settled again", async () => {
    await app().configure();
    const statement = await settleJuly();
    await app().pay("2026-08-10", 100);
    const notLatest = { company, eventId: "TS-000001", accountingDate: "2026-08-10" };
    await expect(app().tax.previewCancel(notLatest)).rejects.toEqual(
      rejectedWith("TAX_POSITION_NOT_LATEST", { latestEventId: "TP-000001" }),
    );
    const paymentCancel = await app().cancel("TP-000001", "2026-08-10");
    expect(paymentCancel.event).toMatchObject({ eventId: "TC-000001", cancels: "TP-000001" });
    const again = { ...notLatest, eventId: "TP-000001" };
    await expect(app().tax.previewCancel(again)).rejects.toEqual(
      rejectedWith("TAX_POSITION_NOT_LATEST", { latestEventId: "TS-000001" }),
    );
    const { event } = await app().cancel("TS-000001", "2026-08-10");
    expect(event).toMatchObject({ eventId: "TC-000002", amountMinor: 400 });
    expect(app().journalLines(event?.journalId ?? "")).toEqual(
      app()
        .journalLines(statement.event?.journalId ?? "")
        .map(({ account, debit, credit }) => ({ account, debit: credit, credit: debit })),
    );
    expect(app().journalDates(event?.journalId ?? "")).toEqual({
      date: "2026-08-10",
      taxDate: "2026-07-31",
    });
    expect(await app().tax.position(company)).toEqual({
      payableMinor: 0,
      credits: [],
      lastEvent: null,
    });
    const resettled = await app().tax.previewStatement({ ...notLatest, taxPeriod: "2026-07" });
    expect(resettled).toMatchObject({ status: "ready", amountMinor: 400 });
    await app().expectBalanced();
  });
});

describe("earlier periods", () => {
  it("names the earlier tax periods that still hold unsettled details", async () => {
    await app().configure();
    await app().sale("2026-05-10", 100);
    await app().purchase("2026-06-10", 40);
    await app().sale("2026-07-10", 100);
    const preview = await app().tax.previewStatement({
      company,
      taxPeriod: "2026-07",
      accountingDate: "2026-07-31",
    });
    expect(preview.earlierPeriods).toEqual(["2026-05", "2026-06"]);
  });
});

describe("zero settlement", () => {
  it("records an offsetting group without a journal and cancels it without one", async () => {
    await app().configure();
    await app().sale("2026-07-10", 300);
    await app().sale("2026-07-12", -300);
    const entries = app().rowCounts()[5];
    const { preview, result } = await app().settle("2026-07", "2026-07-31");
    expect(preview).toMatchObject({
      status: "ready",
      amountMinor: 0,
      lines: [],
      groups: [{ account: outputTax, netMinor: 0, journalLineNo: null, detailCount: 2 }],
    });
    expect(result.event).toMatchObject({ eventId: "TS-000001", amountMinor: 0, journalId: null });
    expect((await app().settle("2026-07", "2026-07-31")).result.status).toBe("unchanged");
    const { event } = await app().cancel("TS-000001", "2026-07-31");
    expect(event).toMatchObject({ kind: "cancel", journalId: null });
    expect(app().rowCounts()[5]).toBe(entries);
    const released = await app().tax.previewStatement({
      company,
      taxPeriod: "2026-07",
      accountingDate: "2026-07-31",
    });
    expect(released.groups).toMatchObject([{ detailCount: 2 }]);
    await app().expectBalanced();
  });

  it("posts offsetting input and output without a settlement line", async () => {
    await app().configure();
    await app().purchase("2026-08-10", 500);
    await app().sale("2026-08-11", 500);
    const { result } = await app().settle("2026-08", "2026-08-31");
    expect(result.event).toMatchObject({ amountMinor: 0 });
    expect(app().journalLines(result.event?.journalId ?? "")).toEqual([
      { account: inputTax, debit: 0, credit: 500 },
      { account: outputTax, debit: 500, credit: 0 },
    ]);
    await app().expectBalanced();
  });
});

describe("settings boundary", () => {
  it("keeps events before a settings change out of reach and settles on the new account", async () => {
    await app().configure();
    await settleJuly();
    await app().pay("2026-08-10", 400);
    await app().addOtherSettlementAccount();
    expect(await app().configure(otherSettlementAccount)).toMatchObject({
      revision: 2,
      boundarySequence: 2,
    });
    const before = app().rowCounts();
    const boundary = { company, eventId: "TP-000001", accountingDate: "2026-08-10" };
    await expect(app().tax.previewCancel(boundary)).rejects.toEqual(
      rejectedWith("TAX_POSITION_SETTINGS_BOUNDARY"),
    );
    expect(app().rowCounts()).toEqual(before);
    await app().sale("2026-08-12", 500);
    const { result } = await app().settle("2026-08", "2026-08-31");
    expect(result.event).toMatchObject({
      settlementAccount: otherSettlementAccount,
      amountMinor: 500,
    });
    await app().pay("2026-09-10", 500);
    const reconciliation = await app().expectBalanced();
    expect(reconciliation.settlementAccounts.map((line) => line.account)).toEqual([
      settlementAccount,
      otherSettlementAccount,
    ]);
  });
});

describe("negative against payable", () => {
  it("first clears the payable and keeps only the excess as a credit", async () => {
    await app().configure();
    await settleJuly();
    await app().purchase("2026-08-10", 600);
    const { result } = await app().settle("2026-08", "2026-08-31");
    expect(result.event).toMatchObject({ amountMinor: -600 });
    expect(app().journalLines(result.event?.journalId ?? "")).toEqual([
      { account: inputTax, debit: 0, credit: 600 },
      { account: settlementAccount, debit: 600, credit: 0 },
    ]);
    expect(await app().tax.position(company)).toMatchObject({
      payableMinor: 0,
      credits: [{ taxPeriod: "2026-08", remainingMinor: 200 }],
    });
    await app().expectBalanced();
  });
});

describe("reconciliation", () => {
  const sale = invoice({ side: "AR", party: "C1", lines: [line({ product: "CONSULT" })] });

  it("lists the difference once a tax code posts to the settlement account", async () => {
    await app().configure();
    await app().expectBalanced();
    await settleJuly();
    await app().expectBalanced();
    await app().retargetVatOutput(settlementAccount);
    await app().steps.post(sale);
    const reconciliation = await app().tax.reconciliation(company);
    expect(reconciliation.balanced).toBe(false);
    expect(reconciliation.accounts).toContainEqual({
      account: settlementAccount,
      differenceMinor: expect.any(Number),
    });
    const difference = reconciliation.accounts.find((line) => line.account === settlementAccount);
    expect(difference?.differenceMinor).not.toBe(0);
  });
});

describe("close independent", () => {
  it("closes months that still hold unsettled tax details", async () => {
    await app().configure();
    await app().sale("2026-02-10", 100);
    await app().closeThrough("2026-02");
    const periods = await app().master.periods(company, { limit: 2 });
    expect(periods.items.map((period) => period.status)).not.toContain("open");
    expect(
      await app().tax.previewStatement({
        company,
        taxPeriod: "2026-02",
        accountingDate: "2026-03-01",
      }),
    ).toMatchObject({ status: "ready", taxDate: "2026-02-28" });
  });
});
