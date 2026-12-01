// TAX-03 acceptance 1–6: statements and payments on a real SQLite ledger (tax design §4–§6).
// Cancels, settings changes and reconciliation are in tax-settlement-position.test.ts.
import { describe, expect, it } from "vitest";
import {
  addManyTaxAccounts,
  company,
  inputTax,
  otherSettlementAccount,
  outputTax,
  paymentAccount,
  receivables,
  settlementAccount,
  useTaxSettlementApp,
} from "../../../infra/test/support/tax-settlement-app.ts";

const app = useTaxSettlementApp();
const rejectedWith = (reason: string, params: Record<string, string> = {}) =>
  expect.objectContaining({ reason, params });
const periodRejection = { issue: expect.objectContaining({ rule: "period" }) };

/** July of TAX-AC-3: output 1,200 and input 800. */
async function postJuly() {
  await app().sale("2026-07-10", 1200);
  await app().purchase("2026-07-20", 800);
}

describe("settle payable", () => {
  it("posts the July statement by §5 and leaves 400 payable", async () => {
    await app().configure();
    await postJuly();
    const { preview, result } = await app().settle("2026-07", "2026-07-31");
    expect(preview).toMatchObject({
      status: "ready",
      taxDate: "2026-07-31",
      groups: [
        { account: inputTax, netMinor: 800, detailCount: 1 },
        { account: outputTax, netMinor: -1200, detailCount: 1 },
      ],
      inputMinor: 800,
      outputMinor: 1200,
      amountMinor: 400,
      earlierPeriods: [],
    });
    expect(result).toMatchObject({
      status: "recorded",
      event: { eventId: "TS-000001", kind: "statement", taxPeriod: "2026-07", amountMinor: 400 },
    });
    const journalId = result.event?.journalId ?? "";
    expect(app().journalLines(journalId)).toEqual([
      { account: inputTax, debit: 0, credit: 800 },
      { account: outputTax, debit: 1200, credit: 0 },
      { account: settlementAccount, debit: 0, credit: 400 },
    ]);
    expect(app().journalDates(journalId)).toEqual({ date: "2026-07-31", taxDate: "2026-07-31" });
    expect(await app().tax.position(company)).toMatchObject({ payableMinor: 400, credits: [] });
    await app().expectBalanced();
  });
});

describe("carry forward", () => {
  it("keeps August's 600 as a credit and owes 300 after September (§4 example)", async () => {
    await app().configure();
    await app().sale("2026-08-05", 200);
    await app().purchase("2026-08-06", 800);
    const august = await app().settle("2026-08", "2026-08-31");
    expect(august.preview.amountMinor).toBe(-600);
    expect(await app().tax.position(company)).toMatchObject({
      payableMinor: 0,
      credits: [{ taxPeriod: "2026-08", remainingMinor: 600 }],
    });
    await app().sale("2026-09-05", 1000);
    await app().purchase("2026-09-06", 100);
    await app().settle("2026-09", "2026-09-30");
    expect(await app().tax.position(company)).toMatchObject({ payableMinor: 300, credits: [] });
    await app().expectBalanced();
  });
});

describe("late correction", () => {
  it("settles in August while open, then only on a later open date with tax date 08-31", async () => {
    await app().configure();
    await app().sale("2026-08-10", 500);
    await app().settle("2026-08", "2026-08-31");
    await app().sale("2026-08-20", 100);
    await app().closeThrough("2026-08");
    await expect(app().settle("2026-08", "2026-08-31")).rejects.toMatchObject(periodRejection);
    const { result } = await app().settle("2026-08", "2026-09-05");
    expect(result.event).toMatchObject({ taxPeriod: "2026-08", accountingDate: "2026-09-05" });
    const dates = app().journalDates(result.event?.journalId ?? "");
    expect(dates).toEqual({ date: "2026-09-05", taxDate: "2026-08-31" });
  });
});

describe("unchanged", () => {
  it("previews and confirms nothing when every detail is claimed", async () => {
    await app().configure();
    await postJuly();
    await app().settle("2026-07", "2026-07-31");
    const before = app().rowCounts();
    const { preview, result } = await app().settle("2026-07", "2026-07-31");
    expect(preview).toMatchObject({ status: "unchanged", groups: [], lines: [], amountMinor: 0 });
    expect(result).toEqual({ status: "unchanged", event: null });
    expect(app().rowCounts()).toEqual(before);
  });
});

describe("rejections", () => {
  const july = { company, taxPeriod: "2026-07", accountingDate: "2026-07-31" };

  it("reports missing, invalid and locked settings without writing", async () => {
    await postJuly();
    const before = app().rowCounts();
    await expect(app().tax.previewStatement(july)).rejects.toEqual(
      rejectedWith("TAX_SETTLEMENT_ACCOUNT_MISSING"),
    );
    await expect(app().configure(outputTax)).rejects.toMatchObject({
      reason: "TAX_SETTLEMENT_ACCOUNT_INVALID",
      issue: { path: "settlementAccount" },
    });
    const payment = { company, settlementAccount, paymentAccount: receivables };
    await expect(app().tax.saveSettings(payment)).rejects.toMatchObject({
      reason: "TAX_SETTLEMENT_ACCOUNT_INVALID",
      issue: { path: "paymentAccount" },
    });
    expect(app().rowCounts()).toEqual(before);
    await app().configure();
    await app().settle("2026-07", "2026-07-31");
    await app().addOtherSettlementAccount();
    const locked = app().rowCounts();
    await expect(app().configure(otherSettlementAccount)).rejects.toEqual(
      rejectedWith("TAX_SETTLEMENT_SETTINGS_LOCKED"),
    );
    expect(app().rowCounts()).toEqual(locked);
  });

  it("rejects a settlement account an earlier tax code version used", async () => {
    await app().addOtherSettlementAccount();
    await app().retargetVatOutput(otherSettlementAccount);
    await expect(app().configure(outputTax)).rejects.toMatchObject({
      reason: "TAX_SETTLEMENT_ACCOUNT_INVALID",
      issue: { path: "settlementAccount" },
    });
  });

  it("reports early dates, periods without tax and stale fingerprints without writing", async () => {
    await app().configure();
    await postJuly();
    const before = app().rowCounts();
    const early = { ...july, accountingDate: "2026-07-30" };
    await expect(app().tax.previewStatement(early)).rejects.toEqual(
      rejectedWith("TAX_SETTLEMENT_DATE", { earliestDate: "2026-07-31" }),
    );
    const preview = await app().tax.previewStatement(july);
    await app().master.setPeriod(company, "2026-07", 2, "open", "Trade only", true, ["trade"]);
    await expect(app().tax.previewStatement(july)).rejects.toMatchObject(periodRejection);
    await app().master.setPeriod(company, "2026-07", 3, "open", "Tax again", true, [
      "trade",
      "tax",
    ]);
    await app().sale("2026-07-25", 50);
    const changed = app().rowCounts();
    const stale = { ...july, fingerprint: preview.fingerprint, idempotencyKey: app().tools.id() };
    await expect(app().tax.confirmStatement(stale)).rejects.toEqual(
      rejectedWith("TAX_SETTLEMENT_STALE"),
    );
    expect(app().rowCounts()).toEqual(changed);
    expect(changed).not.toEqual(before);
  });

  it("reports a statement above 500 journal lines with its line count", async () => {
    await app().configure();
    const accounts = addManyTaxAccounts(app().filename);
    for (const half of [accounts.slice(0, 250), accounts.slice(250)])
      await app().postJournal("TRADE", "2026-07-10", [
        [receivables, half.length],
        ...half.map((account) => [account, -1] as const),
      ]);
    const before = app().rowCounts();
    await expect(app().tax.previewStatement(july)).rejects.toEqual(
      rejectedWith("TAX_SETTLEMENT_TOO_LARGE", { lineCount: "501" }),
    );
    expect(app().rowCounts()).toEqual(before);
  });
});

describe("payment", () => {
  it("pays part of the payable and rejects paying more than is owed", async () => {
    await app().configure();
    await postJuly();
    await app().settle("2026-07", "2026-07-31");
    const tooMuch = { company, accountingDate: "2026-08-10", amountMinor: 401 };
    await expect(app().tax.previewPayment(tooMuch)).rejects.toEqual(
      rejectedWith("TAX_PAYMENT_EXCEEDS", { payableMinor: "400" }),
    );
    const result = await app().pay("2026-08-10", 150);
    expect(result.event).toMatchObject({ eventId: "TP-000001", kind: "payment", amountMinor: 150 });
    expect(app().journalLines(result.event?.journalId ?? "")).toEqual([
      { account: settlementAccount, debit: 150, credit: 0 },
      { account: paymentAccount, debit: 0, credit: 150 },
    ]);
    expect(await app().tax.position(company)).toMatchObject({ payableMinor: 250 });
    await app().expectBalanced();
  });
});
