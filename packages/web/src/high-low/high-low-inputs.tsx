import { useEffect, useRef } from "react";
import type { Language } from "../ui/labels.ts";
import { type FieldKind, fieldId, NumberInput } from "./high-low-field.tsx";
import type { HighLowText } from "./high-low-labels.ts";
import type { HighLowState } from "./use-high-low.ts";

type Shown = { state: HighLowState; language: Language; t: HighLowText };
const columns = [
  { field: "activity", kind: "activity", header: "hl.activity" },
  { field: "cost", kind: "cost", header: "hl.cost" },
] as const satisfies readonly { field: string; kind: FieldKind; header: string }[];

/**
 * Moves the focus after the render that shows the change (S60 rule 24): to the activity field of
 * the row at an index. The clicked remove button is gone by then.
 */
function useFocusAfter() {
  const pending = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (pending.current === undefined) return;
    document.getElementById(pending.current)?.focus();
    pending.current = undefined;
  });
  return (index: number | undefined) => {
    if (index !== undefined) pending.current = fieldId(`rows.${index}.activity`);
  };
}

/** One period: its number as the row header, its two fields and its remove button. */
function PeriodLine({
  index,
  state,
  language,
  t,
  onRemove,
}: Shown & {
  index: number;
  onRemove: () => void;
}) {
  const { periods } = state;
  const row = periods.rows[index];
  if (!row) return null;
  const header = `hl-row-${row.id}`;
  return (
    <tr>
      <th scope="row" id={header} className="num">
        {t("hl.period", { n: index + 1 })}
      </th>
      {columns.map(({ field, kind }) => (
        <td key={field}>
          <NumberInput
            path={`rows.${index}.${field}`}
            label={{ labelledBy: `${header} hl-col-${field}` }}
            kind={kind}
            value={row[field]}
            code={state.issues.get(`rows.${index}.${field}`)}
            language={language}
            t={t}
            onChange={(value) => periods.set(row.id, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!periods.canRemove}
          onClick={onRemove}
        >
          {t("hl.remove", { n: index + 1 })}
        </button>
      </td>
    </tr>
  );
}

/** FAMA-51 (D1166): the periods (2 to 12) as a table of numbered rows, then the add button. */
function PeriodTable(shown: Shown) {
  const { state, t } = shown;
  const focusAfter = useFocusAfter();
  const { periods } = state;
  return (
    <section className="hl-group" aria-labelledby="hl-periods">
      <h4 id="hl-periods">{t("hl.periods")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid hl-rows" aria-labelledby="hl-periods">
          <thead>
            <tr>
              <th scope="col" className="num">
                #
              </th>
              {columns.map(({ field, header }) => (
                <th key={field} scope="col" id={`hl-col-${field}`}>
                  {t(header)}
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {periods.rows.map((row, index) => (
              <PeriodLine
                key={row.id}
                {...shown}
                index={index}
                onRemove={() => focusAfter(periods.remove(index))}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="hl-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!periods.canAdd}
          onClick={() => focusAfter(periods.add())}
        >
          {t("hl.add")}
        </button>
      </div>
    </section>
  );
}

/** FAMA-51 (D1166): the fixed assumptions, the periods, the optional forecast and MA-21. */
export function HighLowInputsCard(shown: Shown) {
  const { state, language, t } = shown;
  return (
    <section className="card hl-inputs" aria-labelledby="hl-inputs">
      <h3 id="hl-inputs">{t("hl.inputs")}</h3>
      <ul className="hl-note hl-assumptions">
        <li>{t("hl.assume.periods")}</li>
        <li>{t("hl.assume.points")}</li>
        <li>{t("hl.assume.rounding")}</li>
      </ul>
      <PeriodTable {...shown} />
      <section className="hl-group" aria-labelledby="hl-forecast-group">
        <h4 id="hl-forecast-group">{t("hl.forecastGroup")}</h4>
        <p className="hl-note">{t("hl.forecastNote")}</p>
        <div className="hl-fields">
          <NumberInput
            path="forecast"
            label={t("hl.forecast")}
            kind="activity"
            value={state.form.forecast}
            code={state.issues.get("forecast")}
            language={language}
            t={t}
            onChange={state.setForecast}
          />
        </div>
      </section>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("hl.sample")}
        </button>
      </div>
    </section>
  );
}
