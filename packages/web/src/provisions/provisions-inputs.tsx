import { provisionModes } from "@erp/core/contracts/provisions";
import type { Language } from "../ui/labels.ts";
import { type FieldKind, NumberInput } from "./provisions-field.tsx";
import type { FormField } from "./provisions-form.ts";
import type { ProvisionsKey, ProvisionsText } from "./provisions-labels.ts";
import { OutcomeRows } from "./provisions-outcomes.tsx";
import type { ProvisionsState } from "./use-provisions.ts";

type Shown = { state: ProvisionsState; language: Language; t: ProvisionsText };
type FieldSpec = {
  readonly field: FormField;
  readonly kind: FieldKind;
  readonly label: ProvisionsKey;
};

const rangeFields = [
  { field: "low", kind: "amount", label: "prov.low" },
  { field: "high", kind: "amount", label: "prov.high" },
] as const satisfies readonly FieldSpec[];

/** Every mode's fields in form order: the likelihood, discounting, then the reimbursement. */
const commonFields = [
  { field: "likelihood", kind: "percent", label: "prov.likelihood" },
  { field: "years", kind: "years", label: "prov.years" },
  { field: "rate", kind: "percent", label: "prov.rate" },
  { field: "reimbursement", kind: "amount", label: "prov.reimbursement" },
  { field: "reimbursementCertainty", kind: "percent", label: "prov.reimbursementCertainty" },
] as const satisfies readonly FieldSpec[];

/** Labelled number inputs for the fields of the form itself (not of a row). */
function Fields({ fields, state, language, t }: Shown & { fields: readonly FieldSpec[] }) {
  return (
    <div className="prov-fields">
      {fields.map(({ field, kind, label }) => (
        <NumberInput
          key={field}
          id={`prov-${field}`}
          label={t(label)}
          kind={kind}
          value={state.form[field]}
          code={state.issues.get(field)}
          language={language}
          t={t}
          onChange={(value) => state.setField(field, value)}
        />
      ))}
    </div>
  );
}

/** The measurement basis; its note says what the rows or the range mean in it. */
function ModeSelect({ state, t }: Omit<Shown, "language">) {
  const { mode } = state.form;
  return (
    <div className="prov-field">
      <label htmlFor="prov-mode">{t("prov.mode")}</label>
      <select
        id="prov-mode"
        value={mode}
        aria-describedby="prov-mode-note"
        onChange={(event) => state.setMode(event.target.value as typeof mode)}
      >
        {provisionModes.map((option) => (
          <option key={option} value={option}>
            {t(`prov.mode.${option}`)}
          </option>
        ))}
      </select>
      <p id="prov-mode-note" className="prov-note">
        {t(`prov.modeNote.${mode}`)}
      </p>
    </div>
  );
}

/**
 * FAMA-48 (D1141): the teaching assumption, the basis, then either the outcome rows or the
 * range — only the current mode's controls are rendered, so none is hidden yet focusable — then
 * the likelihood, discounting and reimbursement, and FA-24.
 */
export function ProvisionsInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card prov-inputs" aria-labelledby="prov-inputs">
      <h3 id="prov-inputs">{t("prov.inputs")}</h3>
      <p className="prov-note">{t("prov.assumption")}</p>
      <ModeSelect state={state} t={t} />
      {state.form.mode === "range" ? (
        <section className="prov-group" aria-labelledby="prov-range">
          <h4 id="prov-range">{t("prov.range")}</h4>
          <Fields fields={rangeFields} {...shown} />
        </section>
      ) : (
        <OutcomeRows {...shown} />
      )}
      <Fields fields={commonFields} {...shown} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("prov.sample")}
        </button>
      </div>
    </section>
  );
}
