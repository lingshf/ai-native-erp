import {
  type ManagerialStatementAnalysisField,
  type ManagerialStatementAnalysisFieldCode,
  type ManagerialStatementAnalysisYear,
  managerialStatementAnalysisField,
  managerialStatementAnalysisFieldRange,
  managerialStatementAnalysisItems,
  managerialStatementAnalysisYears,
} from "@erp/core/contracts/managerial-statement-analysis";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ManagerialStatementAnalysisText } from "./managerial-statement-analysis-labels.ts";
import type { ManagerialStatementAnalysisState } from "./use-managerial-statement-analysis.ts";

type Shown = {
  state: ManagerialStatementAnalysisState;
  language: Language;
  t: ManagerialStatementAnalysisText;
};

/** A field's problem; the bounds come from the core. */
function issueText(
  field: ManagerialStatementAnalysisField,
  code: ManagerialStatementAnalysisFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("msa.issue.required");
  if (code === "invalid") return t("msa.issue.invalid");
  const [min, max] = managerialStatementAnalysisFieldRange(field);
  return t("msa.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: ManagerialStatementAnalysisField) => `msa-${field}`;

/** One labelled amount and its problem right below it, read out by `role="alert"`. */
function AmountInput({ field, ...shown }: Shown & { field: ManagerialStatementAnalysisField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="msa-field">
      <label htmlFor={id}>{t(`msa.${field}`)}</label>
      <input
        id={id}
        inputMode="decimal"
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, shown)}
        </span>
      )}
    </div>
  );
}

/** One year's five amounts under the year's heading. */
function YearFields({ year, ...shown }: Shown & { year: ManagerialStatementAnalysisYear }) {
  return (
    <fieldset className="msa-year">
      <legend>{shown.t(`msa.${year}`)}</legend>
      <div className="msa-fields">
        {managerialStatementAnalysisItems.map((item) => {
          const field = managerialStatementAnalysisField(year, item);
          return <AmountInput key={field} {...shown} field={field} />;
        })}
      </div>
    </fieldset>
  );
}

/** FAMA-89 (D1337): the units note, then the prior year's five fields, this year's and MA-41. */
export function ManagerialStatementAnalysisInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card msa-inputs" aria-labelledby="msa-inputs">
      <h3 id="msa-inputs">{t("msa.inputs")}</h3>
      <p className="msa-note">{t("msa.assume.units")}</p>
      {managerialStatementAnalysisYears.map((year) => (
        <YearFields key={year} {...shown} year={year} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("msa.sample")}
        </button>
      </div>
    </section>
  );
}
