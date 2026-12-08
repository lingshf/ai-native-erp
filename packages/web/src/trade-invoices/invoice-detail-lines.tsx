import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { Badge } from "../ui/components/index.tsx";
import type { FxEntry } from "../trade-fx/fx-lazy.tsx";
import { poMatchTone } from "../trade-invoice-status.ts";
import { formatDecimal } from "../decimal-format.ts";
import type { InvoiceDetailT } from "./invoice-detail-text.ts";

const lineHeaders = [
  "tinv.detail.lineNo",
  "tinv.product",
  "tinv.quantity",
  "tinv.unitPrice",
  "tinv.discountPercent",
  "tinv.net",
  "tinv.tax",
  "tinv.gross",
  "tinv.detail.matchStatus",
] as const;

/** The lines table; a foreign invoice adds an accounting-currency gross column once FX has loaded. */
export function InvoiceDetailLines({
  invoice,
  company,
  fxEntry,
  money,
  language,
  t,
}: {
  invoice: TradeInvoiceDetailDto["document"];
  company: CompanyDto;
  fxEntry: FxEntry | undefined;
  money: (minor: number) => string;
  language: Language;
  t: InvoiceDetailT;
}) {
  const { fx } = invoice;
  const accounting = fxEntry?.accountingMoney(company, language);
  const decimal = (value: string) => formatDecimal(value, language);
  return (
    // A Tab stop so the lines can be scrolled sideways with the keyboard at narrow widths.
    <section
      className="grid-wrap tinv-detail-lines"
      aria-label={t("tinv.lines")}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: Named scroll regions must stay keyboard-focusable.
      tabIndex={0}
    >
      <table className="grid" aria-label={t("tinv.lines")}>
        <caption>{t("tinv.lines")}</caption>
        <thead>
          <tr>
            {lineHeaders.map((key) => (
              <th key={key} scope="col">
                {t(key)}
              </th>
            ))}
            {fx && fxEntry && <th scope="col">{fxEntry.fxLabel(language, "tfx.accounting")}</th>}
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line) => (
            <tr key={line.lineId}>
              <td>{line.lineNo}</td>
              <td>{line.product}</td>
              <td>{decimal(line.quantity)}</td>
              <td>{decimal(line.unitPrice)}</td>
              <td>{decimal(line.discountPercent)}</td>
              <td>{money(line.net)}</td>
              <td>{money(line.tax)}</td>
              <td>{money(line.gross)}</td>
              <td>
                <Badge tone={poMatchTone[line.matchStatus]}>{t(`tinv.${line.matchStatus}`)}</Badge>
              </td>
              {fx && fxEntry && accounting && (
                <td>{fxEntry.lineAccountingGross(fx, line.lineNo, accounting)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
