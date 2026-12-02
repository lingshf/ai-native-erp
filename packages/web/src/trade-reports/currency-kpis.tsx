import type { TradeReportFxText } from "../ui/trade-report-fx-labels.ts";
import type { Money, T } from "./types.ts";
import type { CompanyReportsState } from "./use-company-reports.ts";
type Group = NonNullable<CompanyReportsState["totals"]>[number];
const AGEING_KEYS = [
  "invoiceGrossMinor",
  "notDue",
  "overdue1_30",
  "overdue31_60",
  "overdue61_90",
  "overdue91Plus",
  "creditGrossMinor",
  "advanceGrossMinor",
] as const satisfies readonly (keyof Group)[];
/**
 * One currency's totals; amounts of different currencies are never added (D821 decision 3). A
 * foreign group also shows its balance in the `accounting` currency (FX-13a, D828 decision 3).
 */
export function CurrencyKpis({
  group,
  labelled,
  accounting,
  t,
  fx,
  money,
}: {
  group: Group;
  labelled: boolean;
  accounting: string | undefined;
  t: T;
  fx: TradeReportFxText;
  money: Money;
}) {
  return (
    <section className="trpt-currency" aria-label={group.currency}>
      {labelled && <h3>{group.currency}</h3>}
      <dl className="kpis">
        {AGEING_KEYS.map((key) => (
          <div key={key} className={key === "invoiceGrossMinor" ? "kpi emphasis" : "kpi"}>
            <dt className="label">{t(`trpt.${key}`)}</dt>
            <dd className="value">{money(group[key], group.currency)}</dd>
            {(key === "creditGrossMinor" || key === "advanceGrossMinor") && (
              <dd className="sub">{t("trpt.notNetted")}</dd>
            )}
          </div>
        ))}
        {accounting && group.currency !== accounting && (
          <div className="kpi">
            <dt className="label">{fx("trpt.fx.accounting", accounting)}</dt>
            <dd className="value">{money(group.accGrossMinor, accounting)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
