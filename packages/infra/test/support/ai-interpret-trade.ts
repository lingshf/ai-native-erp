// AI-06 (D864) test support: the hand fixture of the task book over aiHttpFixture's company AI
// (CNY, scale 2). AR invoice X 1,130.00 dated 2026-01-05 due 2026-01-10 (party C5, 5-day terms);
// AR invoice Y 2,260.00 dated 2026-02-13 due 2026-03-15 (party C1, 30-day terms). Both posted.
import { randomUUID } from "node:crypto";
import {
  FxService,
  JournalService,
  TradeDocumentService,
  TradeMasterService,
} from "@erp/core/application";
import { formatMinor, type TradeInvoiceCommand, type TradeWrite } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import type { aiHttpFixture } from "./ai-http.ts";
import { configWindow, invoice, line, seedTradeMasters } from "./trade-ledger.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
export const tradeCompany = "AI";

const shortTerms: TradeWrite[] = [
  {
    company: tradeCompany,
    active: true,
    expectedRevision: 0,
    kind: "tradeTerms",
    code: "N5",
    data: {
      ...configWindow,
      dueDays: 5,
      discountDays: 2,
      discountPercent: "1",
      allowPartialDiscount: true,
    },
  },
  {
    company: tradeCompany,
    active: true,
    expectedRevision: 0,
    kind: "tradeParty",
    code: "C5",
    data: {
      ...configWindow,
      role: "customer",
      apProfile: null,
      arProfile: "REC",
      terms: "N5",
      allowedTaxCodes: ["VAT"],
      defaultDimensions: {},
    },
  },
];

/** An AR CONSULT invoice of `net` at 13% VAT (dates before 2026-03-15), dated `date`. */
export const arInvoice = (party: string, date: string, quantity: string, currency = "CNY") =>
  invoice({
    company: tradeCompany,
    side: "AR",
    party,
    currency,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    lines: [line({ product: "CONSULT", quantity, unitPrice: "100.00" })],
  });

const documents = (fixture: Fixture) =>
  new TradeDocumentService(
    fixture.store,
    new JournalService(fixture.store, journalTools),
    journalTools,
  );

/** Opens 2026-01..03 for trade, saves the trade masters and returns a poster for invoices. */
export async function seedTrade(fixture: Fixture) {
  const trade = new TradeMasterService(fixture.store);
  await seedTradeMasters(fixture.master, trade, tradeCompany, 3);
  for (const command of shortTerms) await trade.save(command);
  const service = documents(fixture);
  return async function post(command: TradeInvoiceCommand) {
    const preview = await service.preview(command);
    const rate = preview.fx && "rate" in preview.fx ? preview.fx.rate : undefined;
    await service.confirm({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
      ...(rate ? { rate: { validFrom: rate.validFrom, version: rate.version } } : {}),
    });
    return command.documentId;
  };
}

/** The task book's hand fixture: X (overdue 49 days at 2026-02-28) and Y (not due). */
export async function seedHandFixture(fixture: Fixture) {
  const post = await seedTrade(fixture);
  const x = await post(arInvoice("C5", "2026-01-05", "10"));
  const y = await post(arInvoice("C1", "2026-02-13", "20"));
  return { post, x, y };
}

const febHeader = (date: string) => ({
  company: tradeCompany,
  accountingDate: date,
  documentDate: date,
  taxDate: date,
});

/**
 * Posts a journal crediting AR control 1300 by `minor` against cash 1000 through `module`'s
 * adapter: TRADE counts in trade GL without an open item (trade difference); IMPORT is other source.
 */
async function creditControl(fixture: Fixture, module: "TRADE" | "IMPORT", minor: number) {
  const journals = new JournalService(fixture.store, journalTools, { [module]: ["AR"] });
  const amount = formatMinor(minor, 2);
  const leg = (account: string, debit: string, credit: string) => ({
    account,
    debit,
    credit,
    dimensions: {},
    suspense: null,
  });
  const saved = await journals.save(tradeCompany, {
    id: randomUUID(),
    revision: 0,
    sourceRef: `FICTIONAL-AI06-${randomUUID()}`,
    date: "2026-02-20",
    memo: `AI-06 ${module} fixture`,
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [leg("1000", amount, ""), leg("1300", "", amount)],
  } as never);
  const adapter = journals.adapter(module);
  const preview = await adapter.preview(tradeCompany, saved);
  await adapter.confirm({
    company: tradeCompany,
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/**
 * On top of the hand fixture: X part-settled by 500.00, a 1–30-day invoice, an AR advance of
 * 300.00, and control-account journals so the 1300 reconciliation row has seven distinct amounts
 * (trade difference −15.00, other source −7.00, difference −22.00).
 */
export async function seedSettledSignedLedger(
  fixture: Fixture,
  post: (command: TradeInvoiceCommand) => Promise<string>,
  x: string,
) {
  const service = documents(fixture);
  await post(arInvoice("C5", "2026-02-01", "3"));
  const settlement = {
    ...febHeader("2026-02-10"),
    paymentId: randomUUID(),
    side: "AR" as const,
    party: "C5",
    currency: "CNY",
    items: [{ itemId: x, revision: 1, gross: 50_000, takeDiscount: false }],
  };
  const paid = await service.previewSettlement(settlement);
  await service.confirmSettlement({
    command: settlement,
    fingerprint: paid.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  const advance = {
    ...febHeader("2026-02-12"),
    actionId: randomUUID(),
    kind: "advance" as const,
    side: "AR" as const,
    party: "C1",
    currency: "CNY",
    gross: 30_000,
    dimensions: {},
  };
  const advanced = await service.previewAction(advance);
  await service.confirmAction({
    command: advance,
    fingerprint: advanced.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  await creditControl(fixture, "TRADE", 1_500);
  await creditControl(fixture, "IMPORT", 700);
}

/** Enables USD (scale 2) at 7.1 from 2026-01-01 for the separate-currency-group check. */
export async function enableUsd(fixture: Fixture) {
  const fx = new FxService(fixture.store);
  await fx.registerCurrency(tradeCompany, { code: "USD", scale: 2 });
  await fx.addRate(tradeCompany, {
    type: "spot",
    currency: "USD",
    validFrom: "2026-01-01",
    rate: "7.1",
    factor: 1,
  });
}

export const tradeBody = (scope: object, overrides: object = {}) => ({
  company: tradeCompany,
  month: "2026-02",
  scope,
  teaching: false,
  language: "zh",
  ...overrides,
});
