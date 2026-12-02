import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import { formatMinor } from "../reports-data.ts";
import type { Language } from "../ui/index.ts";
import { detailLabel, type TradeInvoiceDetailKey } from "../ui/trade-invoice-detail-labels.ts";

// FX-08a (design decision 5): what the server stored for a foreign invoice, shown as is; the page
// does no rate arithmetic. An accounting-currency invoice has no `fx` and shows none of this.
export type InvoiceFx = NonNullable<TradeInvoiceDetailDto["document"]["fx"]>;
type Accounting = Pick<CompanyDto, "currency" | "scale">;

/** "即期 0.91234567（2026-07-01 v1）"; a factor other than 1 follows the version. */
export function rateLine(language: Language, rate: InvoiceFx["rate"]): string {
  const t = (key: TradeInvoiceDetailKey) => detailLabel(language, key);
  const factor = rate.factor === 1 ? [] : [`${t("tinv.fx.factor")} ${rate.factor}`];
  const source = [`${rate.validFrom} v${rate.version}`, ...factor];
  const head = `${t(rate.type === "spot" ? "tinv.fx.spot" : "tinv.fx.closing")} ${rate.rate}`;
  return language === "zh" ? `${head}（${source.join("，")}）` : `${head} (${source.join(", ")})`;
}

/** An accounting-currency amount with its code, so it never reads as the invoice currency. */
export function accountingMoney(company: Accounting, language: Language) {
  return (minor: number) => `${formatMinor(minor, language, company.scale)} ${company.currency}`;
}

/** The accounting-currency gross of one invoice line, or "" when the server sent none for it. */
export function lineAccountingGross(fx: InvoiceFx, lineNo: number, money: (n: number) => string) {
  const line = fx.lines.find((item) => item.lineNo === lineNo);
  return line ? money(line.grossAccMinor) : "";
}

export function InvoiceFxSummary({
  fx,
  company,
  language,
  t,
}: {
  fx: InvoiceFx;
  company: Accounting;
  language: Language;
  t: (key: "tinv.fx.accounting" | "tinv.net" | "tinv.tax" | "tinv.gross") => string;
}) {
  const money = accountingMoney(company, language);
  const totals = [
    ["tinv.net", fx.netAccMinor],
    ["tinv.tax", fx.taxAccMinor],
    ["tinv.gross", fx.grossAccMinor],
  ] as const;
  return (
    <section aria-label={t("tinv.fx.accounting")}>
      <h4>{t("tinv.fx.accounting")}</h4>
      <dl className="tinv-facts tinv-totals">
        {totals.map(([key, minor]) => (
          <div key={key}>
            <dt>{t(key)}</dt>
            <dd>{money(minor)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
