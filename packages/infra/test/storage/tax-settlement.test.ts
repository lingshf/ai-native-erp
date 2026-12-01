// TAX-02 acceptance 2–6: tax settlement storage on a real SQLite ledger (tax design §4, §9).
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type Database from "better-sqlite3";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { TaxSettlementRepository } from "@erp/core/application";
import { settlementPlan, type TaxSettlementGroup, type TaxSettlementPlan } from "@erp/core/domain";
import {
  company,
  entryModule,
  expectRawTaxEditsRejected,
  type NetLine,
  paymentAccount,
  seedTaxTemplate,
  settlementAccount,
  taxDateIndexStep,
  taxLedger,
  unsettledDetailsPlan,
  withRawDatabase,
} from "../support/tax-ledger.ts";
import { invoice } from "../support/trade-ledger.ts";

const recordedAt = "2026-01-01T00:00:00.000Z";
const statementId = "TS-000001";
const zeroStatementId = "TS-000002";
const paymentId = "TP-000001";
const cancelId = (eventId: string) => `${eventId}-CANCEL`;
const january = "2026-01";
const monthEnd = "2026-01-31";
const event = { company, accountingDate: monthEnd, settingsRevision: 1, recordedAt };
const outputToSettlement: NetLine[] = [
  ["2200", 300],
  [settlementAccount, -300],
];

let templateDirectory: string, template: string, directory: string, filename: string;
let ledger: ReturnType<typeof taxLedger>;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-tax02-template-"));
  template = join(templateDirectory, "template.sqlite");
  await seedTaxTemplate(template);
});
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-tax02-"));
  filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  ledger = taxLedger(filename);
});
afterEach(async () => {
  await ledger?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

type RepositoryUse<T> = (repository: TaxSettlementRepository) => Promise<T>;
const stored = <T>(use: RepositoryUse<T>) => ledger.withRepository(use);
const rejected = (reason: RegExp, use: RepositoryUse<unknown>) =>
  expect(stored(use)).rejects.toThrow(reason);
const [checkFailed, likeForLike] = [/CHECK constraint failed/, /like for like/];
const unsettled = (taxPeriod = january) =>
  stored((repository) => repository.taxUnsettledDetails(company, taxPeriod));
const netLines = (plan: TaxSettlementPlan): NetLine[] =>
  plan.lines.map((line) => [line.account, line.debitMinor - line.creditMinor]);
const cancel = (cancels: string, journalId: string | null) => ({
  ...event,
  eventId: cancelId(cancels),
  cancels,
  journalId,
});
const statement = (
  eventId: string,
  taxPeriod: string,
  journalId: string | null,
  groups: readonly TaxSettlementGroup[] = [],
  amountMinor = 0,
) => ({ ...event, eventId, taxPeriod, amountMinor, settlementAccount, journalId, groups });
const settings = { company, settlementAccount, paymentAccount, recordedAt };

/** Posts and stores January's statement with its journal, after the first settings revision. */
async function settleJanuary() {
  const plan = settlementPlan(await unsettled(), settlementAccount);
  if (!plan.ok) throw new Error("Unexpected settlement failure");
  const journalId = await ledger.postJournal("TAX", monthEnd, netLines(plan));
  await stored(async (repository) => {
    await repository.insertTaxSettings(settings);
    await repository.insertTaxStatement(
      statement(statementId, january, journalId, plan.groups, plan.amountMinor),
    );
  });
  return { plan, journalId };
}

const raw = <T>(use: (db: Database.Database) => T) => withRawDatabase(filename, use);

/** An invoice, a credit of two units and the credit's cancel: three January TRADE tax details. */
async function postCreditedInvoice() {
  const command = invoice();
  await ledger.steps.post(command);
  const credit = await ledger.steps.act({
    ...ledger.steps.actionHeader(),
    kind: "credit",
    invoiceId: command.documentId,
    revision: 1,
    lines: [{ sourceLineId: "L1", quantity: "2" }],
  });
  await ledger.steps.cancel(credit.receipt.actionId, command.documentId);
}

describe("immutability", () => {
  it("rejects edits of the evidence and every event shape tax design §9 forbids", async () => {
    await ledger.steps.post(invoice());
    const { journalId } = await settleJanuary();
    const payment = { ...event, eventId: paymentId, amountMinor: 1, settlementAccount, journalId };
    await stored(async (repository) => {
      await repository.insertTaxPayment(payment);
      await repository.insertTaxStatement(statement(zeroStatementId, "2026-02", null));
    });
    expectRawTaxEditsRejected(filename);

    const unjournaled = { ...payment, eventId: "TP-NOJOURNAL", journalId: null };
    await rejected(checkFailed, (repository) =>
      repository.insertTaxPayment(unjournaled as typeof payment),
    );
    await rejected(likeForLike, (repository) =>
      repository.insertTaxCancel(cancel(statementId, null)),
    );
    await rejected(likeForLike, (repository) =>
      repository.insertTaxCancel(cancel(zeroStatementId, journalId)),
    );

    await stored((repository) => repository.insertTaxCancel(cancel(statementId, journalId)));
    const again = { ...cancel(statementId, journalId), eventId: "TS-AGAIN" };
    await rejected(/UNIQUE constraint failed/, (repository) => repository.insertTaxCancel(again));
    await rejected(likeForLike, (repository) =>
      repository.insertTaxCancel(cancel(cancelId(statementId), journalId)),
    );
    const claims = raw((db) => db.prepare("SELECT count(*) FROM tax_detail_claims").pluck().get());
    expect(claims).toBe(0);
  });
});

describe("detail scope", () => {
  it("keeps the month's TRADE tax lines of invoices, credits and cancels on non-settlement accounts", async () => {
    await postCreditedInvoice();
    await ledger.steps.post(
      invoice({ accountingDate: "2026-02-20", documentDate: "2026-02-18", taxDate: "2026-02-19" }),
    );
    await ledger.postJournal("LEGACY", "2026-01-10", [
      ["1400", 500],
      ["5000", -500],
    ]);
    await ledger.postJournal("TAX", "2026-01-12", outputToSettlement);

    const details = await unsettled();
    expect(details.map((detail) => detail.account)).toEqual(["1400", "1400", "1400"]);
    expect(new Set(details.map((detail) => detail.entryId)).size).toBe(3);
    const [invoiced, reversed, credited] = details.map((d) => d.netMinor).sort((a, b) => b - a);
    expect(credited).toBe(-reversed);
    expect(invoiced).toBeGreaterThan(reversed);
    expect(reversed).toBeGreaterThan(0);
    expect(await unsettled("2026-02")).toHaveLength(1);
    const legacy = await stored((repository) => repository.taxLegacyDetails(company, january));
    expect(legacy).toEqual({ count: 1, netMinor: 500 });
    const earlier = await stored((repository) =>
      repository.taxEarlierUnsettledPeriods(company, "2026-03"),
    );
    expect(earlier).toEqual(["2026-01", "2026-02"]);

    const input = { company, settlementAccount: "1400", paymentAccount, recordedAt };
    await stored((repository) => repository.insertTaxSettings(input));
    expect(await unsettled()).toEqual([]);
  });
});

describe("zero groups", () => {
  it("stores and claims an offsetting group only without a journal line number", async () => {
    await postCreditedInvoice();
    const all = await unsettled();
    const credited = all.find((detail) => detail.netMinor < 0);
    const details = all.filter((d) => d === credited || d.netMinor === -(credited?.netMinor ?? 0));
    expect(details).toHaveLength(2);
    const plan = settlementPlan(details, settlementAccount);
    if (!plan.ok) throw new Error("Unexpected settlement failure");
    const [group] = plan.groups;
    expect(group).toMatchObject({ netMinor: 0, journalLineNo: null });
    expect(group.details).toHaveLength(2);
    await stored((repository) => repository.insertTaxSettings(settings));

    const zeroLine = /CHECK constraint failed: \(net_minor=0\)=\(journal_line_no IS NULL\)/;
    const withLine = [{ ...group, journalLineNo: 1 }];
    await rejected(zeroLine, (repository) =>
      repository.insertTaxStatement(statement(zeroStatementId, january, null, withLine)),
    );
    await stored((repository) =>
      repository.insertTaxStatement(statement(zeroStatementId, january, null, [group])),
    );
    const [lines, claimed] = raw((db) => [
      db.prepare("SELECT net_minor, journal_line_no, detail_count FROM tax_statement_lines").all(),
      db.prepare("SELECT entry_id FROM tax_detail_claims ORDER BY entry_id").pluck().all(),
    ]);
    expect(lines).toEqual([{ net_minor: 0, journal_line_no: null, detail_count: 2 }]);
    expect(claimed).toEqual(details.map((detail) => detail.entryId).sort());
    expect(await unsettled()).toHaveLength(1);
  });
});

describe("tax date index", () => {
  it("plans the unsettled details through journal_entries_tax_date", () => {
    expect(unsettledDetailsPlan(filename)).toContainEqual(expect.stringMatching(taxDateIndexStep));
  });
});

describe("claims", () => {
  it("hides the details of a statement and shows them again after its cancel", async () => {
    await ledger.steps.post(invoice());
    const before = await unsettled();
    const { plan, journalId } = await settleJanuary();
    expect(await unsettled()).toEqual([]);
    const reversing = netLines(plan).map(([account, net]): NetLine => [account, -net]);
    const reversal = await ledger.postJournal("TAX", monthEnd, reversing);
    await stored((repository) => repository.insertTaxCancel(cancel(statementId, reversal)));
    expect(await unsettled()).toEqual(before);
    const events = await stored((repository) => repository.taxPositionEvents(company));
    expect(events).toMatchObject([
      { sequence: 1, eventId: statementId, kind: "statement", journalId },
      { sequence: 2, kind: "cancel", cancels: statementId, amountMinor: plan.amountMinor },
    ]);
  });
});

describe("tax adapter", () => {
  it("posts only to TAX control accounts in periods admitted for tax", async () => {
    const toPayables: NetLine[] = [
      ["2100", 300],
      [settlementAccount, -300],
    ];
    await expect(ledger.postJournal("TAX", "2026-01-12", toPayables)).rejects.toMatchObject({
      issue: { rule: "manual" },
    });
    await ledger.master.setPeriod(company, "2026-02", 2, "open", "Trade only", true, ["trade"]);
    await expect(ledger.postJournal("TAX", "2026-02-12", outputToSettlement)).rejects.toMatchObject(
      { issue: { rule: "period" } },
    );
    const entryId = await ledger.postJournal("TAX", "2026-01-12", outputToSettlement);
    expect(entryModule(filename, entryId)).toBe("TAX");
  });
});
