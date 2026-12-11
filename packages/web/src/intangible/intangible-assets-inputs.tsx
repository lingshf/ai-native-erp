import type { IntangibleAssetField } from "@erp/core/contracts/intangible-asset";
import type { Language } from "../ui/labels.ts";
import { IntangibleInput, issueText } from "./intangible-assets-field.tsx";
import type { IntangibleText } from "./intangible-assets-labels.ts";
import type { IntangibleAssetsState, IntangibleTextField } from "./use-intangible-assets.ts";

type Shown = { state: IntangibleAssetsState; language: Language; t: IntangibleText };
type NumberField = Exclude<IntangibleTextField, "name">;

/** The core reports the test year's problem as `impairmentYear`; every other field keeps its name. */
const issueField = (field: NumberField): IntangibleAssetField =>
  field === "testYear" ? "impairmentYear" : field;

/** One numeric field of the form, with the core's problem for it. */
function Field({ field, state, language, t }: Shown & { field: NumberField }) {
  const core = issueField(field);
  return (
    <IntangibleInput
      id={`intangible-${field}`}
      label={t(`intangible.field.${field}`)}
      field={core}
      value={state.form[field]}
      code={state.issues.get(core)}
      language={language}
      t={t}
      onChange={(value) => state.setField(field, value)}
    />
  );
}

/** The optional year-end test: its tick, then its year and recoverable amount once ticked. */
function ImpairmentTest({ state, language, t }: Shown) {
  const code = state.issues.get("impairment");
  const shown = { state, language, t };
  return (
    <fieldset className="intangible-row">
      <legend className="intangible-check">
        <label>
          <input
            type="checkbox"
            checked={state.form.tested}
            aria-invalid={code ? true : undefined}
            aria-describedby={code ? "intangible-tested-issue" : undefined}
            onChange={(event) => state.setTested(event.target.checked)}
          />{" "}
          {t("intangible.field.tested")}
        </label>
        {code && (
          <span id="intangible-tested-issue" className="ui-error-text" role="alert">
            {issueText(code, "impairment", language, t)}
          </span>
        )}
      </legend>
      {state.form.tested && (
        <>
          <Field field="testYear" {...shown} />
          <Field field="recoverable" {...shown} />
        </>
      )}
    </fieldset>
  );
}

const spending = ["research", "developmentExpensed", "developmentCapitalised"] as const;

/** FAMA-43 (D1129): the project name (page only), the spending, life, month, test and FA-22. */
export function IntangibleAssetsInputsCard({ state, language, t }: Shown) {
  const shown = { state, language, t };
  return (
    <section className="card intangible-inputs" aria-labelledby="intangible-inputs">
      <h3 id="intangible-inputs">{t("intangible.inputs")}</h3>
      <p className="intangible-note">{t("intangible.scopeNote")}</p>
      <div className="intangible-row">
        <div className="intangible-field">
          <label htmlFor="intangible-name">{t("intangible.field.name")}</label>
          <input
            id="intangible-name"
            maxLength={20}
            value={state.form.name}
            onChange={(event) => state.setField("name", event.target.value)}
          />
        </div>
        {spending.map((field) => (
          <Field key={field} field={field} {...shown} />
        ))}
        <Field field="lifeYears" {...shown} />
        <Field field="startMonth" {...shown} />
      </div>
      <ImpairmentTest {...shown} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("intangible.sample")}
        </button>
      </div>
    </section>
  );
}
