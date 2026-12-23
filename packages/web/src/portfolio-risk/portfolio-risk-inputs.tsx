import {
  type PortfolioRiskField,
  type PortfolioRiskFieldCode,
  portfolioRiskFieldRange,
  portfolioRiskFieldSigned,
  portfolioRiskFields,
} from "@erp/core/contracts/portfolio-risk";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { PortfolioRiskText } from "./portfolio-risk-labels.ts";
import type { PortfolioRiskState } from "./use-portfolio-risk.ts";

type Shown = { state: PortfolioRiskState; language: Language; t: PortfolioRiskText };

/** A field's problem; the bounds come from the core. */
function issueText(field: PortfolioRiskField, code: PortfolioRiskFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("ptf.issue.required");
  if (code === "invalid") return t("ptf.issue.invalid");
  const [min, max] = portfolioRiskFieldRange(field);
  return t("ptf.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: PortfolioRiskField) => `ptf-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The signed
 * correlation takes a text keyboard so phones offer a minus sign (D1280 ①, B25); the five
 * percentages a decimal one.
 */
function NumberInput({ field, ...shown }: Shown & { field: PortfolioRiskField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ptf-field">
      <label htmlFor={id}>{t(`ptf.${field}`)}</label>
      <input
        id={id}
        inputMode={portfolioRiskFieldSigned(field) ? "text" : "decimal"}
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

/** FAMA-83 (D1322): the scope notes, then the six fields in Tab order and MA-38. */
export function PortfolioRiskInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ptf-inputs" aria-labelledby="ptf-inputs">
      <h3 id="ptf-inputs">{t("ptf.inputs")}</h3>
      <ul className="ptf-note ptf-assumptions">
        <li>{t("ptf.assume.scope")}</li>
        <li>{t("ptf.assume.units")}</li>
      </ul>
      <div className="ptf-fields">
        {portfolioRiskFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ptf.sample")}
        </button>
      </div>
    </section>
  );
}
