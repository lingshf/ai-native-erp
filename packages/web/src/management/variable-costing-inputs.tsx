import type { VariableCostingField } from "@erp/core/contracts/variable-costing";
import type { Language } from "../ui/labels.ts";
import { VariableCostingInput } from "./variable-costing-field.tsx";
import type { VariableCostingText } from "./variable-costing-labels.ts";
import type { VariableCostingState } from "./use-variable-costing.ts";

type Props = { state: VariableCostingState; language: Language; t: VariableCostingText };

const assumptions = ["fifo", "beginningCost", "scope"] as const;
const blocks = [
  [
    "amounts",
    [
      "unitPrice",
      "unitVariableProductionCost",
      "fixedManufacturingOverhead",
      "unitVariableSellingAdmin",
      "fixedSellingAdmin",
    ],
  ],
  ["units", ["beginningUnits", "beginningFixedOverheadPerUnit", "productionUnits", "salesUnits"]],
] as const satisfies readonly (readonly [string, readonly VariableCostingField[]])[];

/** FAMA-39 (D1090): the assumptions, the nine inputs in two groups and the sample. */
export function VariableCostingInputsCard({ state, language, t }: Props) {
  return (
    <section className="card variable-costing-inputs" aria-labelledby="variable-costing-inputs">
      <h3 id="variable-costing-inputs">{t("variableCosting.inputs")}</h3>
      <div className="variable-costing-note">
        <p>{t("variableCosting.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`variableCosting.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      {blocks.map(([block, fields]) => (
        <fieldset key={block} className="variable-costing-block">
          <legend>{t(`variableCosting.block.${block}`)}</legend>
          {fields.map((field) => (
            <VariableCostingInput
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
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("variableCosting.sample")}
        </button>
      </div>
    </section>
  );
}
