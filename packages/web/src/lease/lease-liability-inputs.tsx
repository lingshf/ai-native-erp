import type { LeaseLiabilityField } from "@erp/core/contracts/lease-liability";
import type { Language } from "../ui/labels.ts";
import { Field, TimingField } from "./lease-liability-field.tsx";
import type { LeaseLiabilityText } from "./lease-liability-labels.ts";
import type { LeaseLiabilityState } from "./use-lease-liability.ts";

type Props = { state: LeaseLiabilityState; language: Language; t: LeaseLiabilityText };

const typedFields = ["payment", "periods", "ratePercent"] as const;
const assumptions = ["fixed", "rate", "timing", "scope"] as const;

/** D1047's assumptions, listed on the page. */
function Assumptions({ t }: { t: LeaseLiabilityText }) {
  return (
    <div className="lease-liability-note">
      <p>{t("leaseLiability.assumptionsTitle")}</p>
      <ul>
        {assumptions.map((key) => (
          <li key={key}>{t(`leaseLiability.assumption.${key}`)}</li>
        ))}
      </ul>
    </div>
  );
}

/** FAMA-32 (D1047): the five inputs in one block, the unpaid count beside them, and the sample. */
export function LeaseLiabilityInputsCard({ state, language, t }: Props) {
  const common = (field: LeaseLiabilityField) => ({
    code: state.issues.get(field),
    language,
    t,
    onChange: (value: string) => state.setField(field, value),
  });
  return (
    <section className="card lease-liability-inputs" aria-labelledby="lease-liability-inputs">
      <h3 id="lease-liability-inputs">{t("leaseLiability.inputs")}</h3>
      <Assumptions t={t} />
      <div className="lease-liability-block">
        {typedFields.map((field) => (
          <Field key={field} field={field} value={state.inputs[field]} {...common(field)} />
        ))}
        <TimingField value={state.inputs.timing} {...common("timing")} />
        <Field
          field="initialDirectCosts"
          value={state.inputs.initialDirectCosts}
          {...common("initialDirectCosts")}
        />
      </div>
      <p className="lease-liability-unpaid" aria-live="polite">
        {t("leaseLiability.unpaidPeriods")}{" "}
        <strong>{state.unpaidPeriods ?? t("leaseLiability.unpaidUnknown")}</strong>
      </p>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("leaseLiability.sample")}
        </button>
      </div>
    </section>
  );
}
