import {
  type HighLowFigures,
  type HighLowTie,
  highLowClaimText,
} from "@erp/core/contracts/high-low";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { HighLowKey, HighLowText } from "./high-low-labels.ts";

type Shown = { result: HighLowFigures; language: Language; t: HighLowText };
/** A claim note and whether it is in the accent colour. */
type Note = readonly [text: string, emphasis: boolean];

/** The claim notes under a table, empty ones left out. */
function Notes({ notes }: { notes: readonly Note[] }) {
  return notes
    .filter(([text]) => text !== "")
    .map(([text, emphasis]) => (
      <p key={text} className={emphasis ? "hl-note hl-emphasis" : "hl-note"}>
        {text}
      </p>
    ));
}

/** The high and low points: each one's period, activity and cost. */
function PointsTable({ result, language, t }: Shown) {
  const points = [
    ["hl.high", result.high],
    ["hl.low", result.low],
  ] as const;
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid hl-table" aria-labelledby="hl-points-table">
        <thead>
          <tr>
            <td />
            <th scope="col">{t("hl.figure.period")}</th>
            <th scope="col">{t("hl.activity")}</th>
            <th scope="col">{t("hl.cost")}</th>
          </tr>
        </thead>
        <tbody>
          {points.map(([label, point]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td className="num">{t("hl.period", { n: point.row })}</td>
              <td className="num">{decimalText(point.activity, language)}</td>
              <td className="num">{decimalText(point.cost, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** b, a and — when a forecast is entered — y0. */
function BreakdownTable({ result, language, t }: Shown) {
  const rows: (readonly [HighLowKey, string])[] = [
    ["hl.figure.variableRate", result.variableRate],
    ["hl.figure.fixedCost", result.fixedCost],
  ];
  if (result.forecastCost !== null) rows.push(["hl.figure.forecastCost", result.forecastCost]);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid hl-table" aria-labelledby="hl-breakdown-table">
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td className="num">{decimalText(value, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-51 (D1166): the result in the answer's order — the high and low points, then b, a and the
 * forecast. The notes are the shared claim wording chosen only by `result.claims` (S62 rules 23,
 * 27, 31); the page never decides a claim itself. A negative b or a, a forecast outside the
 * observed range and cost extremes in other periods are in the accent colour.
 */
export function HighLowResult(shown: Shown) {
  const { result, language, t } = shown;
  const { claims } = result;
  const notes = highLowClaimText(language, claims, {
    variableRate: decimalText(result.variableRate, language),
    fixedCost: decimalText(result.fixedCost, language),
    lowActivity: decimalText(result.low.activity, language),
    highActivity: decimalText(result.high.activity, language),
  });
  return (
    <div className="hl-results-body">
      <h4 id="hl-points-table">{t("hl.points")}</h4>
      <PointsTable {...shown} />
      <Notes notes={[[notes.extremes, claims.extremes === "different"]]} />
      <h4 id="hl-breakdown-table">{t("hl.breakdown")}</h4>
      <BreakdownTable {...shown} />
      <Notes
        notes={[
          [notes.variable, claims.variable === "negative"],
          [notes.fixed, claims.fixed === "negative"],
          [notes.prediction, claims.prediction === "outsideRange"],
        ]}
      />
    </div>
  );
}

/** The tied rows in place of a result (D1166 ①). */
export function HighLowTieNote({ tie, language, t }: Omit<Shown, "result"> & { tie: HighLowTie }) {
  const rows = (numbers: readonly number[]) => numbers.join(language === "zh" ? "、" : ", ");
  return (
    <div className="hl-tie" role="alert">
      {tie.highest.length > 0 && <p>{t("hl.tieHighest", { rows: rows(tie.highest) })}</p>}
      {tie.lowest.length > 0 && <p>{t("hl.tieLowest", { rows: rows(tie.lowest) })}</p>}
      <p>{t("hl.tieNote")}</p>
    </div>
  );
}
