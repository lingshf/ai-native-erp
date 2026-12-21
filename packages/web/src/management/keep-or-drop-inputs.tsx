import {
  isKeepOrDropSignedField,
  type KeepOrDropField,
  type KeepOrDropIssueCode,
} from "@erp/core/contracts/keep-or-drop";
import type { KeepOrDropKey, KeepOrDropText } from "./keep-or-drop-labels.ts";
import type { KeepOrDropState } from "./use-keep-or-drop.ts";

type Props = { state: KeepOrDropState; t: KeepOrDropText };

/** The three input blocks of D980's page: the product, the freed capacity, the other products. */
const blocks = [
  {
    key: "product",
    fields: ["revenue", "variableCost", "avoidableFixedCost", "allocatedFixedCost"],
  },
  { key: "alternative", fields: ["alternativeIncome"] },
  { key: "others", fields: ["otherProductsProfit"] },
] as const satisfies readonly { key: string; fields: readonly KeepOrDropField[] }[];

/** The message for a field's problem; the one signed field may be negative, so says so. */
function issueKey(field: KeepOrDropField, code: KeepOrDropIssueCode): KeepOrDropKey {
  if (code === "invalid_decimal" && isKeepOrDropSignedField(field))
    return "keepOrDrop.issue.invalid_signed";
  return `keepOrDrop.issue.${code}`;
}

/** One labelled input with its problem right below it, read out by `role="alert"` (D980 AC3). */
function Field({ field, state, t }: Props & { field: KeepOrDropField }) {
  const id = `keep-or-drop-${field}`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`keepOrDrop.field.${field}`);
  return (
    <div className="keep-or-drop-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode={isKeepOrDropSignedField(field) ? "text" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={state.inputs[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(issueKey(field, code))}
        </span>
      )}
    </div>
  );
}

/** The six fields in three blocks under the page's assumptions, and the MA-11 sample button. */
export function KeepOrDropInputs({ state, t }: Props) {
  return (
    <section className="card keep-or-drop-inputs" aria-labelledby="keep-or-drop-inputs">
      <h3 id="keep-or-drop-inputs">{t("keepOrDrop.inputs")}</h3>
      <p className="keep-or-drop-note">{t("keepOrDrop.assumptions")}</p>
      <div className="keep-or-drop-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className={`keep-or-drop-block keep-or-drop-block-${key}`}>
            <legend>{t(`keepOrDrop.block.${key}`)}</legend>
            {fields.map((field) => (
              <Field key={field} field={field} state={state} t={t} />
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("keepOrDrop.sample")}
        </button>
      </div>
    </section>
  );
}
