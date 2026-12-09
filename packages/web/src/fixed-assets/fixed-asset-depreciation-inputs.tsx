import { depreciationMethods } from "@erp/core/contracts/fixed-asset-depreciation";
import type { Language } from "../ui/labels.ts";
import { type AmountField, AmountInput } from "./fixed-asset-depreciation-field.tsx";
import type { DepreciationText } from "./fixed-asset-depreciation-labels.ts";
import type { FixedAssetDepreciationState } from "./use-fixed-asset-depreciation.ts";

type Props = { state: FixedAssetDepreciationState; language: Language; t: DepreciationText };

const assumptions = ["timing", "scope", "fixed"] as const;
const amounts = ["cost", "residualValue", "usefulLifeYears"] as const satisfies AmountField[];

/** FAMA-38 (D1086): the assumptions, the asset's three amounts, the method and the sample. */
export function FixedAssetDepreciationInputsCard({ state, language, t }: Props) {
  return (
    <section className="card depreciation-inputs" aria-labelledby="depreciation-inputs">
      <h3 id="depreciation-inputs">{t("depreciation.inputs")}</h3>
      <div className="depreciation-note">
        <p>{t("depreciation.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`depreciation.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      <fieldset className="depreciation-block">
        <legend>{t("depreciation.block.asset")}</legend>
        {amounts.map((field) => (
          <AmountInput
            key={field}
            field={field}
            value={state.inputs[field]}
            code={state.issues.get(field)}
            language={language}
            t={t}
            onChange={(value) => state.setField(field, value)}
          />
        ))}
      </fieldset>
      <fieldset className="depreciation-block depreciation-methods">
        <legend>{t("depreciation.block.method")}</legend>
        {depreciationMethods.map((method) => (
          <label key={method} className="depreciation-method">
            <input
              type="radio"
              name="depreciation-method"
              value={method}
              checked={state.inputs.method === method}
              onChange={() => state.setField("method", method)}
            />
            {t(`depreciation.method.${method}`)}
          </label>
        ))}
      </fieldset>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("depreciation.sample")}
        </button>
      </div>
    </section>
  );
}
