// FAMA-11 (D902): the supplementary note that reconciles net income to operating cash flow and
// compares it with the direct method. Each amount is its effect on cash, so the rows add up.
import { Link } from "react-router-dom";
import type { ReportDto } from "@erp/core/contracts/reports";
import { MessageBar } from "../ui/components/index.tsx";
import { type IndirectLabels, indirectLabels } from "./cash-flow-indirect-labels.ts";
import type { Format, T } from "./types.ts";

type Indirect = ReportDto["cashFlow"]["indirect"];
type ReportGroup = Indirect["workingCapital"][number]["reportGroup"];
type Row = readonly [label: string, amount: number, total?: boolean];

/** Report groups of asset accounts, read from the trial rows the report already carries. */
const assetGroups = (report: ReportDto) =>
  new Set(
    report.trial.rows.filter((row) => row.category === "ASSET").map((row) => row.reportGroup),
  );

function indirectRows(report: ReportDto, l: IndirectLabels, t: T): Row[] {
  const indirect: Indirect = report.cashFlow.indirect;
  const assets = assetGroups(report);
  /** A positive change is a net credit: an asset decrease or a liability or equity increase. */
  const changeLabel = (reportGroup: ReportGroup, change: number) => {
    const name = t(`master.report.${reportGroup}`);
    if (change === 0) return name;
    const increase = assets.has(reportGroup) ? change < 0 : change > 0;
    return `${name} ${increase ? l.increase : l.decrease}`;
  };
  return [
    [l.netIncome, indirect.netIncome],
    [l.nonOperatingPnl, -indirect.nonOperatingPnl],
    [l.nonCashAdjustments, indirect.nonCashAdjustments],
    ...indirect.workingCapital.map(
      ({ reportGroup, change }): Row => [changeLabel(reportGroup, change), change],
    ),
    [l.indirectOperating, indirect.operating, true],
    [l.directOperating, indirect.directOperating],
    [l.difference, indirect.difference, true],
  ];
}

export function CashFlowIndirect({
  report,
  language,
  unclassifiedLink,
  fmt,
  t,
}: {
  report: ReportDto;
  language: "zh" | "en";
  unclassifiedLink: string;
  fmt: Format;
  t: T;
}) {
  const l = indirectLabels(language);
  const { count } = report.cashFlow.unclassified;
  return (
    <div className="card">
      <header>
        <h3>{l.title}</h3>
        {report.stage === "postClosing" && <span className="summary">{l.preClosing}</span>}
      </header>
      {count > 0 && (
        <MessageBar tone="warning">
          {l.differenceHint.replace("{count}", String(count))}{" "}
          <Link to={unclassifiedLink}>{t("cashFlow.unclassified")}</Link>
        </MessageBar>
      )}
      <div className="grid-wrap">
        <table className="grid cash-flow-indirect" aria-label={l.title}>
          <thead>
            <tr>
              <th>{l.item}</th>
              <th className="num">{l.amount}</th>
            </tr>
          </thead>
          <tbody>
            {indirectRows(report, l, t).map(([label, amount, total]) => (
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
