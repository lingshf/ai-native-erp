import { MAX_OBLIGATIONS } from "@erp/core/contracts/revenue-recognition";
import type { Language } from "../ui/labels.ts";
import { AmountInput, issueText } from "./revenue-recognition-field.tsx";
import type { RevenueText } from "./revenue-recognition-labels.ts";
import type { ObligationRow, RevenueRecognitionState } from "./use-revenue-recognition.ts";

type Shown = { state: RevenueRecognitionState; language: Language; t: RevenueText };

/** The name (page only), stand-alone price, method, the point flag and the over-time progress. */
function ObligationFields({
  row,
  index,
  state,
  language,
  t,
}: Shown & { row: ObligationRow; index: number }) {
  const id = `revenue-${index}`;
  const n = index + 1;
  const code = (field: string) => state.issues.get(`obligations.${index}.${field}`);
  const satisfied = code("satisfied");
  return (
    <fieldset className="revenue-row">
      <legend>{t("revenue.obligation", { n })}</legend>
      <div className="revenue-field">
        <label htmlFor={`${id}-name`}>{t("revenue.field.name")}</label>
        <input
          id={`${id}-name`}
          maxLength={40}
          value={row.name}
          onChange={(event) => state.setRow(row.id, "name", event.target.value)}
        />
      </div>
      <AmountInput
        id={`${id}-ssp`}
        label={t("revenue.field.ssp")}
        kind="positive"
        value={row.ssp}
        code={code("ssp")}
        language={language}
        t={t}
        onChange={(value) => state.setRow(row.id, "ssp", value)}
      />
      <div className="revenue-field">
        <label htmlFor={`${id}-method`}>{t("revenue.field.method")}</label>
        <select
          id={`${id}-method`}
          value={row.method}
          onChange={(event) => state.setRow(row.id, "method", event.target.value)}
        >
          <option value="point">{t("revenue.method.point")}</option>
          <option value="over">{t("revenue.method.over")}</option>
        </select>
      </div>
      <div className="revenue-field revenue-check">
        <label>
          <input
            type="checkbox"
            checked={row.satisfied}
            aria-invalid={satisfied ? true : undefined}
            aria-describedby={satisfied ? `${id}-satisfied-issue` : undefined}
            onChange={(event) => state.setRow(row.id, "satisfied", event.target.checked)}
          />{" "}
          {t("revenue.field.satisfied")}
        </label>
        {satisfied && (
          <span id={`${id}-satisfied-issue`} className="ui-error-text" role="alert">
            {issueText(satisfied, "satisfied", language, t)}
          </span>
        )}
      </div>
      <AmountInput
        id={`${id}-progress`}
        label={t("revenue.field.progress")}
        kind="progress"
        value={row.progress}
        code={code("progress")}
        language={language}
        t={t}
        onChange={(value) => state.setRow(row.id, "progress", value)}
      />
      <button
        type="button"
        className="btn btn-secondary revenue-remove"
        disabled={state.form.obligations.length === 1}
        onClick={() => state.removeRow(row.id)}
      >
        {t("revenue.removeRow", { n })}
      </button>
    </fieldset>
  );
}

/** FAMA-41 (D1103): the contract's price, one to five obligations, what was received and FA-21. */
export function RevenueRecognitionInputsCard({ state, language, t }: Shown) {
  const amount = (field: "transactionPrice" | "received", kind: "positive" | "nonNegative") => (
    <AmountInput
      id={`revenue-${field}`}
      label={t(`revenue.field.${field}`)}
      kind={kind}
      value={state.form[field]}
      code={state.issues.get(field)}
      language={language}
      t={t}
      onChange={(value) => state.setAmount(field, value)}
    />
  );
  return (
    <section className="card revenue-inputs" aria-labelledby="revenue-inputs">
      <h3 id="revenue-inputs">{t("revenue.inputs")}</h3>
      <p className="revenue-note">{t("revenue.scopeNote")}</p>
      <div className="revenue-amounts">{amount("transactionPrice", "positive")}</div>
      <section className="revenue-obligations" aria-labelledby="revenue-obligations">
        <h4 id="revenue-obligations">{t("revenue.obligations")}</h4>
        {state.form.obligations.map((row, index) => (
          <ObligationFields
            key={row.id}
            row={row}
            index={index}
            state={state}
            language={language}
            t={t}
          />
        ))}
      </section>
      <div className="revenue-amounts">{amount("received", "nonNegative")}</div>
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={state.form.obligations.length >= MAX_OBLIGATIONS}
          onClick={state.addRow}
        >
          {t("revenue.addRow")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("revenue.sample")}
        </button>
      </div>
    </section>
  );
}
