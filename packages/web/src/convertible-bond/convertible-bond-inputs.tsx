import {
  type ConvertibleBondField,
  type ConvertibleBondFieldCode,
  convertibleBondFieldRange,
  convertibleBondFieldWhole,
  convertibleBondFields,
} from "@erp/core/contracts/convertible-bond";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ConvertibleBondText } from "./convertible-bond-labels.ts";
import type { ConvertibleBondState } from "./use-convertible-bond.ts";

type Shown = { state: ConvertibleBondState; language: Language; t: ConvertibleBondText };

/** A field's problem; the bounds come from the core. */
function issueText(field: ConvertibleBondField, code: ConvertibleBondFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("cvb.issue.required");
  if (code === "invalid")
    return t(convertibleBondFieldWhole(field) ? "cvb.issue.whole" : "cvb.issue.invalid");
  const [min, max] = convertibleBondFieldRange(field);
  return t("cvb.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: ConvertibleBondField) => `cvb-${field}`;

/**
 * One labelled input and its problem right below it, read out by `role="alert"`. The term, the
 * conversion ratio and the call year take a numeric keyboard, the other nine a decimal one.
 */
function NumberInput({ field, ...shown }: Shown & { field: ConvertibleBondField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="cvb-field">
      <label htmlFor={id}>{t(`cvb.${field}`)}</label>
      <input
        id={id}
        inputMode={convertibleBondFieldWhole(field) ? "numeric" : "decimal"}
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

/** FAMA-85 (D1327): the scope notes, then the twelve fields in Tab order and MA-39. */
export function ConvertibleBondInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card cvb-inputs" aria-labelledby="cvb-inputs">
      <h3 id="cvb-inputs">{t("cvb.inputs")}</h3>
      <ul className="cvb-note cvb-assumptions">
        <li>{t("cvb.assume.scope")}</li>
        <li>{t("cvb.assume.units")}</li>
      </ul>
      <div className="cvb-fields">
        {convertibleBondFields.map((field) => (
          <NumberInput key={field} {...shown} field={field} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("cvb.sample")}
        </button>
      </div>
    </section>
  );
}
