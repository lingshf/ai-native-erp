import {
  type EconomicValueAddedFigures,
  type EconomicValueAddedInput,
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedPrinciple,
} from "@erp/core/contracts/economic-value-added";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  EconomicValueAddedKey,
  EconomicValueAddedText,
} from "./economic-value-added-labels.ts";

type Shown = {
  result: EconomicValueAddedFigures;
  input: EconomicValueAddedInput;
  language: Language;
  t: EconomicValueAddedText;
};
type Group = (value: string) => string;

const amountRows = [
  ["eva.adjustmentRow", "adjustment"],
  ["eva.nopatRow", "nopat"],
  ["eva.capitalRow", "capital"],
  ["eva.chargeRow", "charge"],
  ["eva.evaRow", "eva"],
] as const satisfies readonly (readonly [EconomicValueAddedKey, keyof EconomicValueAddedFigures])[];

/** ROIC as shown: a percentage, or the words for a value beyond the display range (may wrap). */
function RoicCell({
  roic,
  t,
  group,
}: {
  roic: string | null;
  t: EconomicValueAddedText;
  group: Group;
}) {
  if (roic === null) return <td className="eva-hidden">{t("eva.roicHidden")}</td>;
  return <td className="num">{`${group(roic)}%`}</td>;
}

/** The six rows in the task book's order; EVA is the emphasised row. */
function FigureTable({ result, t, group }: Pick<Shown, "result" | "t"> & { group: Group }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid eva-table" aria-labelledby="eva-results">
        <thead>
          <tr>
            <th scope="col">{t("eva.item")}</th>
            <th scope="col" className="num">
              {t("eva.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {amountRows.map(([label, key]) => (
            <tr key={label} className={key === "eva" ? "eva-total" : undefined}>
              <th scope="row">{t(label)}</th>
              <td className="num">{group(result[key])}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">{t("eva.roicRow")}</th>
            <RoicCell roic={result.roic} t={t} group={group} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/**
 * FAMA-57 (D1213): the figures table, then the value and profit claims, the combination sentence
 * when the claims have one, and the fixed note. The notes are the shared claim wording chosen
 * only by `result.claims` (S62 rules 23, 27, 31); the page never decides a claim itself.
 * `destroyed` is emphasised, with its own words.
 */
export function EconomicValueAddedResult({ result, input, language, t }: Shown) {
  const group: Group = (value) => decimalText(value, language);
  const figures = economicValueAddedClaimFigures(result, input, group);
  const notes = economicValueAddedClaimText(language, result.claims, figures);
  const valueClass = result.claims.value === "destroyed" ? "eva-note eva-emphasis" : "eva-note";
  return (
    <div className="eva-results-body">
      <FigureTable result={result} t={t} group={group} />
      <p className={valueClass}>{notes.value}</p>
      <p className="eva-note">{notes.profit}</p>
      {notes.combined && <p className="eva-note">{notes.combined}</p>}
      <p className="eva-note">{economicValueAddedPrinciple(language)}</p>
    </div>
  );
}
