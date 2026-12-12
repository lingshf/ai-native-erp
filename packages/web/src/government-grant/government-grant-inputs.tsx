import type {
  GovernmentGrantField,
  GovernmentGrantFieldCode,
} from "@erp/core/contracts/government-grant";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { fields } from "./government-grant-form.ts";
import type { GovernmentGrantKey, GovernmentGrantText } from "./government-grant-labels.ts";
import type { GovernmentGrantState } from "./use-government-grant.ts";

type Shown = { state: GovernmentGrantState; language: Language; t: GovernmentGrantText };

/** Each field's label and, for a plain `out_of_range`, its bounds (D1173 inputs table). */
const fieldText = {
  cost: { label: "gg.cost", bounds: ["0.01", "999999999.99"] },
  residual: { label: "gg.residual", bounds: undefined },
  life: { label: "gg.life", bounds: ["1", "50"] },
  grant: { label: "gg.grant", bounds: ["0.01", "999999999.99"] },
} as const satisfies Record<
  GovernmentGrantField,
  { label: GovernmentGrantKey; bounds: readonly [string, string] | undefined }
>;

/** A filled field's problem; blank fields are never marked, so `required` does not reach here. */
function issueText(
  field: GovernmentGrantField,
  code: GovernmentGrantFieldCode,
  language: Language,
  t: GovernmentGrantText,
) {
  if (code === "grant_exceeds") return t("gg.issue.exceeds");
  if (code === "invalid") return t(field === "life" ? "gg.issue.whole" : "gg.issue.amount");
  const { bounds } = fieldText[field];
  if (!bounds) return t("gg.issue.residual");
  const [min, max] = bounds;
  return t("gg.issue.range", {
    min: decimalText(min, language),
    max: decimalText(max, language),
  });
}

export const fieldId = (field: GovernmentGrantField) => `gg-${field}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ field, state, language, t }: Shown & { field: GovernmentGrantField }) {
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="gg-field">
      <label htmlFor={id}>{t(fieldText[field].label)}</label>
      <input
        id={id}
        inputMode={field === "life" ? "numeric" : "decimal"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.input[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, language, t)}
        </span>
      )}
    </div>
  );
}

/** FAMA-52 (D1173): the fixed assumptions, the four inputs in order and FA-26. */
export function GovernmentGrantInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card gg-inputs" aria-labelledby="gg-inputs">
      <h3 id="gg-inputs">{t("gg.inputs")}</h3>
      <ul className="gg-note gg-assumptions">
        <li>{t("gg.assume.asset")}</li>
        <li>{t("gg.assume.methods")}</li>
        <li>{t("gg.assume.rounding")}</li>
      </ul>
      <div className="gg-fields">
        {fields.map((field) => (
          <NumberInput key={field} field={field} {...shown} />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("gg.sample")}
        </button>
      </div>
    </section>
  );
}
