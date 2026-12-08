import {
  type TransferPricingField,
  type TransferPricingFieldCode,
  transferPricingLimit,
} from "@erp/core/contracts/transfer-pricing";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { TransferPricingText } from "./transfer-pricing-labels.ts";
import type { TransferPricingState } from "./use-transfer-pricing.ts";

type Props = { state: TransferPricingState; t: TransferPricingText; language: Language };

/** D1017's two input groups: the selling division's six fields, then the buyer's outside price. */
const blocks = [
  {
    key: "seller",
    fields: [
      "quantity",
      "idleCapacity",
      "marketPrice",
      "variableCost",
      "fixedCostPerUnit",
      "markupRate",
    ],
  },
  { key: "buyer", fields: ["buyerOutsidePrice"] },
] as const satisfies readonly { key: string; fields: readonly TransferPricingField[] }[];

/** Fields that may be 0, whose "too small" can only mean a minus sign. */
const zeroAllowed: ReadonlySet<TransferPricingField> = new Set([
  "idleCapacity",
  "variableCost",
  "fixedCostPerUnit",
  "markupRate",
]);

/** The message for a field's problem, with the field's own limit. */
function issueText(
  { t, language }: Omit<Props, "state">,
  field: TransferPricingField,
  code: TransferPricingFieldCode,
) {
  if (code === "too_large")
    return t("transfer.issue.too_large", {
      limit: decimalText(transferPricingLimit(field), language),
    });
  if (code === "too_small" && zeroAllowed.has(field)) return t("transfer.issue.too_small_zero");
  return t(`transfer.issue.${code}`);
}

const integerFields: ReadonlySet<TransferPricingField> = new Set(["quantity", "idleCapacity"]);

/** One labelled input with its basis, and its problem right below it, read out by `role="alert"`. */
function Field({ field, state, t, language }: Props & { field: TransferPricingField }) {
  const id = `transfer-${field}`;
  const hintId = `${id}-hint`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`transfer.field.${field}`);
  return (
    <div className="transfer-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode={integerFields.has(field) ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${hintId} ${issueId}` : hintId}
        value={state.inputs[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      <span id={hintId} className="transfer-note transfer-hint">
        {t(`transfer.hint.${field}`)}
      </span>
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {issueText({ t, language }, field, code)}
        </span>
      )}
    </div>
  );
}

/** The seven fields in two groups under the page's assumptions, and the MA-14 sample button. */
export function TransferPricingInputs(props: Props) {
  const { state, t } = props;
  return (
    <section className="card transfer-inputs" aria-labelledby="transfer-inputs">
      <h3 id="transfer-inputs">{t("transfer.inputs")}</h3>
      <p className="transfer-note">{t("transfer.assumptions")}</p>
      <div className="transfer-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className="transfer-block">
            <legend>{t(`transfer.block.${key}`)}</legend>
            {fields.map((field) => (
              <Field key={field} field={field} {...props} />
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("transfer.sample")}
        </button>
      </div>
    </section>
  );
}
