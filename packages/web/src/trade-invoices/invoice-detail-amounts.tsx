import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { Badge } from "../ui/components/index.tsx";
import { InvoiceFxSummary } from "../trade-fx/fx-lazy.tsx";
import { openItemTone } from "../trade-invoice-status.ts";
import type { InvoiceDetailT } from "./invoice-detail-text.ts";

/** Totals, the FX summary of a foreign invoice, and the open item side by side. */
export function InvoiceDetailAmounts({
  value,
  company,
  money,
  language,
  t,
}: {
  value: TradeInvoiceDetailDto;
  company: CompanyDto;
  money: (minor: number) => string;
  language: Language;
  t: InvoiceDetailT;
}) {
  const { document: invoice, openItem } = value;
  return (
    <div className="tinv-split">
      <section aria-label={t("tinv.detail.totals")}>
        <h4>{t("tinv.detail.totals")}</h4>
        <dl className="tinv-facts tinv-totals">
          <div>
            <dt>{t("tinv.net")}</dt>
            <dd>{money(invoice.net)}</dd>
          </div>
          <div>
            <dt>{t("tinv.tax")}</dt>
            <dd>{money(invoice.tax)}</dd>
          </div>
          <div>
            <dt>{t("tinv.gross")}</dt>
            <dd>{money(invoice.gross)}</dd>
          </div>
        </dl>
      </section>
      {invoice.fx && (
        <InvoiceFxSummary fx={invoice.fx} company={company} language={language} t={t} />
      )}
      <section aria-label={t("tinv.detail.openItem")}>
        <h4>{t("tinv.detail.openItem")}</h4>
        <dl className="tinv-facts">
          <div>
            <dt>{t("tadj.status")}</dt>
            <dd>
              <Badge tone={openItemTone[openItem.status]}>{t(`tadj.${openItem.status}`)}</Badge>
            </dd>
          </div>
          <div>
            <dt>{t("tinv.detail.remaining")}</dt>
            <dd>{money(openItem.remainingGross)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
