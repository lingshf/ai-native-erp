import type { MasterDataRepository } from "./master-data.ts";
import type { TradeInvoiceDetail } from "./trade-documents.ts";
import { withRealizedEffect } from "./trade-fx-effects.ts";
import { required } from "./trade-item-detail.ts";

/**
 * The one invoice detail read (D1038): the posted invoice with its AI label, adjustment actions,
 * open item and settlements, as `GET /trade/invoices/:documentId` shows it. An unknown invoice,
 * one of another company or an opening item (no document) is NOT_FOUND. The read endpoint and the
 * `tradeInvoice` interpretation both call it inside their own read transaction.
 */
export async function readInvoiceDetail(
  repo: MasterDataRepository,
  company: string,
  documentId: string,
): Promise<TradeInvoiceDetail> {
  const record = required(await repo.tradeDocument(company, documentId));
  const { snapshot, ...document } = record;
  const fx = snapshot.receipt.fx;
  return {
    aiFilled: await repo.aiOrigin(company, "tradeInvoice", documentId),
    actions: await withRealizedEffect.actions(
      repo,
      company,
      await repo.tradeItemActions(company, documentId),
    ),
    document: { ...document, ...(fx && { fx }) },
    calculation: snapshot.calculation,
    matches: snapshot.matches,
    receipt: snapshot.receipt,
    openItem: required(await repo.openItem(company, documentId)),
    settlements: await withRealizedEffect.settlements(
      repo,
      company,
      await repo.itemSettlements(company, documentId),
    ),
  };
}
