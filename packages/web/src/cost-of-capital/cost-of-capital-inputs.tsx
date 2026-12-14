import type {
  CostOfCapitalField,
  CostOfCapitalFieldCode,
} from "@erp/core/contracts/cost-of-capital";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { fieldGroups } from "./cost-of-capital-form.ts";
import type { CostOfCapitalKey, CostOfCapitalText } from "./cost-of-capital-labels.ts";
import type { CostOfCapitalState } from "./use-cost-of-capital.ts";

type Shown = { state: CostOfCapitalState; language: Language; t: CostOfCapitalText };
type Rule = { label: CostOfCapitalKey; bounds: readonly [string, string] };

/** Each field's label and bounds, in Tab order (D1195 inputs table). */
const fieldRule = {
  riskFree: { label: "coc.riskFree", bounds: ["0.00", "20.00"] },
  beta: { label: "coc.beta", bounds: ["0.00", "5.00"] },
  marketReturn: { label: "coc.marketReturn", bounds: ["0.00", "40.00"] },
  dividend: { label: "coc.dividend", bounds: ["0.01", "9999.99"] },
  price: { label: "coc.price", bounds: ["0.01", "99999.99"] },
  growth: { label: "coc.growth", bounds: ["0.00", "20.00"] },
  debtRate: { label: "coc.debtRate", bounds: ["0.00", "30.00"] },
  taxRate: { label: "coc.taxRate", bounds: ["0.00", "50.00"] },
  debtValue: { label: "coc.debtValue", bounds: ["0.00", "99999999999.99"] },
  equityValue: { label: "coc.equityValue", bounds: ["0.01", "99999999999.99"] },
} as const satisfies Record<CostOfCapitalField, Rule>;

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(
  [min, max]: Rule["bounds"],
  code: CostOfCapitalFieldCode,
  { language, t }: Pick<Shown, "language" | "t">,
) {
  if (code === "required") return t("coc.issue.required");
  if (code === "invalid") return t("coc.issue.invalid");
  if (code === "below_risk_free") return t("coc.issue.belowRiskFree");
  return t("coc.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: CostOfCapitalField) => `coc-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: CostOfCapitalField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const rule = fieldRule[field];
  const code = state.issues.get(field);
  return (
    <div className="coc-field">
      <label htmlFor={id}>{t(rule.label)}</label>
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
          {issueText(rule.bounds, code, shown)}
        </span>
      )}
    </div>
  );
}

const groupTitle = {
  capm: "coc.capm",
  ddm: "coc.ddm",
  debt: "coc.debt",
} as const satisfies Record<keyof typeof fieldGroups, CostOfCapitalKey>;

/** One titled group of inputs. */
function FieldGroup({ group, ...shown }: Shown & { group: keyof typeof fieldGroups }) {
  const titleId = `coc-group-${group}`;
  return (
    <fieldset className="coc-group" aria-labelledby={titleId}>
      <h4 id={titleId}>{shown.t(groupTitle[group])}</h4>
      <div className="coc-fields">
        {fieldGroups[group].map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-56 (D1195): the fixed notes, the three groups of inputs in Tab order and MA-23. */
export function CostOfCapitalInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card coc-inputs" aria-labelledby="coc-inputs">
      <h3 id="coc-inputs">{t("coc.inputs")}</h3>
      <ul className="coc-note coc-assumptions">
        <li>{t("coc.assume.sources")}</li>
        <li>{t("coc.assume.debtRate")}</li>
        <li>{t("coc.assume.dividend")}</li>
        <li>{t("coc.assume.rounding")}</li>
      </ul>
      <FieldGroup {...shown} group="capm" />
      <FieldGroup {...shown} group="ddm" />
      <FieldGroup {...shown} group="debt" />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("coc.sample")}
        </button>
      </div>
    </section>
  );
}
