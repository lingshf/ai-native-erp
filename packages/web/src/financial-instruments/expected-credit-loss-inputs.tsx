import {
  type DebtInvestmentField,
  debtInvestmentFields,
  debtInvestmentLimits,
} from "@erp/core/contracts/debt-investment";
import {
  ASSESSMENT_MAX_ROWS,
  type ExpectedCreditLossAssessment,
} from "@erp/core/contracts/expected-credit-loss";
import type { Language } from "../ui/labels.ts";
import { ExpectedCreditLossField, type FieldLimits } from "./expected-credit-loss-field.tsx";
import type { ExpectedCreditLossText } from "./expected-credit-loss-labels.ts";
import { type ExpectedCreditLossState, issueKey } from "./use-expected-credit-loss.ts";

type Props = { state: ExpectedCreditLossState; language: Language; t: ExpectedCreditLossText };

const assumptions = ["notImpaired", "coupons", "given", "maturity"] as const;
const stages = ["1", "2", "3"] as const;
const bondLimits = (field: DebtInvestmentField): FieldLimits => ({
  ...debtInvestmentLimits(field),
  whole: field === "periods",
});
/** An expected loss shares FIN-1's transaction-cost range, then its period's carrying amount. */
const lossLimits = bondLimits("transactionCosts");

/** One of FA-15's five bond fields, wired to the state. */
function BondField({ field, state, language, t }: Props & { field: DebtInvestmentField }) {
  return (
    <ExpectedCreditLossField
      id={`expected-credit-loss-${field}`}
      label={t(`expectedCreditLoss.field.${field}`)}
      value={state.inputs[field]}
      code={state.issues.get(field)}
      limits={bondLimits(field)}
      language={language}
      t={t}
      onChange={(value) => state.setField(field, value)}
    />
  );
}

/** Period i + 1's stage, a 1 / 2 / 3 drop-down, and its expected credit loss. */
function AssessmentRow({
  row,
  index,
  state,
  language,
  t,
}: Props & { row: ExpectedCreditLossAssessment; index: number }) {
  const period = index + 1;
  const id = `expected-credit-loss-assessments-${index}`;
  const lossKey = issueKey(["assessments", index, "expectedLoss"]);
  return (
    <div className="expected-credit-loss-row">
      <div className="expected-credit-loss-field">
        <label htmlFor={`${id}-stage`}>{t("expectedCreditLoss.field.stage", { period })}</label>
        <select
          id={`${id}-stage`}
          value={row.stage}
          onChange={(event) => state.setAssessment(index, "stage", event.target.value)}
        >
          {stages.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      </div>
      <ExpectedCreditLossField
        id={`${id}-expectedLoss`}
        label={t("expectedCreditLoss.field.expectedLoss", { period })}
        value={row.expectedLoss}
        code={state.issues.get(lossKey)}
        limits={lossLimits}
        carrying={state.closingGross?.[index]}
        language={language}
        t={t}
        onChange={(value) => state.setAssessment(index, "expectedLoss", value)}
      />
    </div>
  );
}

/** The count's state: n = 1, a count problem, or how many of the most there are. */
function CountNote({ state, t }: Pick<Props, "state" | "t">) {
  const count = state.inputs.assessments.length;
  if (state.inputs.periods === "1")
    return <p className="expected-credit-loss-note">{t("expectedCreditLoss.onePeriod")}</p>;
  if (state.issues.has("assessments"))
    return (
      <p className="ui-error-text" role="alert">
        {t("expectedCreditLoss.issue.count_mismatch", { max: ASSESSMENT_MAX_ROWS })}
      </p>
    );
  return (
    <p className="expected-credit-loss-note">
      {t("expectedCreditLoss.periodCount", { count, max: state.limit })}
    </p>
  );
}

/** The m period-end assessments, added and removed at the tail only, and the E₀ simplification. */
function AssessmentBlock(props: Props) {
  const { state, t } = props;
  const count = state.inputs.assessments.length;
  const full = count >= state.limit;
  return (
    <fieldset className="expected-credit-loss-block expected-credit-loss-assessments">
      <legend>{t("expectedCreditLoss.assessmentBlock")}</legend>
      <ul className="expected-credit-loss-note">
        {stages.map((stage) => (
          <li key={stage}>{t(`expectedCreditLoss.stage.${stage}`)}</li>
        ))}
      </ul>
      <CountNote state={state} t={t} />
      {state.inputs.assessments.map((row, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a row is its period; rows change only at the tail.
        <AssessmentRow key={index} row={row} index={index} {...props} />
      ))}
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={full}
          aria-describedby={full ? "expected-credit-loss-add-blocked" : undefined}
          onClick={state.addPeriod}
        >
          {t("expectedCreditLoss.addPeriod")}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={count <= 1}
          onClick={state.removePeriod}
        >
          {t("expectedCreditLoss.removePeriod")}
        </button>
      </div>
      {full && state.inputs.periods !== "1" && (
        <p id="expected-credit-loss-add-blocked" className="expected-credit-loss-note">
          {t("expectedCreditLoss.addBlocked", { max: state.limit })}
        </p>
      )}
      <p className="expected-credit-loss-note">{t("expectedCreditLoss.openingNote")}</p>
    </fieldset>
  );
}

/** FAMA-36 (D1070): the assumptions; the bond and assessment blocks; the sample. */
export function ExpectedCreditLossInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section
      className="card expected-credit-loss-inputs"
      aria-labelledby="expected-credit-loss-inputs"
    >
      <h3 id="expected-credit-loss-inputs">{t("expectedCreditLoss.inputs")}</h3>
      <div className="expected-credit-loss-note">
        <p>{t("expectedCreditLoss.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`expectedCreditLoss.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      <fieldset className="expected-credit-loss-block">
        <legend>{t("expectedCreditLoss.bond")}</legend>
        {debtInvestmentFields.map((field) => (
          <BondField key={field} field={field} {...props} />
        ))}
      </fieldset>
      <AssessmentBlock {...props} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("expectedCreditLoss.sample")}
        </button>
      </div>
    </section>
  );
}
