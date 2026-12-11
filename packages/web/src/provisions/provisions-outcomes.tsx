import { useEffect, useRef } from "react";
import type { Language } from "../ui/labels.ts";
import { NumberInput } from "./provisions-field.tsx";
import type { ProvisionsText } from "./provisions-labels.ts";
import type { ProvisionsState } from "./use-provisions.ts";

type Shown = { state: ProvisionsState; language: Language; t: ProvisionsText };

type OutcomeRowInput = ProvisionsState["form"]["outcomes"][number];
type RowProps = Shown & { row: OutcomeRowInput; index: number; onRemove: () => void };

const amountId = (rowId: number) => `prov-outcome-${rowId}-amount`;

/**
 * Moves the focus to a row's amount after the render that shows it: the new row after "Add",
 * the row before the removed one (the next one when the first is removed) after "Remove"
 * (S60 rule 24). The button itself may be gone or disabled by then.
 */
function useRowFocus() {
  const pending = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (pending.current === undefined) return;
    document.getElementById(amountId(pending.current))?.focus();
    pending.current = undefined;
  });
  return (rowId: number | undefined) => {
    pending.current = rowId;
  };
}

/** One outcome row: its number as the row header, amount and probability, and its remove button. */
function OutcomeRow({ state, row, index, language, t, onRemove }: RowProps) {
  const rowHeader = `prov-outcome-${row.id}`;
  const cell = (field: "amount" | "probability") => (
    <td>
      <NumberInput
        id={`${rowHeader}-${field}`}
        label={{ labelledBy: `${rowHeader} prov-${field}-header` }}
        kind={field === "amount" ? "amount" : "percent"}
        value={row[field]}
        code={state.issues.get(`outcomes.${index}.${field}`)}
        language={language}
        t={t}
        onChange={(value) => state.setOutcome(row.id, field, value)}
      />
    </td>
  );
  return (
    <tr>
      <th scope="row" id={rowHeader} className="num">
        {t("prov.outcome", { n: index + 1 })}
      </th>
      {cell("amount")}
      {cell("probability")}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canRemove}
          onClick={onRemove}
        >
          {t("prov.remove", { n: index + 1 })}
        </button>
      </td>
    </tr>
  );
}

/**
 * FAMA-48 (D1141): the outcome rows of the single and population modes as a table: each row's
 * number, amount, probability and remove button; the amount column says what an amount is in
 * the current mode. Then the probabilities' sum problem and the add button, disabled at 5 rows.
 */
export function OutcomeRows({ state, language, t }: Shown) {
  const focusRow = useRowFocus();
  const { form, issues } = state;
  const header = form.mode === "population" ? "population" : "single";
  return (
    <section className="prov-group" aria-labelledby="prov-outcomes">
      <h4 id="prov-outcomes">{t("prov.outcomes")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid prov-outcomes" aria-labelledby="prov-outcomes">
          <thead>
            <tr>
              <th scope="col" className="num">
                #
              </th>
              <th scope="col" id="prov-amount-header">
                {t(`prov.amountHeader.${header}`)}
              </th>
              <th scope="col" id="prov-probability-header">
                {t("prov.field.probability")}
              </th>
              <td />
            </tr>
          </thead>
          <tbody>
            {form.outcomes.map((row, index) => (
              <OutcomeRow
                key={row.id}
                state={state}
                row={row}
                index={index}
                language={language}
                t={t}
                onRemove={() => focusRow(state.removeRow(index))}
              />
            ))}
          </tbody>
        </table>
      </div>
      {issues.has("outcomes") && (
        <p className="ui-error-text" role="alert">
          {t("prov.issue.sum")}
        </p>
      )}
      <div className="prov-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAdd}
          onClick={() => focusRow(state.addRow())}
        >
          {t("prov.add")}
        </button>
      </div>
    </section>
  );
}
