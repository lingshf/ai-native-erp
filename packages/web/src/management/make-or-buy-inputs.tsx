import {
  isMakeOrBuyUnitsField,
  type MakeOrBuyField,
  type MakeOrBuyIssueCode,
} from "@erp/core/contracts/make-or-buy";
import type { MakeOrBuyKey, MakeOrBuyText } from "./make-or-buy-labels.ts";
import type { MakeOrBuyState } from "./use-make-or-buy.ts";

type Props = { state: MakeOrBuyState; t: MakeOrBuyText };

/** The three input blocks of D959's page: the cost of making, buying, then the idle capacity. */
const blocks = [
  {
    key: "make",
    fields: [
      "requiredUnits",
      "directMaterials",
      "directLabor",
      "variableOverhead",
      "avoidableFixedCost",
      "allocatedFixedCost",
    ],
  },
  { key: "buy", fields: ["purchasePrice"] },
  { key: "idle", fields: ["idleCapacityIncome"] },
] as const satisfies readonly { key: string; fields: readonly MakeOrBuyField[] }[];

/** The message for a field's problem; "too large" names the bound of units or of amounts. */
function issueKey(field: MakeOrBuyField, code: MakeOrBuyIssueCode): MakeOrBuyKey {
  if (code !== "too_large") return `makeOrBuy.issue.${code}`;
  return isMakeOrBuyUnitsField(field)
    ? "makeOrBuy.issue.too_large.units"
    : "makeOrBuy.issue.too_large.amount";
}

/** One labelled input with its problem right below it, read out by `role="alert"` (D959 AC3). */
function Field({ field, state, t }: Props & { field: MakeOrBuyField }) {
  const id = `make-or-buy-${field}`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`makeOrBuy.field.${field}`);
  return (
    <div className="make-or-buy-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode={isMakeOrBuyUnitsField(field) ? "numeric" : "decimal"}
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

/** The eight fields in three blocks under the page's assumptions, and the MA-10 sample button. */
export function MakeOrBuyInputs({ state, t }: Props) {
  return (
    <section className="card make-or-buy-inputs" aria-labelledby="make-or-buy-inputs">
      <h3 id="make-or-buy-inputs">{t("makeOrBuy.inputs")}</h3>
      <p className="make-or-buy-note">{t("makeOrBuy.assumptions")}</p>
      <div className="make-or-buy-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className={`make-or-buy-block make-or-buy-block-${key}`}>
            <legend>{t(`makeOrBuy.block.${key}`)}</legend>
            {fields.map((field) => (
              <Field key={field} field={field} state={state} t={t} />
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("makeOrBuy.sample")}
        </button>
      </div>
    </section>
  );
}
