import type {
  ErrorCorrectionField,
  ErrorCorrectionFieldCode,
} from "@erp/core/contracts/error-correction";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ErrorCorrectionKey, ErrorCorrectionText } from "./error-correction-labels.ts";
import type { ErrorCorrectionState } from "./use-error-correction.ts";

type Shown = { state: ErrorCorrectionState; language: Language; t: ErrorCorrectionText };
type NumberField = Exclude<ErrorCorrectionField, "material">;

const MAX_AMOUNT = "999999999.99";
const MAX_RATE = "100.00";

/** The two input groups in Tab order (D1263 page); the materiality comes first. */
const groups = [
  ["erc.group.error", ["material", "recordedExpense", "correctExpense"]],
  ["erc.group.rates", ["taxRate", "reserveRate"]],
] as const satisfies readonly (readonly [ErrorCorrectionKey, readonly ErrorCorrectionField[]])[];

const isRate = (field: NumberField) => field === "taxRate" || field === "reserveRate";

/** A number field's problem; amounts run to 999,999,999.99 and rates to 100.00. */
function issueText(field: NumberField, code: ErrorCorrectionFieldCode, { language, t }: Shown) {
  if (code === "required") return t("erc.issue.required");
  if (code === "invalid") return t("erc.issue.invalid");
  const max = isRate(field) ? MAX_RATE : MAX_AMOUNT;
  return t("erc.issue.range", { min: "0", max: decimalText(max, language) });
}

export const fieldId = (field: ErrorCorrectionField) => `erc-${field}`;

/** The problem right below its field, read out by `role="alert"`. */
function Issue({ id, text }: { id: string; text: string }) {
  return (
    <span id={`${id}-issue`} className="ui-error-text" role="alert">
      {text}
    </span>
  );
}

/** The materiality: a native select with an unchosen first option, so the keyboard can choose (rule 24). */
function MaterialSelect({ state, t }: Shown) {
  const id = fieldId("material");
  const code = state.issues.get("material");
  return (
    <div className="erc-field">
      <label htmlFor={id}>{t("erc.material")}</label>
      <select
        id={id}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form.material}
        onChange={(event) => state.set("material", event.target.value)}
      >
        <option value="">{t("erc.material.choose")}</option>
        <option value="yes">{t("erc.material.yes")}</option>
        <option value="no">{t("erc.material.no")}</option>
      </select>
      {code && <Issue id={id} text={t("erc.issue.material")} />}
    </div>
  );
}

/** One labelled number input and its problem. */
function NumberInput({ field, ...shown }: Shown & { field: NumberField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="erc-field">
      <label htmlFor={id}>{t(`erc.${field}`)}</label>
      <input
        id={id}
        inputMode="decimal"
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && <Issue id={id} text={issueText(field, code, shown)} />}
    </div>
  );
}

/** FAMA-67 (D1263): the notes on the inputs, then the two groups in Tab order and FA-35. */
export function ErrorCorrectionInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card erc-inputs" aria-labelledby="erc-inputs">
      <h3 id="erc-inputs">{t("erc.inputs")}</h3>
      <ul className="erc-note erc-assumptions">
        <li>{t("erc.assume.error")}</li>
        <li>{t("erc.assume.tax")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="erc-group">
          <legend>{t(legend)}</legend>
          <div className="erc-fields">
            {fields.map((field) =>
              field === "material" ? (
                <MaterialSelect key={field} {...shown} />
              ) : (
                <NumberInput key={field} {...shown} field={field} />
              ),
            )}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("erc.sample")}
        </button>
      </div>
    </section>
  );
}
