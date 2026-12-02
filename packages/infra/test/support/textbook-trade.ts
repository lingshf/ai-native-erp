// FAMA-05 (D859) test support: sets up a merchandising sample company and runs its trade steps
// through the public HTTP API only; every document is previewed, then confirmed.
import { randomUUID } from "node:crypto";
import type {
  TextbookApplyStep,
  TextbookInvoiceStep,
  TextbookReturnStep,
  TextbookSettlementStep,
  TextbookTradeStep,
  TradeCycleScenario,
} from "@erp/core/textbook";
import { type Body, type Call, minor, postStep } from "./textbook-http.ts";

/** Creates `code` with the sample's settings and accounts, its month opened for trade and tax. */
async function createTradeCompany(call: Call, code: string, sample: TradeCycleScenario) {
  const { month, ...settings } = sample.company;
  await call("POST", "/api/v1/companies", { code, ...settings });
  for (const { controlModule, ...account } of sample.accounts)
    await call("POST", "/api/v1/accounts", {
      company: code,
      revision: 0,
      ...account,
      controlModule,
      purpose: controlModule ? "control" : "general",
      manualAllowed: !controlModule,
      active: true,
    });
  const periods = await call("GET", `/api/v1/periods?company=${code}`);
  const { revision } = periods.items.find((period: Body) => period.month === month);
  await call("PUT", "/api/v1/periods", {
    company: code,
    month,
    revision,
    status: "open",
    reason: "Teaching sample trade month",
    confirmed: true,
    modules: ["trade", "tax"],
  });
}

/** The sample's trade master records in save order: terms, tax code, profiles, parties, product. */
function tradeMasters(sample: TradeCycleScenario) {
  const map = sample.accountMap;
  const tax = sample.taxCode.code;
  const window = { from: `${sample.company.year}-01-01`, to: `${sample.company.year}-12-31` };
  const record = (kind: string, code: string, data: object) => ({
    kind,
    code,
    data: { name: code, ...window, ...data },
  });
  const profile = (code: string, side: "AP" | "AR", control: string, advance: string) =>
    record("tradeProfile", code, {
      side,
      controlAccount: control,
      advanceAccount: advance,
      cashAccount: map.银行存款,
      discountAccount: map.主营业务收入,
    });
  const { product } = sample;
  return [
    record("tradeTerms", "N30", {
      dueDays: sample.dueDays,
      discountDays: 0,
      discountPercent: "0",
      allowPartialDiscount: false,
    }),
    record("taxCode", tax, {
      mode: "ordinary",
      deductiblePercent: "100",
      inputAccount: map.应交税费_进项税额,
      outputAccount: map.应交税费_销项税额,
      rates: [{ id: "R1", ...window, ratePercent: sample.taxCode.ratePercent }],
    }),
    profile("PAY", "AP", map.应付账款, map.预付账款),
    profile("REC", "AR", map.应收账款, map.预收账款),
    ...sample.parties.map(({ code, name, side }) =>
      record("tradeParty", code, {
        name,
        role: side === "AP" ? "vendor" : "customer",
        apProfile: side === "AP" ? "PAY" : null,
        arProfile: side === "AR" ? "REC" : null,
        terms: "N30",
        allowedTaxCodes: [tax],
        defaultDimensions: {},
      }),
    ),
    record("tradeProduct", product.code, {
      name: product.name,
      type: "stock",
      expenseAccount: null,
      revenueAccount: map.主营业务收入,
      inventoryAccount: map.库存商品,
      cogsAccount: map.主营业务成本,
      shrinkageAccount: map.主营业务成本,
      overageAccount: map.主营业务收入,
      allowedTaxCodes: [tax],
      defaultDimensions: {},
    }),
  ];
}

/** Creates `code` as the sample's company with its trade master data and posts the opening. */
export async function setupTradeCompany(call: Call, code: string, sample: TradeCycleScenario) {
  await createTradeCompany(call, code, sample);
  for (const { kind, ...record } of tradeMasters(sample))
    await call("POST", `/api/v1/trade/${kind}`, {
      company: code,
      kind,
      active: true,
      expectedRevision: 0,
      ...record,
    });
  await postStep(call, code, sample.opening);
}

/** The state shared by one company's steps: each step's open item id. */
interface Run {
  readonly call: Call;
  readonly company: string;
  readonly sample: TradeCycleScenario;
  readonly items: Map<string, string>;
}

/** Previews `command` at `path`, then confirms it with the previewed fingerprint. */
async function confirmed(call: Call, path: string, command: object) {
  const preview = await call("POST", `${path}/preview`, command);
  return await call("POST", path, {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** The current open item of step `step`, with its revision. */
async function openItem(run: Run, step: string) {
  const page = await run.call("GET", `/api/v1/trade/open-items?company=${run.company}&limit=100`);
  const item = page.items.find((candidate: Body) => candidate.itemId === run.items.get(step));
  if (!item) throw new Error(`No open item for step ${step}`);
  return item;
}

const dated = (run: Run, day: string) => ({
  company: run.company,
  accountingDate: day,
  documentDate: day,
  taxDate: day,
});
const amount = (run: Run, value: string) => minor(value, run.sample.company.scale);

async function invoice(run: Run, step: TextbookInvoiceStep) {
  const documentId = randomUUID();
  await confirmed(run.call, "/api/v1/trade/invoices", {
    ...dated(run, step.date),
    documentId,
    side: step.side,
    party: step.party,
    externalInvoice: `${run.sample.id}-${step.id}`,
    currency: run.sample.company.currency,
    orderId: null,
    priceIncludesTax: false,
    rounding: "line",
    headerDimensions: {},
    matchingException: null,
    lines: [
      {
        lineId: "L1",
        product: run.sample.product.code,
        taxCode: run.sample.taxCode.code,
        quantity: step.quantity,
        unitPrice: step.unitPrice,
        discountPercent: "0",
        taxableCharge: "0",
        orderLineId: null,
        dimensions: {},
      },
    ],
  });
  run.items.set(step.id, documentId);
}

/** A credit on the invoice's only line whose goods come back into stock (INV-09, D698). */
async function salesReturn(run: Run, step: TextbookReturnStep) {
  const actionId = randomUUID();
  const source = await openItem(run, step.invoice);
  await confirmed(run.call, "/api/v1/trade/actions", {
    ...dated(run, step.date),
    actionId,
    kind: "credit",
    invoiceId: source.itemId,
    revision: source.revision,
    lines: [{ sourceLineId: "L1", quantity: step.quantity, movement: "return" }],
  });
  run.items.set(step.id, actionId);
}

async function apply(run: Run, step: TextbookApplyStep) {
  const source = await openItem(run, step.source);
  const target = await openItem(run, step.target);
  await confirmed(run.call, "/api/v1/trade/actions", {
    ...dated(run, step.date),
    actionId: randomUUID(),
    kind: "apply",
    sourceId: source.itemId,
    sourceRevision: source.revision,
    targetId: target.itemId,
    targetRevision: target.revision,
    gross: amount(run, step.gross),
  });
}

async function settle(run: Run, step: TextbookSettlementStep) {
  const item = await openItem(run, step.invoice);
  await confirmed(run.call, "/api/v1/trade/settlements", {
    ...dated(run, step.date),
    paymentId: randomUUID(),
    side: step.side,
    party: item.party,
    currency: run.sample.company.currency,
    items: [
      {
        itemId: item.itemId,
        revision: item.revision,
        gross: amount(run, step.gross),
        takeDiscount: false,
      },
    ],
  });
}

/** Runs `steps` (default: all of the sample's) for `company` in order; returns each step's item id. */
export async function runTradeSteps(
  call: Call,
  company: string,
  sample: TradeCycleScenario,
  steps: readonly TextbookTradeStep[] = sample.steps,
) {
  const run: Run = { call, company, sample, items: new Map() };
  for (const step of steps) {
    if (step.kind === "invoice") await invoice(run, step);
    else if (step.kind === "return") await salesReturn(run, step);
    else if (step.kind === "apply") await apply(run, step);
    else await settle(run, step);
  }
  return run.items;
}
