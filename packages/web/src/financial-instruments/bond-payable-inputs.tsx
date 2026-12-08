import type { BondPayableField } from "@erp/core/contracts/bond-payable";
import type { Language } from "../ui/labels.ts";
import { Field } from "./bond-payable-field.tsx";
import type { BondPayableText } from "./bond-payable-labels.ts";
import type { BondPayableState } from "./use-bond-payable.ts";

type Props = { state: BondPayableState; language: Language; t: BondPayableText };

const assumptions = ["timing", "expense", "costs", "mirror"] as const;
/** The bond, the market rate the split rests on, and the conversion: D1077's three blocks. */
const blocks = [
  ["bond", ["faceValue", "couponRatePercent", "periods", "proceeds"]],
  ["split", ["marketRatePercent"]],
  ["conversion", ["conversionPeriod", "shareCapital"]],
] as const satisfies readonly (readonly [string, readonly BondPayableField[]])[];

/** FAMA-37 (D1077): the assumptions, the seven inputs in three blocks, and the sample. */
export function BondPayableInputsCard({ state, language, t }: Props) {
  return (
    <section className="card bond-payable-inputs" aria-labelledby="bond-payable-inputs">
      <h3 id="bond-payable-inputs">{t("bondPayable.inputs")}</h3>
      <div className="bond-payable-note">
        <p>{t("bondPayable.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`bondPayable.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      {blocks.map(([block, fields]) => (
        <fieldset key={block} className="bond-payable-block">
          <legend>{t(`bondPayable.block.${block}`)}</legend>
          {fields.map((field) => (
            <Field
              key={field}
              field={field}
              value={state.inputs[field]}
              code={state.issues.get(field)}
              periods={state.inputs.periods}
              language={language}
              t={t}
              onChange={(value) => state.setField(field, value)}
            />
          ))}
          {block === "split" && <p className="bond-payable-note">{t("bondPayable.marketNote")}</p>}
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("bondPayable.sample")}
        </button>
      </div>
    </section>
  );
}
