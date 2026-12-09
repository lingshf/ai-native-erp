import {
  depreciationMethodChoices,
  unitsFields,
} from "@erp/core/contracts/fixed-asset-depreciation";
import type { Language } from "../ui/labels.ts";
import {
  type AmountField,
  FieldInput,
  type InputField,
} from "./fixed-asset-depreciation-field.tsx";
import type { DepreciationText } from "./fixed-asset-depreciation-labels.ts";
import type { FixedAssetDepreciationState } from "./use-fixed-asset-depreciation.ts";

type Props = { state: FixedAssetDepreciationState; language: Language; t: DepreciationText };

const assumptions = ["timing", "scope", "fixed"] as const;
const amounts = ["cost", "residualValue", "usefulLifeYears"] as const satisfies AmountField[];

/** One fieldset of labelled inputs, each with its problem below it. */
function Fields({
  legend,
  fields,
  state,
  language,
  t,
}: Props & { legend: string; fields: readonly InputField[] }) {
  return (
    <fieldset className="depreciation-block">
      <legend>{legend}</legend>
      {fields.map((field) => (
        <FieldInput
          key={field}
          field={field}
          value={state.form[field]}
          code={state.issues.get(field)}
          language={language}
          t={t}
          onChange={(value) => state.setField(field, value)}
        />
      ))}
    </fieldset>
  );
}

/**
 * FAMA-38 (D1086): the assumptions, the asset's three amounts, the method and the sample; FAMA-40
 * (D1091): the units only with units of production, kept here but not sent with another method.
 */
export function FixedAssetDepreciationInputsCard({ state, language, t }: Props) {
  const shown = { state, language, t };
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
      <Fields legend={t("depreciation.block.asset")} fields={amounts} {...shown} />
      <fieldset className="depreciation-block depreciation-methods">
        <legend>{t("depreciation.block.method")}</legend>
        {depreciationMethodChoices.map((method) => (
          <label key={method} className="depreciation-method">
            <input
              type="radio"
              name="depreciation-method"
              value={method}
              checked={state.form.method === method}
              onChange={() => state.setField("method", method)}
            />
            {t(`depreciation.method.${method}`)}
          </label>
        ))}
      </fieldset>
      {state.form.method === "unitsOfProduction" && (
        <Fields
          legend={t("depreciation.method.unitsOfProduction")}
          fields={unitsFields}
          {...shown}
        />
      )}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("depreciation.sample")}
        </button>
      </div>
    </section>
  );
}
