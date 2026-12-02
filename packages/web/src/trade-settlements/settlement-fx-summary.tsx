import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeSettlementPreviewDto } from "@erp/core/contracts/trade-documents";
import type { Language } from "../ui/index.ts";
import { detailLabel } from "../ui/trade-invoice-detail-labels.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { accountingMoney } from "../trade-invoices/invoice-fx-summary.tsx";
import { RealizedKpi } from "../trade-fx/realized-kpi.tsx";

type SettlementFx = NonNullable<TradeSettlementPreviewDto["fx"]>;
const sum = (items: SettlementFx["items"], key: "paidAccMinor" | "discountAccMinor") =>
  items.reduce((total, item) => total + item[key], 0);

/**
 * FX-08b design decision 5: what the server's `fx` holds for a foreign settlement — the paid and
 * discount amounts and the realized difference in the accounting currency. It has no gross total.
 */
export function SettlementFxSummary(props: {
  fx: SettlementFx;
  company: Pick<CompanyDto, "currency" | "scale">;
  language: Language;
}) {
  const { fx, company, language } = props;
  const money = accountingMoney(company, language);
  const title = detailLabel(language, "tinv.fx.accounting");
  const totals = [
    ["tfx.paid", sum(fx.items, "paidAccMinor")],
    ["tfx.discount", sum(fx.items, "discountAccMinor")],
  ] as const;
  return (
    <section aria-label={title}>
      <h4>{title}</h4>
      <dl className="kpis">
        {totals.map(([key, minor]) => (
          <div key={key} className="kpi">
            <dt className="label">{fxLabel(language, key)}</dt>
            <dd className="value">{money(minor)}</dd>
          </div>
        ))}
        <RealizedKpi language={language} money={money} items={fx.items} />
      </dl>
    </section>
  );
}
