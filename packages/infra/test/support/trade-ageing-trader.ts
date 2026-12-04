// PERF-AGE (D871, D657): trade writes on one company of a ledger with counter ids and one fixed
// clock, so the same steps write the same rows on any checkout. Foreign writes confirm at the
// previewed rate.
import { JournalService, TradeDocumentService } from "@erp/core/application";
import type { JournalTools } from "@erp/core/application";
import type {
  TradeActionCommand,
  TradeInvoiceCommand,
  TradeSettlementCommand,
  TradeSide,
} from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const at = "2026-12-01T12:00:00.000Z";
export const fixedId = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, "0")}`;
export const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
type Fx = { rate?: { validFrom: string; version: number } } | null | undefined;
const confirmRate = (fx: Fx) =>
  fx?.rate && { rate: { validFrom: fx.rate.validFrom, version: fx.rate.version } };

/** Writes on `company` of `filename`; ids count up from `first` (one block per trader). */
export function trader(filename: string, company: string, first: number) {
  let next = first;
  const id = () => fixedId(++next);
  const tools: JournalTools = { id, now: () => at, hash: journalTools.hash };
  const store = createMasterDataStore({ filename });
  const service = new TradeDocumentService(store, new JournalService(store, tools), tools);
  const writer: Writer = {
    company,
    service,
    id,
    envelope: (command, fingerprint, fx) => ({
      command,
      fingerprint,
      idempotencyKey: id(),
      confirmation: "POST" as const,
      ...confirmRate(fx),
    }),
    revision: async (itemId) =>
      (await service.openItems(company, { limit: 500 })).items.find(
        (item) => item.itemId === itemId,
      )?.revision as number,
  };
  return {
    store,
    id,
    close: () => store.close(),
    ...documentWrites(writer),
    ...actionWrites(writer),
  };
}
export type Trader = ReturnType<typeof trader>;

type Writer = {
  company: string;
  service: TradeDocumentService;
  id: () => string;
  envelope: <T>(
    command: T,
    fingerprint: string,
    fx: Fx,
  ) => {
    command: T;
    fingerprint: string;
    idempotencyKey: string;
    confirmation: "POST";
    rate?: { validFrom: string; version: number };
  };
  revision: (itemId: string) => Promise<number>;
};

/** Invoice posting and settlement. */
function documentWrites({ company, service, id, envelope, revision }: Writer) {
  return {
    async post(command: Omit<TradeInvoiceCommand, "documentId">) {
      const documentId = id();
      const externalInvoice = `PA-${documentId.slice(-6)}`;
      const full = { ...command, documentId, externalInvoice } as TradeInvoiceCommand;
      const preview = await service.preview(full);
      await service.confirm(envelope(full, preview.fingerprint, preview.fx));
      return full.documentId;
    },
    /** Pays `gross` of `itemId` on `day`; returns the payment id. */
    async pay(
      side: TradeSide,
      party: string,
      currency: string,
      itemId: string,
      gross: number,
      day: string,
    ) {
      const items = [{ itemId, revision: await revision(itemId), gross, takeDiscount: false }];
      const command: TradeSettlementCommand = {
        company,
        paymentId: id(),
        side,
        party,
        currency,
        ...dated(day),
        items,
      };
      const preview = await service.previewSettlement(command);
      await service.confirmSettlement(envelope(command, preview.fingerprint, preview.fx));
      return command.paymentId;
    },
  };
}

/** Trade actions: advance, credit, apply, cancel and settlement reversal. */
function actionWrites({ company, service, id, envelope, revision }: Writer) {
  const header = (day: string) => ({ company, actionId: id(), ...dated(day) });
  async function act(command: TradeActionCommand) {
    const preview = await service.previewAction(command);
    const fx = preview.fx && !("netAccMinor" in preview.fx) ? (preview.fx as Fx) : undefined;
    return (await service.confirmAction(envelope(command, preview.fingerprint, fx))).actionId;
  }
  return {
    advance: (side: TradeSide, party: string, currency: string, gross: number, day: string) =>
      act({ ...header(day), kind: "advance", side, party, currency, gross, dimensions: {} }),
    credit: async (invoiceId: string, sourceLineId: string, quantity: string, day: string) =>
      act({
        ...header(day),
        kind: "credit",
        invoiceId,
        revision: await revision(invoiceId),
        lines: [{ sourceLineId, quantity }],
      }),
    apply: async (sourceId: string, targetId: string, gross: number, day: string) =>
      act({
        ...header(day),
        kind: "apply",
        sourceId,
        sourceRevision: await revision(sourceId),
        targetId,
        targetRevision: await revision(targetId),
        gross,
      }),
    cancel: async (itemId: string, day: string) =>
      act({
        ...header(day),
        kind: "cancel",
        itemId,
        revision: await revision(itemId),
        relatedRevision: null,
        reason: "Fictional cancellation",
      }),
    reverse: async (settlementId: string, itemId: string, day: string) =>
      act({
        ...header(day),
        kind: "reverse",
        settlementId,
        items: [{ itemId, revision: await revision(itemId) }],
        reason: "Fictional reversal",
      }),
  };
}
