import type {
  SubsequentEventsField,
  SubsequentEventsFieldCode,
} from "@erp/core/contracts/subsequent-events";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SubsequentEventsKey, SubsequentEventsText } from "./subsequent-events-labels.ts";
import type { SubsequentEventsState } from "./use-subsequent-events.ts";

type Shown = { state: SubsequentEventsState; language: Language; t: SubsequentEventsText };
type NumberField = Exclude<SubsequentEventsField, "conditionExisted">;

const MAX_AMOUNT = "999999999.99";
const MAX_RATE = "100.00";

/** The two input groups in Tab order (D1261 page); E comes first. */
const groups = [
  ["sev.group.reportingDate", ["conditionExisted", "recognisedProvision"]],
  ["sev.group.subsequent", ["settlement", "taxRate", "reserveRate"]],
] as const satisfies readonly (readonly [SubsequentEventsKey, readonly SubsequentEventsField[]])[];

const isRate = (field: NumberField) => field === "taxRate" || field === "reserveRate";

/** A number field's problem; amounts run to 999,999,999.99 and rates to 100.00. */
function issueText(field: NumberField, code: SubsequentEventsFieldCode, { language, t }: Shown) {
  if (code === "required") return t("sev.issue.required");
  if (code === "invalid") return t("sev.issue.invalid");
  const max = isRate(field) ? MAX_RATE : MAX_AMOUNT;
  return t("sev.issue.range", { min: "0", max: decimalText(max, language) });
}

export const fieldId = (field: SubsequentEventsField) => `sev-${field}`;

/** The problem right below its field, read out by `role="alert"`. */
function Issue({ id, text }: { id: string; text: string }) {
  return (
    <span id={`${id}-issue`} className="ui-error-text" role="alert">
      {text}
    </span>
  );
}

/** E: a native select with an unchosen first option, so the keyboard can choose (rule 24). */
function ConditionSelect({ state, t }: Shown) {
  const id = fieldId("conditionExisted");
  const code = state.issues.get("conditionExisted");
  return (
    <div className="sev-field">
      <label htmlFor={id}>{t("sev.conditionExisted")}</label>
      <select
        id={id}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form.conditionExisted}
        onChange={(event) => state.set("conditionExisted", event.target.value)}
      >
        <option value="">{t("sev.condition.choose")}</option>
        <option value="yes">{t("sev.condition.yes")}</option>
        <option value="no">{t("sev.condition.no")}</option>
      </select>
      {code && <Issue id={id} text={t("sev.issue.condition")} />}
    </div>
  );
}

/** One labelled number input and its problem. */
function NumberInput({ field, ...shown }: Shown & { field: NumberField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="sev-field">
      <label htmlFor={id}>{t(`sev.${field}`)}</label>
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

/** FAMA-66 (D1261): the notes on the inputs, then the two groups in Tab order and FA-34. */
export function SubsequentEventsInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card sev-inputs" aria-labelledby="sev-inputs">
      <h3 id="sev-inputs">{t("sev.inputs")}</h3>
      <ul className="sev-note sev-assumptions">
        <li>{t("sev.assume.lawsuit")}</li>
        <li>{t("sev.assume.tax")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="sev-group">
          <legend>{t(legend)}</legend>
          <div className="sev-fields">
            {fields.map((field) =>
              field === "conditionExisted" ? (
                <ConditionSelect key={field} {...shown} />
              ) : (
                <NumberInput key={field} {...shown} field={field} />
              ),
            )}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("sev.sample")}
        </button>
      </div>
    </section>
  );
}
