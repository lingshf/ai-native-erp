import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { detailLabel } from "../ui/trade-invoice-detail-labels.ts";
import { fxLabel } from "../ui/trade-fx-labels.ts";
import { accountingMoney } from "../trade-invoices/invoice-fx-summary.tsx";
import type { advanceFx } from "./action-draft.ts";

type AdvanceFxProps = {
  fx: NonNullable<ReturnType<typeof advanceFx>>;
  company: Pick<CompanyDto, "currency" | "scale">;
  language: Language;
};

/** FX-08b design decision 5: an advance shows its accounting-currency gross; no net or tax. */
export function AdvanceFxSummary({ fx, company, language }: AdvanceFxProps) {
  const title = detailLabel(language, "tinv.fx.accounting");
  return (
    <section aria-label={title}>
      <h4>{title}</h4>
      <dl className="kpis">
        <div className="kpi">
          <dt className="label">{fxLabel(language, "tfx.advance")}</dt>
          <dd className="value">{accountingMoney(company, language)(fx.grossAccMinor)}</dd>
        </div>
      </dl>
    </section>
  );
}
