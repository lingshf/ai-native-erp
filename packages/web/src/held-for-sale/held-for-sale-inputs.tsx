import type { HeldForSaleField, HeldForSaleFieldCode } from "@erp/core/contracts/held-for-sale";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { HeldForSaleKey, HeldForSaleText } from "./held-for-sale-labels.ts";
import type { HeldForSaleState } from "./use-held-for-sale.ts";

type Shown = { state: HeldForSaleState; language: Language; t: HeldForSaleText };

const MAX = "999999999.99";

/** The three input groups in Tab order (D1256 page). */
const groups = [
  ["hfs.group.before", ["cost", "accumulatedDepreciation", "priorImpairment"]],
  ["hfs.group.classification", ["classificationFairValue", "classificationCostsToSell"]],
  ["hfs.group.closing", ["closingFairValue", "closingCostsToSell"]],
] as const satisfies readonly (readonly [HeldForSaleKey, readonly HeldForSaleField[]])[];

/** A field's problem; the cost alone must be positive (D1256 inputs table). */
function issueText(field: HeldForSaleField, code: HeldForSaleFieldCode, { language, t }: Shown) {
  if (code === "required") return t("hfs.issue.required");
  if (code === "invalid") return t("hfs.issue.invalid");
  const min = field === "cost" ? "0.01" : "0";
  return t("hfs.issue.range", { min: decimalText(min, language), max: decimalText(MAX, language) });
}

export const fieldId = (field: HeldForSaleField) => `hfs-${field}`;

/** One labelled input and its problem right below it, read out by `role="alert"`. */
function FieldInput({ field, ...shown }: Shown & { field: HeldForSaleField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="hfs-field">
      <label htmlFor={id}>{t(`hfs.${field}`)}</label>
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

/** FAMA-64 (D1256): the fixed notes, then the three groups of inputs in Tab order and FA-33. */
export function HeldForSaleInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card hfs-inputs" aria-labelledby="hfs-inputs">
      <h3 id="hfs-inputs">{t("hfs.inputs")}</h3>
      <ul className="hfs-note hfs-assumptions">
        <li>{t("hfs.assume.scope")}</li>
        <li>{t("hfs.assume.depreciation")}</li>
        <li>{t("hfs.assume.prior")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="hfs-group">
          <legend>{t(legend)}</legend>
          <div className="hfs-fields">
            {fields.map((field) => (
              <FieldInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("hfs.sample")}
        </button>
      </div>
    </section>
  );
}
