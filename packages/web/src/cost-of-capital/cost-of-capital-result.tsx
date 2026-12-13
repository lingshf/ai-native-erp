import {
  type CostOfCapitalFigures,
  type CostOfCapitalInput,
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalPrinciple,
} from "@erp/core/contracts/cost-of-capital";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CostOfCapitalKey, CostOfCapitalText } from "./cost-of-capital-labels.ts";

type Shown = {
  result: CostOfCapitalFigures;
  input: CostOfCapitalInput;
  language: Language;
  t: CostOfCapitalText;
};
type Percent = (value: string) => string;

const rows = [
  ["coc.capmRow", "equityCapm", "waccCapm"],
  ["coc.ddmRow", "equityDdm", "waccDdm"],
] as const satisfies readonly (readonly [CostOfCapitalKey, string, string])[];

/** Rows CAPM and the dividend growth model; columns the cost of equity and the WACC. */
function EstimateTable({ result, t, percent }: Pick<Shown, "result" | "t"> & { percent: Percent }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid coc-table" aria-labelledby="coc-results">
        <thead>
          <tr>
            <th scope="col">{t("coc.estimate")}</th>
            <th scope="col" className="num">
              {t("coc.equityCost")}
            </th>
            <th scope="col" className="num">
              {t("coc.wacc")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, equity, wacc]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td className="num">{percent(result[equity])}</td>
              <td className="num">{percent(result[wacc])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** After-tax debt, the two shown weights (adding up to 100.00%) and the tax shield in points. */
function Summary({ result, t, percent }: Pick<Shown, "result" | "t"> & { percent: Percent }) {
  const items = [
    ["coc.afterTaxDebt", percent(result.afterTaxDebt)],
    ["coc.debtWeight", percent(result.debtWeight)],
    ["coc.equityWeight", percent(result.equityWeight)],
    ["coc.taxShield", result.taxShield],
  ] as const satisfies readonly (readonly [CostOfCapitalKey, string])[];
  return (
    <dl className="coc-summary">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{t(label)}</dt>
          <dd className="num">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * FAMA-56 (D1195): the estimates table, the summary, then the notes in the answer's order and the
 * fixed note. The notes are the shared claim wording chosen only by `result.claims` (S62 rules 23,
 * 27, 31); the page never decides a claim itself. `notCheaper` is emphasised, with its own words.
 */
export function CostOfCapitalResult({ result, input, language, t }: Shown) {
  const group = (value: string) => decimalText(value, language);
  const percent: Percent = (value) => `${group(value)}%`;
  const figures = costOfCapitalClaimFigures(result, input, group);
  const notes = costOfCapitalClaimText(language, result.claims, figures);
  const debtClass = result.claims.debt === "notCheaper" ? "coc-note coc-emphasis" : "coc-note";
  return (
    <div className="coc-results-body">
      <EstimateTable result={result} t={t} percent={percent} />
      <Summary result={result} t={t} percent={percent} />
      <p className={debtClass}>{notes.debt}</p>
      <p className="coc-note">{notes.equityGap}</p>
      <p className="coc-note">{costOfCapitalPrinciple(language)}</p>
    </div>
  );
}
