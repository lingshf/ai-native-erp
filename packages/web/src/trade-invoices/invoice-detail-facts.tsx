import type { ReactNode } from "react";
import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { Badge } from "../ui/components/index.tsx";
import type { FxEntry } from "../trade-fx/fx-lazy.tsx";
import { poMatchTone } from "../trade-invoice-status.ts";
import type { InvoiceDetailKey, InvoiceDetailT } from "./invoice-detail-text.ts";

type Invoice = TradeInvoiceDetailDto["document"];

/** The header facts section: side, party, dates, currency, control account and PO match. */
export function InvoiceDetailFacts({
  invoice,
  fxEntry,
  language,
  t,
}: {
  invoice: Invoice;
  fxEntry: FxEntry | undefined;
  language: Language;
  t: InvoiceDetailT;
}) {
  const facts = headerFacts(invoice, fxEntry, language, t);
  return (
    <section aria-label={t("tinv.detail.header")}>
      <h4>{t("tinv.detail.header")}</h4>
      <dl className="tinv-facts">
        {facts.map(([key, text]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function headerFacts(
  invoice: Invoice,
  fxEntry: FxEntry | undefined,
  language: Language,
  t: InvoiceDetailT,
): [InvoiceDetailKey, ReactNode][] {
  const { fx } = invoice;
  return [
    ["tinv.side", t(`trade.${invoice.side}`)],
    ["tinv.party", invoice.party],
    ["tinv.externalInvoice", invoice.externalNo],
    ["tinv.accountingDate", invoice.accountingDate],
    ["tinv.documentDate", invoice.documentDate],
    ["tinv.taxDate", invoice.taxDate],
    ["tinv.dueDate", invoice.dueDate],
    [
      "tinv.detail.currency",
      fx && fxEntry
        ? `${invoice.currency} · ${fxEntry.rateLine(language, fx.rate)}`
        : invoice.currency,
    ],
    ["tinv.controlAccount", invoice.controlAccount],
    [
      "tinv.poMatch",
      <Badge key="poMatch" tone={poMatchTone[invoice.poMatch]}>
        {t(`tinv.${invoice.poMatch}`)}
      </Badge>,
    ],
    ...(invoice.exceptionReason
      ? [["tinv.exceptionReason", invoice.exceptionReason] as [InvoiceDetailKey, ReactNode]]
      : []),
    ["tinv.sourceOrder", invoice.orderId ?? t("tinv.noSourceOrder")],
  ];
}
