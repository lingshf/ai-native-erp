// FAMA-09 (D880, D884): posts FA-2 into a new company through the trade services a user drives:
// master data, then each document previewed and confirmed. Trade journals keep the trade
// module's own source refs; the opening journal `TEXTBOOK:FA-2:0` marks the host (D883).
import { DomainError, settlementMinor, type OpenItem } from "@erp/core/domain";
import {
  fa2Merchandising as sample,
  type TextbookApplyStep,
  type TextbookInvoiceStep,
  type TextbookReturnStep,
  type TextbookSettlementStep,
} from "@erp/core/textbook";
import type { TradeMasterService } from "./trade-master.ts";
import type { TradeDocumentService } from "./trade-documents.ts";
import {
  postTextbookJournal,
  saveTextbookAccounts,
  type TextbookLedger,
} from "./textbook-generator-ledger.ts";
import { fa2Masters } from "./textbook-generator-trade-masters.ts";

export interface TextbookTradeLedger extends TextbookLedger {
  readonly trade: Pick<TradeMasterService, "save">;
  readonly tradeDocs: Pick<
    TradeDocumentService,
    | "preview"
    | "confirm"
    | "previewAction"
    | "confirmAction"
    | "previewSettlement"
    | "confirmSettlement"
    | "openItems"
  >;
}
/** One company's run: each step's open item id, for the later steps that refer to it. */
interface Run {
  readonly ledger: TextbookTradeLedger;
  readonly company: string;
  readonly items: Map<string, string>;
}

const minor = (value: string) => {
  const amount = settlementMinor(value, sample.company.scale);
  if (amount === undefined) throw new DomainError("INVALID_INPUT");
  return amount;
};
const dated = (run: Run, day: string) => ({
  company: run.company,
  accountingDate: day,
  documentDate: day,
  taxDate: day,
});
const posted = (run: Run, fingerprint: string) => ({
  fingerprint,
  idempotencyKey: run.ledger.id(),
  confirmation: "POST" as const,
});

async function openItem(run: Run, step: string): Promise<OpenItem> {
  const page = await run.ledger.tradeDocs.openItems(run.company, { limit: 100 });
  const item = page.items.find((candidate) => candidate.itemId === run.items.get(step));
  if (!item) throw new DomainError("NOT_FOUND");
  return item;
}

async function invoice(run: Run, step: TextbookInvoiceStep) {
  const { tradeDocs } = run.ledger;
  const command = {
    ...dated(run, step.date),
    documentId: run.ledger.id(),
    side: step.side,
    party: step.party,
    externalInvoice: `TEXTBOOK:${sample.id}:${step.id}`,
    currency: sample.company.currency,
    orderId: null,
    priceIncludesTax: false,
    rounding: "line" as const,
    headerDimensions: {},
    matchingException: null,
    lines: [
      {
        lineId: "L1",
        product: sample.product.code,
        taxCode: sample.taxCode.code,
        quantity: step.quantity,
        unitPrice: step.unitPrice,
        discountPercent: "0",
        taxableCharge: "0",
        orderLineId: null,
        dimensions: {},
      },
    ],
  };
  const { fingerprint } = await tradeDocs.preview(command);
  await tradeDocs.confirm({ command, ...posted(run, fingerprint) });
  run.items.set(step.id, command.documentId);
}

async function salesReturn(run: Run, step: TextbookReturnStep) {
  const source = await openItem(run, step.invoice);
  const command = {
    ...dated(run, step.date),
    actionId: run.ledger.id(),
    kind: "credit" as const,
    invoiceId: source.itemId,
    revision: source.revision,
    lines: [{ sourceLineId: "L1", quantity: step.quantity, movement: "return" as const }],
  };
  const { fingerprint } = await run.ledger.tradeDocs.previewAction(command);
  await run.ledger.tradeDocs.confirmAction({ command, ...posted(run, fingerprint) });
  run.items.set(step.id, command.actionId);
}

async function apply(run: Run, step: TextbookApplyStep) {
  const source = await openItem(run, step.source);
  const target = await openItem(run, step.target);
  const command = {
    ...dated(run, step.date),
    actionId: run.ledger.id(),
    kind: "apply" as const,
    sourceId: source.itemId,
    sourceRevision: source.revision,
    targetId: target.itemId,
    targetRevision: target.revision,
    gross: minor(step.gross),
  };
  const { fingerprint } = await run.ledger.tradeDocs.previewAction(command);
  await run.ledger.tradeDocs.confirmAction({ command, ...posted(run, fingerprint) });
}

async function settle(run: Run, step: TextbookSettlementStep) {
  const item = await openItem(run, step.invoice);
  const command = {
    ...dated(run, step.date),
    paymentId: run.ledger.id(),
    side: step.side,
    party: item.party,
    currency: sample.company.currency,
    items: [
      {
        itemId: item.itemId,
        revision: item.revision,
        gross: minor(step.gross),
        takeDiscount: false,
      },
    ],
  };
  const { fingerprint } = await run.ledger.tradeDocs.previewSettlement(command);
  await run.ledger.tradeDocs.confirmSettlement({ command, ...posted(run, fingerprint) });
}

/** FA-2: accounts, the month opened for trade and tax, trade masters, opening, then six steps. */
export async function postFa2(ledger: TextbookTradeLedger, company: string) {
  await saveTextbookAccounts(ledger, company, sample.accounts);
  await openTradeMonth(ledger, company);
  for (const command of fa2Masters(company)) await ledger.trade.save(command);
  const { id, ...opening } = sample.opening;
  await postTextbookJournal(ledger, company, { ...opening, sourceRef: `TEXTBOOK:FA-2:${id}` });
  const run: Run = { ledger, company, items: new Map() };
  for (const step of sample.steps) {
    if (step.kind === "invoice") await invoice(run, step);
    else if (step.kind === "return") await salesReturn(run, step);
    else if (step.kind === "apply") await apply(run, step);
    else await settle(run, step);
  }
}

async function openTradeMonth({ masterData }: TextbookLedger, company: string) {
  const { month } = sample.company;
  const periods = await masterData.periods(company, { limit: 100 });
  const period = periods.items.find((candidate) => candidate.month === month);
  if (!period) throw new DomainError("NOT_FOUND");
  await masterData.setPeriod(
    company,
    month,
    period.revision,
    "open",
    "Teaching sample trade month",
    true,
    ["trade", "tax"],
  );
}
