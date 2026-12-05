// FAMA-14 (D922): the `ratios` view. It reads the balance sheet response the page already fetches
// and calculates in the browser with the same core function the `statements` interpret scope uses
// on the server, so each row's display equals the AI context's `display`.
import {
  type Dupont,
  financialRatios,
  type Ratio,
  type RatioKey,
} from "@erp/core/contracts/financial-ratios";
import type { ReportDto } from "@erp/core/contracts/reports";
import { MessageBar, TeachingTip } from "../ui/components/index.tsx";
import {
  dupontFactorName,
  type RatioGroupKey,
  type RatioLabels,
  ratioLabels,
} from "./ratio-analysis-labels.ts";

const ratioGroups: readonly (readonly [RatioGroupKey, readonly RatioKey[]])[] = [
  ["solvency", ["currentRatio", "quickRatio", "debtRatio"]],
  ["profitability", ["grossMargin", "netMargin", "returnOnAssets", "returnOnEquity"]],
  ["activity", ["inventoryTurnover", "receivablesTurnover", "assetTurnover", "equityMultiplier"]],
];

function RatioRow({ name, ratio, l }: { name: RatioKey; ratio: Ratio; l: RatioLabels }) {
  const [title, formula] = l.ratios[name];
  return (
    <tr>
      <th scope="row">
        {title}
        <small className="ratio-formula">{formula}</small>
      </th>
      {ratio.status === "value" ? (
        <>
          <td className="num">{ratio.numerator}</td>
          <td className="num">{ratio.denominator}</td>
          <td className="num">
            <strong>{ratio.display}</strong>
          </td>
        </>
      ) : (
        <td colSpan={3}>{l.notApplicable}</td>
      )}
    </tr>
  );
}

function RatioGroupCard({
  group,
  keys,
  ratios,
  teaching,
  l,
}: {
  group: RatioGroupKey;
  keys: readonly RatioKey[];
  ratios: Readonly<Record<RatioKey, Ratio>>;
  teaching: boolean;
  l: RatioLabels;
}) {
  const [title, principle] = l.groups[group];
  return (
    <div className="card">
      <header>
        <h3>{title}</h3>
      </header>
      <TeachingTip teaching={teaching} title={l.principle}>
        {principle}
      </TeachingTip>
      <div className="grid-wrap">
        <table className="grid ratio-analysis" aria-label={title}>
          <thead>
            <tr>
              <th>{l.ratio}</th>
              <th className="num">{l.numerator}</th>
              <th className="num">{l.denominator}</th>
              <th className="num">{l.result}</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((key) => (
              <RatioRow key={key} name={key} ratio={ratios[key]} l={l} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DupontCard({ dupont, l }: { dupont: Dupont; l: RatioLabels }) {
  return (
    <div className="card">
      <header>
        <h3>{l.dupontTitle}</h3>
        <span className="summary">{l.dupontFormula}</span>
      </header>
      {dupont.status === "value" ? (
        <div className="grid-wrap">
          <table className="grid ratio-analysis" aria-label={l.dupontTitle}>
            <tbody>
              {(["netMargin", "assetTurnover", "equityMultiplier"] as const).map((factor) => (
                <tr key={factor}>
                  <th scope="row">{dupontFactorName(l, factor)}</th>
                  <td className="num">{dupont[factor]}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">
                  <strong>{l.dupontProduct}</strong>
                </th>
                <td className="num">
                  <strong>{dupont.product}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <MessageBar tone="warning">
          {l.dupontNotApplicable}{" "}
          {dupont.factors.map((factor) => dupontFactorName(l, factor)).join(l.listSeparator)}
        </MessageBar>
      )}
    </div>
  );
}

export function RatioAnalysis({
  report,
  scale,
  language,
  teaching,
}: {
  report: ReportDto;
  scale: number;
  language: "zh" | "en";
  teaching: boolean;
}) {
  const l = ratioLabels(language);
  const { revenue, profit } = report.income.month;
  const ratios = financialRatios({ groups: report.groups, revenue, profit, scale });
  return (
    <>
      <p className="ledger-meta">{l.notes}</p>
      {ratioGroups.map(([group, keys]) => (
        <RatioGroupCard
          key={group}
          group={group}
          keys={keys}
          ratios={ratios}
          teaching={teaching}
          l={l}
        />
      ))}
      <DupontCard dupont={ratios.dupont} l={l} />
    </>
  );
}

/** Post-closing figures have the month's profit closed into equity, so no ratios are shown. */
export function RatioPostClosing({
  language,
  onAdjusted,
}: {
  language: "zh" | "en";
  onAdjusted: () => void;
}) {
  const l = ratioLabels(language);
  return (
    <MessageBar tone="info">
      {l.postClosing}{" "}
      <button type="button" className="btn btn-secondary btn-sm" onClick={onAdjusted}>
        {l.switchToAdjusted}
      </button>
    </MessageBar>
  );
}
