import { debtInvestmentFields } from "@erp/core/contracts/debt-investment";
import type { Language } from "../ui/labels.ts";
import { Field } from "./debt-investment-field.tsx";
import type { DebtInvestmentText } from "./debt-investment-labels.ts";
import type { DebtInvestmentState } from "./use-debt-investment.ts";

type Props = { state: DebtInvestmentState; language: Language; t: DebtInvestmentText };

const assumptions = ["fixed", "rate", "scope"] as const;

/** FAMA-33 (D1055): the five inputs in one block, the assumptions above them, and the sample. */
export function DebtInvestmentInputsCard({ state, language, t }: Props) {
  return (
    <section className="card debt-investment-inputs" aria-labelledby="debt-investment-inputs">
      <h3 id="debt-investment-inputs">{t("debtInvestment.inputs")}</h3>
      <div className="debt-investment-note">
        <p>{t("debtInvestment.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`debtInvestment.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      <div className="debt-investment-block">
        {debtInvestmentFields.map((field) => (
          <Field
            key={field}
            field={field}
            value={state.inputs[field]}
            code={state.issues.get(field)}
            language={language}
            t={t}
            onChange={(value) => state.setField(field, value)}
          />
        ))}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("debtInvestment.sample")}
        </button>
      </div>
    </section>
  );
}
