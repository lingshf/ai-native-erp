// AI-12 (D893, D894) test support: the task book's hand fixtures over aiHttpFixture's company AI
// (CNY, scale 2, VAT 13 %). Tax: 2025-12 input tax 650.00 (5,000.00 net; a TRADE journal, as the trade
// configuration starts 2026-01) settled into a 650.00 credit, then 2026-01
// AR 10,000.00 (output 1,300.00) and AP 4,000.00 (input 520.00). Revaluation: USD AR 1,000.00 and
// AP 400.00 booked at 7.10, revalued on 2026-01-31 at 7.20 (scope items), then optionally reversed.
import { randomUUID } from "node:crypto";
import {
  FxRevaluationService,
  FxService,
  JournalService,
  TaxSettlementService,
} from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import type { aiHttpFixture } from "./ai-http.ts";
import { seedTrade, tradeCompany } from "./ai-interpret-trade.ts";
import { invoice, line } from "./trade-ledger.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
type Poster = Awaited<ReturnType<typeof seedTrade>>;
const company = tradeCompany;
export const parties = ["C1", "C5", "V1", "V2"] as const;

const journals = (fixture: Fixture) => new JournalService(fixture.store, journalTools);
const taxService = (fixture: Fixture) =>
  new TaxSettlementService(fixture.store, journals(fixture), journalTools);
const revaluations = (fixture: Fixture) =>
  new FxRevaluationService(fixture.store, journals(fixture), journalTools);

const taxLiability = (code: string, name: string): AccountInput => ({
  code,
  name,
  category: "LIABILITY",
  reportGroup: "taxLiabilities",
  controlModule: "TAX",
  purpose: "control",
  normalSide: "CREDIT",
  contraOf: null,
  active: true,
  manualAllowed: false,
});

/** Trade masters (2026-01..03), settlement account 2170 and the tax settings; returns the poster. */
export async function seedTaxSettings(fixture: Fixture) {
  const post = await seedTrade(fixture);
  await fixture.master.saveAccount(company, taxLiability("2170", "Tax settlement"), 0);
  await taxService(fixture).saveSettings({
    company,
    settlementAccount: "2170",
    paymentAccount: "1000",
  });
  return post;
}

const amount = (minor: number) => (minor / 100).toFixed(2);
/** [account, debit − credit in minor units]. */
type NetLine = readonly [account: string, netMinor: number];

/**
 * A TRADE journal booked on `date` with tax date `taxDate`: the way a tax detail lands in a month
 * the trade configuration does not cover (the 2025-12 purchase of the hand fixture).
 */
export async function postTaxJournal(
  fixture: Fixture,
  date: string,
  taxDate: string,
  lines: readonly NetLine[],
) {
  const service = journals(fixture);
  const draft = await service.save(company, {
    id: randomUUID(),
    revision: 0,
    sourceRef: `FICTIONAL-AI12-${randomUUID()}`,
    date,
    taxDate,
    memo: "AI-12 tax fixture",
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: lines.map(([account, net]) => ({
      account,
      debit: net > 0 ? amount(net) : "",
      credit: net < 0 ? amount(-net) : "",
      dimensions: {},
      suspense: null,
    })),
  });
  const adapter = service.adapter("TRADE");
  const { fingerprint } = await adapter.preview(company, draft);
  await adapter.confirm({
    company,
    draftId: draft.id,
    revision: draft.revision,
    fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** Previews then confirms the statement of `taxPeriod` on `accountingDate`. */
export async function settleTax(fixture: Fixture, taxPeriod: string, accountingDate: string) {
  const service = taxService(fixture);
  const request = { company, taxPeriod, accountingDate };
  const { fingerprint } = await service.previewStatement(request);
  return service.confirmStatement({ ...request, fingerprint, idempotencyKey: randomUUID() });
}

/** The tax hand fixture; 2026-01 is left unsettled. Returns the invoice poster. */
export async function seedTaxHandFixture(fixture: Fixture) {
  const post = await seedTaxSettings(fixture);
  await postTaxJournal(fixture, "2026-01-05", "2025-12-15", [
    ["1400", 65_000],
    ["2100", -65_000],
  ]);
  await settleTax(fixture, "2025-12", "2026-01-10");
  const dated = (date: string) => ({ accountingDate: date, documentDate: date, taxDate: date });
  await post(
    invoice({
      company,
      side: "AR",
      party: "C1",
      ...dated("2026-01-15"),
      lines: [line({ product: "CONSULT", quantity: "100", unitPrice: "100.00" })],
    }),
  );
  await post(
    invoice({
      company,
      party: "V1",
      ...dated("2026-01-20"),
      lines: [line({ product: "RENT", quantity: "40", unitPrice: "100.00" })],
    }),
  );
  return post;
}

const fxPolicy = {
  realizedGain: "6511",
  realizedLoss: "6521",
  unrealizedGain: "6611",
  unrealizedLoss: "6621",
};

/**
 * Trade masters (unless `seeded` already posted them), the FX gain and loss accounts and settings,
 * and `currencies` at spot 7.10 and closing 7.20 on 2026-01-31.
 */
export async function seedFxSettings(
  fixture: Fixture,
  currencies: readonly string[] = ["USD"],
  seeded?: Poster,
) {
  const post = seeded ?? (await seedTrade(fixture));
  const revenue = await fixture.master.account(company, "4000");
  const expense = await fixture.master.account(company, "5000");
  for (const [key, code] of Object.entries(fxPolicy)) {
    const template = key.endsWith("Gain") ? revenue : expense;
    await fixture.master.saveAccount(company, { ...template, code, name: `FX ${key}` }, 0);
  }
  const fx = new FxService(fixture.store);
  await fx.saveSettings(company, { ...fxPolicy, effectiveFrom: "2026-01-01" });
  for (const currency of currencies) {
    await fx.registerCurrency(company, { code: currency, scale: 2 });
    const rate = { currency, rate: "7.1", factor: 1 };
    await fx.addRate(company, { ...rate, type: "spot", validFrom: "2026-01-01" });
    await fx.addRate(company, { ...rate, type: "closing", validFrom: "2026-01-31", rate: "7.2" });
  }
  return post;
}

/** A foreign invoice of `gross` (tax included) in `currency` dated `date`. */
export const foreignInvoice = (side: "AR" | "AP", currency: string, gross: string, date: string) =>
  invoice({
    company,
    side,
    party: side === "AR" ? "C1" : "V1",
    currency,
    accountingDate: date,
    documentDate: date,
    taxDate: date,
    priceIncludesTax: true,
    lines: [
      line(
        side === "AR"
          ? { product: "CONSULT", quantity: "1", unitPrice: gross }
          : { product: "RENT", quantity: "1", unitPrice: gross, taxCode: "EXEMPT" },
      ),
    ],
  });

/** Previews then confirms the item revaluation on `revaluationDate`; returns the run id. */
export async function revalueItems(fixture: Fixture, revaluationDate: string) {
  const service = revaluations(fixture);
  const request = { company, scope: "items" as const, revaluationDate };
  const { fingerprint } = await service.preview(request);
  return (await service.confirm({ ...request, fingerprint })).runId;
}

/** Previews then confirms the cancel of `runId` on `accountingDate`; returns the cancel run id. */
export async function cancelRevaluation(fixture: Fixture, runId: string, accountingDate: string) {
  const service = revaluations(fixture);
  const request = { company, runId, accountingDate };
  const { fingerprint } = await service.previewCancel(request);
  return (await service.confirmCancel({ ...request, fingerprint })).runId;
}

/** The revaluation hand fixture: AR 1,000.00 and AP 400.00 USD at 7.10, revalued at 7.20. */
export async function seedFxHandFixture(fixture: Fixture, seeded?: Poster) {
  const post = await seedFxSettings(fixture, ["USD"], seeded);
  await post(foreignInvoice("AR", "USD", "1000.00", "2026-01-10"));
  await post(foreignInvoice("AP", "USD", "400.00", "2026-01-12"));
  return revalueItems(fixture, "2026-01-31");
}

export const interpretTaxFxBody = (scope: object, overrides: object = {}) => ({
  company,
  month: "2026-01",
  scope,
  teaching: false,
  language: "zh",
  ...overrides,
});
