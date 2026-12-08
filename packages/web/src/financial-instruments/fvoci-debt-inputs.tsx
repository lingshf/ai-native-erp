import {
  type DebtInvestmentField,
  debtInvestmentFieldIssue,
  debtInvestmentFields,
  debtInvestmentLimits,
} from "@erp/core/contracts/debt-investment";
import type { Language } from "../ui/labels.ts";
import { type FieldLimits, FvociDebtField } from "./fvoci-debt-field.tsx";
import type { FvociDebtText } from "./fvoci-debt-labels.ts";
import { type FvociDebtScalar, type FvociDebtState, issueKey } from "./use-fvoci-debt.ts";

type Props = { state: FvociDebtState; language: Language; t: FvociDebtText };

const assumptions = ["bond", "fairValue", "scope"] as const;
/** A fair value and the sale price share FIN-1's transaction-cost range (D1059). */
const amountLimits: FieldLimits = { ...debtInvestmentLimits("transactionCosts"), whole: false };

const bondLimits = (field: DebtInvestmentField): FieldLimits => ({
  ...debtInvestmentLimits(field),
  whole: field === "periods",
});
/** 1 to the number of periods once it is valid, else to FIN-1's widest. */
function disposalPeriodLimits(periods: string): FieldLimits {
  const widest = debtInvestmentLimits("periods");
  const max = debtInvestmentFieldIssue("periods", periods) ? widest.max : periods;
  return { min: widest.min, max, whole: true };
}

/** A single-valued field of either block, wired to the state. */
function Scalar({
  field,
  limits,
  state,
  language,
  t,
}: Props & { field: FvociDebtScalar; limits: FieldLimits }) {
  return (
    <FvociDebtField
      id={`fvoci-debt-${field}`}
      label={t(`fvociDebt.field.${field}`)}
      value={state.inputs[field]}
      code={state.issues.get(field)}
      limits={limits}
      language={language}
      t={t}
      onChange={(value) => state.setField(field, value)}
    />
  );
}

/** Disposal period, the d − 1 closing fair values (or why there are none), and the sale price. */
function DisposalBlock({ state, language, t }: Props) {
  const shown = { state, language, t };
  const { periods, fairValues } = state.inputs;
  return (
    <fieldset className="fvoci-debt-block">
      <legend>{t("fvociDebt.disposalBlock")}</legend>
      <Scalar field="disposalPeriod" limits={disposalPeriodLimits(periods)} {...shown} />
      {state.inputs.disposalPeriod === "1" && (
        <p className="fvoci-debt-note">{t("fvociDebt.noFairValues")}</p>
      )}
      {fairValues.map((value, index) => (
        <FvociDebtField
          // biome-ignore lint/suspicious/noArrayIndexKey: a row is its period; rows change only at the tail.
          key={index}
          id={`fvoci-debt-fairValues-${index}`}
          label={t("fvociDebt.field.fairValue", { period: index + 1 })}
          value={value}
          code={state.issues.get(issueKey(["fairValues", index]))}
          limits={amountLimits}
          language={language}
          t={t}
          onChange={(next) => state.setFairValue(index, next)}
        />
      ))}
      <Scalar field="disposalPrice" limits={amountLimits} {...shown} />
    </fieldset>
  );
}

/** FAMA-34 (D1059): the assumptions, the bond block, the disposal block and the sample. */
export function FvociDebtInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section className="card fvoci-debt-inputs" aria-labelledby="fvoci-debt-inputs">
      <h3 id="fvoci-debt-inputs">{t("fvociDebt.inputs")}</h3>
      <div className="fvoci-debt-note">
        <p>{t("fvociDebt.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`fvociDebt.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      <fieldset className="fvoci-debt-block">
        <legend>{t("fvociDebt.bond")}</legend>
        {debtInvestmentFields.map((field) => (
          <Scalar key={field} field={field} limits={bondLimits(field)} {...props} />
        ))}
      </fieldset>
      <DisposalBlock {...props} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("fvociDebt.sample")}
        </button>
      </div>
    </section>
  );
}
