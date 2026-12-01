// FX-05 (fx design §6.4, D737): a credit note on a foreign invoice inherits the invoice's rate
// snapshot from fx_document_amounts; it never looks a rate up. Accounting credits convert nothing.
import type { TradeCreditLine, TradeDocumentRecord } from "@erp/core/domain";
import { required, type TradeActionContext } from "./trade-action-context.ts";
import type { FxAccTotals, FxSnapshot } from "./trade-fx-amounts.ts";
import {
  convertAmounts,
  fxTotals,
  postedAccAmounts,
  postedAmounts,
  type PostedAmounts,
} from "./trade-invoice-fx.ts";

type Side = "AP" | "AR";
/** The foreign part of a credit's outcome: the inherited snapshot and the credit's totals. */
export interface CreditFx {
  readonly snapshot: FxSnapshot;
  readonly totals: FxAccTotals;
}
/** One credited line: what it posts, and the original amounts behind each posted component. */
export interface CreditLineAmounts {
  readonly posted: PostedAmounts;
  readonly txn: PostedAmounts;
}
/**
 * How a credit posts against its invoice. `invoicePosted` is what each invoice line posted, so
 * credit lines find the journal lines the invoice actually wrote (zero conversions wrote none).
 */
export interface CreditBasis {
  readonly invoicePosted: readonly PostedAmounts[];
  amounts(credit: TradeCreditLine): CreditLineAmounts;
  /** The whole credit converted line by line; null for an accounting credit. */
  fx(credits: readonly TradeCreditLine[]): CreditFx | null;
}

export async function creditBasis(
  { repo, company, companyCode }: TradeActionContext,
  invoice: TradeDocumentRecord,
  side: Side,
): Promise<CreditBasis> {
  if (!invoice.snapshot.receipt.fx) return accountingBasis(invoice, side);
  const stored = required(await repo.fxDocumentAmounts(companyCode, invoice.documentId));
  const { scale } = required(await repo.currency(companyCode, invoice.currency));
  const scales = { transaction: scale, accounting: company.scale };
  const convert = (credits: readonly TradeCreditLine[]) =>
    convertAmounts(stored.snapshot, scales, credits);
  return {
    invoicePosted: stored.lines.map((line) => postedAccAmounts(side, line)),
    amounts: (credit) => ({
      posted: postedAccAmounts(side, convert([credit])[0]),
      txn: postedAmounts(side, credit),
    }),
    fx: (credits) => ({
      snapshot: stored.snapshot,
      totals: fxTotals(invoice.currency, convert(credits)),
    }),
  };
}

function accountingBasis(invoice: TradeDocumentRecord, side: Side): CreditBasis {
  const amounts = (credit: TradeCreditLine) => {
    const posted = postedAmounts(side, credit);
    return { posted, txn: posted };
  };
  return {
    invoicePosted: invoice.snapshot.calculation.lines.map((line) => postedAmounts(side, line)),
    amounts,
    fx: () => null,
  };
}
