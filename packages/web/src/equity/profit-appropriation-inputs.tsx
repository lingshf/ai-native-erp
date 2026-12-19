import {
  type ProfitAppropriationField,
  profitAppropriationFieldKind,
  type ProfitAppropriationIssueCode,
} from "@erp/core/contracts/profit-appropriation";
import type {
  ProfitAppropriationKey,
  ProfitAppropriationText,
} from "./profit-appropriation-labels.ts";
import type { ProfitAppropriationState } from "./use-profit-appropriation.ts";

type Props = { state: ProfitAppropriationState; t: ProfitAppropriationText };

/** D994's two input groups: the profit and its distribution, then the surplus reserves. */
const blocks = [
  { key: "profit", fields: ["openingRetained", "netProfit", "dividends"] },
  {
    key: "reserves",
    fields: [
      "statutoryRate",
      "statutoryCapRatio",
      "statutoryReserveBalance",
      "registeredCapital",
      "discretionaryRate",
    ],
  },
] as const satisfies readonly { key: string; fields: readonly ProfitAppropriationField[] }[];

/** The issue keys that differ by the kind of field; any other code names its own message. */
const kindMessages = {
  signedAmount: { invalid_decimal: "appropriation.issue.invalid_signed" },
  amount: {},
  positiveAmount: { too_small: "appropriation.issue.too_small_capital" },
  percent: {
    invalid_decimal: "appropriation.issue.invalid_percent",
    too_large: "appropriation.issue.too_large_percent",
  },
} as const satisfies Record<
  string,
  Partial<Record<ProfitAppropriationIssueCode, ProfitAppropriationKey>>
>;

/** The message for a field's problem, worded for the kind of field it is. */
function issueKey(field: ProfitAppropriationField, code: ProfitAppropriationIssueCode) {
  const byKind: Partial<Record<ProfitAppropriationIssueCode, ProfitAppropriationKey>> =
    kindMessages[profitAppropriationFieldKind(field)];
  return byKind[code] ?? (`appropriation.issue.${code}` as const);
}

/** One labelled input with its basis, and its problem right below it, read out by `role="alert"`. */
function Field({ field, state, t }: Props & { field: ProfitAppropriationField }) {
  const id = `appropriation-${field}`;
  const hintId = `${id}-hint`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`appropriation.field.${field}`);
  return (
    <div className="appropriation-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode={profitAppropriationFieldKind(field) === "signedAmount" ? "text" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${hintId} ${issueId}` : hintId}
        value={state.inputs[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      <span id={hintId} className="appropriation-note appropriation-hint">
        {t(`appropriation.hint.${field}`)}
      </span>
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(issueKey(field, code))}
        </span>
      )}
    </div>
  );
}

/** The eight fields in two groups under the page's assumptions, and the FA-10 sample button. */
export function ProfitAppropriationInputs({ state, t }: Props) {
  return (
    <section className="card appropriation-inputs" aria-labelledby="appropriation-inputs">
      <h3 id="appropriation-inputs">{t("appropriation.inputs")}</h3>
      <p className="appropriation-note">{t("appropriation.assumptions")}</p>
      <p className="appropriation-note">{t("appropriation.ratesNote")}</p>
      <div className="appropriation-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className="appropriation-block">
            <legend>{t(`appropriation.block.${key}`)}</legend>
            {fields.map((field) => (
              <Field key={field} field={field} state={state} t={t} />
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("appropriation.sample")}
        </button>
      </div>
    </section>
  );
}
