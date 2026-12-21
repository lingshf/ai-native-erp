import {
  type InvestmentCenterField,
  type InvestmentCenterIssueCode,
  isInvestmentCenterSignedField,
} from "@erp/core/contracts/investment-center";
import type { InvestmentCenterKey, InvestmentCenterText } from "./investment-center-labels.ts";
import type { InvestmentCenterState } from "./use-investment-center.ts";

type Props = { state: InvestmentCenterState; t: InvestmentCenterText };

/** D1007's two input groups: the centre as it is, then the proposed project, which may be empty. */
const blocks = [
  { key: "centre", fields: ["sales", "operatingIncome", "averageAssets", "requiredRate"] },
  { key: "project", fields: ["projectInvestment", "projectIncome"] },
] as const satisfies readonly { key: string; fields: readonly InvestmentCenterField[] }[];

type Kind = "signed" | "percent";
const kinds: Partial<Record<InvestmentCenterField, Kind>> = { requiredRate: "percent" };
/** The issue keys that differ by the kind of field; any other code names its own message. */
const kindMessages = {
  signed: { too_small: "center.issue.too_small_signed" },
  percent: {
    invalid_decimal: "center.issue.invalid_percent",
    too_large: "center.issue.too_large_percent",
    too_small: "center.issue.too_small_percent",
  },
} as const satisfies Record<Kind, Partial<Record<InvestmentCenterIssueCode, InvestmentCenterKey>>>;

/** The message for a field's problem, worded for the kind of field it is. */
function issueKey(field: InvestmentCenterField, code: InvestmentCenterIssueCode) {
  const kind = isInvestmentCenterSignedField(field) ? "signed" : kinds[field];
  const byKind: Partial<Record<InvestmentCenterIssueCode, InvestmentCenterKey>> = kind
    ? kindMessages[kind]
    : {};
  return byKind[code] ?? (`center.issue.${code}` as const);
}

/** One labelled input with its basis, and its problem right below it, read out by `role="alert"`. */
function Field({ field, state, t }: Props & { field: InvestmentCenterField }) {
  const id = `investment-${field}`;
  const hintId = `${id}-hint`;
  const issueId = `${id}-issue`;
  const code = state.issues.get(field);
  const label = t(`center.field.${field}`);
  const optional = field === "projectInvestment" || field === "projectIncome";
  return (
    <div className="investment-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={label}
        inputMode={isInvestmentCenterSignedField(field) ? "text" : "decimal"}
        required={!optional}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${hintId} ${issueId}` : hintId}
        value={state.inputs[field]}
        onChange={(event) => state.setField(field, event.target.value)}
      />
      <span id={hintId} className="investment-note investment-hint">
        {t(`center.hint.${field}`)}
      </span>
      {code && (
        <span id={issueId} className="ui-error-text" role="alert">
          {t(issueKey(field, code))}
        </span>
      )}
    </div>
  );
}

/** The six fields in two groups under the page's assumptions, and the MA-13 sample button. */
export function InvestmentCenterInputs({ state, t }: Props) {
  return (
    <section className="card investment-inputs" aria-labelledby="investment-inputs">
      <h3 id="investment-inputs">{t("center.inputs")}</h3>
      <p className="investment-note">{t("center.assumptions")}</p>
      <div className="investment-blocks">
        {blocks.map(({ key, fields }) => (
          <fieldset key={key} className="investment-block">
            <legend>{t(`center.block.${key}`)}</legend>
            {fields.map((field) => (
              <Field key={field} field={field} state={state} t={t} />
            ))}
          </fieldset>
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("center.sample")}
        </button>
      </div>
    </section>
  );
}
