import type { TradeReportDto } from "@erp/core/contracts/trade-reporting";
import type { TradeReportFxText } from "../ui/trade-report-fx-labels.ts";
import type { Money } from "./types.ts";

/**
 * FX-13a (D828 decision 4): the one amount on the page that adds currencies up — every group's
 * balance in the accounting currency. Shown only beside two or more currency groups, where it
 * cannot repeat a group's own figure.
 */
export function AccountingTotal({
  total,
  fx,
  money,
}: {
  total: TradeReportDto["accountingTotal"];
  fx: TradeReportFxText;
  money: Money;
}) {
  const title = fx("trpt.fx.total", total.currency);
  return (
    <section className="trpt-accounting" aria-label={title}>
      <dl className="kpis">
        <div className="kpi emphasis">
          <dt className="label">{title}</dt>
          <dd className="value">{money(total.grossMinor, total.currency)}</dd>
        </div>
      </dl>
    </section>
  );
}
