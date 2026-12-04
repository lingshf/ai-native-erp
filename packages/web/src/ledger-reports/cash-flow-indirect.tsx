// FAMA-11 (D902): the supplementary note that reconciles net income to operating cash flow and
// compares it with the direct method. Each amount is its effect on cash, so the rows add up.
import { Link } from "react-router-dom";
import type { ReportDto } from "@erp/core/contracts/reports";
import { MessageBar } from "../ui/components/index.tsx";
import { groups } from "../accounts/account-groups.ts";
import type { Format, T } from "./types.ts";

type Indirect = ReportDto["cashFlow"]["indirect"];
type ReportGroup = Indirect["workingCapital"][number]["reportGroup"];
type Row = readonly [label: string, amount: number, total?: boolean];

const isAsset = (reportGroup: ReportGroup) =>
  (groups.ASSET as readonly string[]).includes(reportGroup);

/** A positive change is a net credit: an asset decrease or a liability or equity increase. */
function changeLabel(reportGroup: ReportGroup, change: number, t: T) {
  const name = t(`master.report.${reportGroup}`);
  if (change === 0) return name;
  const increase = isAsset(reportGroup) ? change < 0 : change > 0;
  return `${name} ${t(increase ? "cashFlow.increase" : "cashFlow.decrease")}`;
}

function indirectRows(indirect: Indirect, t: T): Row[] {
  return [
    [t("cashFlow.netIncome"), indirect.netIncome],
    [t("cashFlow.nonOperatingPnl"), -indirect.nonOperatingPnl],
    [t("cashFlow.nonCashAdjustments"), indirect.nonCashAdjustments],
    ...indirect.workingCapital.map(
      ({ reportGroup, change }): Row => [changeLabel(reportGroup, change, t), change],
    ),
    [t("cashFlow.indirectOperating"), indirect.operating, true],
    [t("cashFlow.directOperating"), indirect.directOperating],
    [t("cashFlow.difference"), indirect.difference, true],
  ];
}

export function CashFlowIndirect({
  cashFlow,
  postClosing,
  unclassifiedLink,
  fmt,
  t,
}: {
  cashFlow: ReportDto["cashFlow"];
  postClosing: boolean;
  unclassifiedLink: string;
  fmt: Format;
  t: T;
}) {
  const { indirect, unclassified } = cashFlow;
  const title = t("cashFlow.indirect");
  return (
    <div className="card">
      <header>
        <h3>{title}</h3>
        {postClosing && <span className="summary">{t("cashFlow.preClosing")}</span>}
      </header>
      {unclassified.count > 0 && (
        <MessageBar tone="warning">
          {t("cashFlow.differenceHint").replace("{count}", String(unclassified.count))}{" "}
          <Link to={unclassifiedLink}>{t("cashFlow.unclassified")}</Link>
        </MessageBar>
      )}
      <div className="grid-wrap">
        <table className="grid cash-flow-indirect" aria-label={title}>
          <thead>
            <tr>
              <th>{t("cashFlow.item")}</th>
              <th className="num">{t("cashFlow.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {indirectRows(indirect, t).map(([label, amount, total]) => (
              <tr key={label}>
                <th scope="row">{total ? <strong>{label}</strong> : label}</th>
                <td className="num">{total ? <strong>{fmt(amount)}</strong> : fmt(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
