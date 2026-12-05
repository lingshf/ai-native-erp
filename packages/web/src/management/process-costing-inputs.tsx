import type { ProcessCostingField } from "@erp/core/contracts/process-costing";
import type { ProcessCostingText } from "./process-costing-labels.ts";
import type { ProcessCostingState } from "./use-process-costing.ts";

type Props = { state: ProcessCostingState; t: ProcessCostingText };

/** The three input blocks of D937's page, each with its one-line note and its fields in order. */
const blocks = [
  {
    key: "opening",
    fields: ["openingUnits", "openingCompletion", "openingMaterials", "openingConversion"],
  },
  { key: "production", fields: ["unitsStarted", "unitsCompleted", "endingCompletion"] },
  { key: "costs", fields: ["currentMaterials", "currentConversion"] },
] as const satisfies readonly { key: string; fields: readonly ProcessCostingField[] }[];

/** One labelled input with its problem right below it, read out by `role="alert"` (D937 AC3). */
function Field({ field, state, t }: Props & { field: ProcessCostingField }) {
  const id = `process-costing-${field}`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`processCosting.field.${field}`);
  return (
    <div className="process-costing-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode="decimal"
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? issueId : undefined}
        value={state.inputs[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(`processCosting.issue.${code}`)}
        </span>
      )}
    </div>
  );
}

/** Zero equivalent units is a problem of the inputs together, said once below the blocks. */
function WholeIssues({ state, t }: Props) {
  if (state.wholeIssues.length === 0) return null;
  return (
    <div className="process-costing-whole" role="alert">
      {state.wholeIssues.map(({ code, cost }) => (
        <p key={`${code} ${cost}`} className="ui-error-text">
          {t(`processCosting.issue.${code}`, {
            cost: cost ? t(`processCosting.cost.${cost}`) : "",
          })}
        </p>
      ))}
    </div>
  );
}

/** The nine fields in three blocks, the ending units they imply and the MA-8 sample button. */
export function ProcessCostingInputs({ state, t }: Props) {
  return (
    <section className="card process-costing-inputs" aria-labelledby="process-costing-inputs">
      <h3 id="process-costing-inputs">{t("processCosting.inputs")}</h3>
      <p className="process-costing-note">{t("processCosting.assumptions")}</p>
      <div className="process-costing-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className="process-costing-block">
            <legend>{t(`processCosting.block.${key}`)}</legend>
            <p className="process-costing-note">{t(`processCosting.block.${key}Note`)}</p>
            {fields.map((field) => (
              <Field key={field} field={field} state={state} t={t} />
            ))}
          </fieldset>
        ))}
      </div>
      <WholeIssues state={state} t={t} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("processCosting.sample")}
        </button>
      </div>
    </section>
  );
}
