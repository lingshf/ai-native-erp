import {
  type EconomicValueAddedField,
  type EconomicValueAddedFieldCode,
  economicValueAddedRanges,
} from "@erp/core/contracts/economic-value-added";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { fieldGroups } from "./economic-value-added-form.ts";
import type {
  EconomicValueAddedKey,
  EconomicValueAddedText,
} from "./economic-value-added-labels.ts";
import type { EconomicValueAddedState } from "./use-economic-value-added.ts";

type Shown = { state: EconomicValueAddedState; language: Language; t: EconomicValueAddedText };
type Rule = { label: EconomicValueAddedKey; bounds: readonly [string, string] };

const AMOUNT = "99999999999.99";
/** Each field's label and bounds, in Tab order (D1213 inputs table). */
const fieldRule = {
  netProfit: { label: "eva.netProfit", bounds: [`-${AMOUNT}`, AMOUNT] },
  interest: { label: "eva.interest", bounds: ["0.00", AMOUNT] },
  rdAdjust: { label: "eva.rdAdjust", bounds: ["0.00", AMOUNT] },
  taxRate: { label: "eva.taxRate", bounds: ["0.00", "50.00"] },
  equity: { label: "eva.equity", bounds: ["0.00", AMOUNT] },
  debt: { label: "eva.debt", bounds: ["0.00", AMOUNT] },
  construction: { label: "eva.construction", bounds: ["0.00", AMOUNT] },
  costRate: { label: "eva.costRate", bounds: ["0.00", "30.00"] },
} as const satisfies Record<EconomicValueAddedField, Rule>;

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(
  [min, max]: Rule["bounds"],
  code: EconomicValueAddedFieldCode,
  { language, t }: Pick<Shown, "language" | "t">,
) {
  if (code === "required") return t("eva.issue.required");
  if (code === "invalid") return t("eva.issue.invalid");
  if (code === "capital_not_positive") return t("eva.issue.capitalNotPositive");
  return t("eva.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: EconomicValueAddedField) => `eva-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, ...shown }: Shown & { field: EconomicValueAddedField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const rule = fieldRule[field];
  const code = state.issues.get(field);
  return (
    <div className="eva-field">
      <label htmlFor={id}>{t(rule.label)}</label>
      <input
        id={id}
        inputMode={economicValueAddedRanges[field][0] < 0n ? "text" : "decimal"}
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
  profit: "eva.profit",
  capital: "eva.capital",
  rate: "eva.rate",
} as const satisfies Record<keyof typeof fieldGroups, EconomicValueAddedKey>;

/** One titled group of inputs. */
function FieldGroup({ group, ...shown }: Shown & { group: keyof typeof fieldGroups }) {
  const titleId = `eva-group-${group}`;
  return (
    <fieldset className="eva-group" aria-labelledby={titleId}>
      <h4 id={titleId}>{shown.t(groupTitle[group])}</h4>
      <div className="eva-fields">
        {fieldGroups[group].map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-57 (D1213): the fixed notes, the three groups of inputs in Tab order and MA-24. */
export function EconomicValueAddedInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card eva-inputs" aria-labelledby="eva-inputs">
      <h3 id="eva-inputs">{t("eva.inputs")}</h3>
      <ul className="eva-note eva-assumptions">
        <li>{t("eva.assume.direct")}</li>
        <li>{t("eva.assume.average")}</li>
        <li>{t("eva.assume.sign")}</li>
        <li>{t("eva.assume.scope")}</li>
      </ul>
      <FieldGroup {...shown} group="profit" />
      <FieldGroup {...shown} group="capital" />
      <FieldGroup {...shown} group="rate" />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("eva.sample")}
        </button>
      </div>
    </section>
  );
}
