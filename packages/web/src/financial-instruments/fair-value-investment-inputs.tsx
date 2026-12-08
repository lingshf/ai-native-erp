import {
  FAIR_VALUE_MAX_ROWS,
  type FairValueInvestmentAmountField,
  fairValueInvestmentLimits,
} from "@erp/core/contracts/fair-value-investment";
import type { Language } from "../ui/labels.ts";
import { FairValueInvestmentField } from "./fair-value-investment-field.tsx";
import type { FairValueInvestmentText } from "./fair-value-investment-labels.ts";
import { type FairValueInvestmentState, fairValueIssueKey } from "./use-fair-value-investment.ts";

type Props = { state: FairValueInvestmentState; language: Language; t: FairValueInvestmentText };

const assumptions = [
  "once",
  "dividends",
  "sale",
  "fvtplDisposal",
  "retainedEarnings",
  "scope",
] as const;
const fairValueLimits = fairValueInvestmentLimits("fairValues");

/** A single-valued amount of any block, wired to the state. */
function Amount({ field, state, language, t }: Props & { field: FairValueInvestmentAmountField }) {
  return (
    <FairValueInvestmentField
      id={`fair-value-investment-${field}`}
      label={t(`fairValueInvestment.field.${field}`)}
      value={state.inputs[field]}
      code={state.issues.get(field)}
      limits={fairValueInvestmentLimits(field)}
      language={language}
      t={t}
      onChange={(value) => state.setField(field, value)}
    />
  );
}

/** The m closing fair values, added and removed at the tail only, and the dividends. */
function HoldBlock({ state, language, t }: Props) {
  const { fairValues } = state.inputs;
  const count = fairValues.length;
  return (
    <fieldset className="fair-value-investment-block">
      <legend>{t("fairValueInvestment.holdBlock")}</legend>
      <p className="fair-value-investment-note">
        {count === 0
          ? t("fairValueInvestment.noFairValues")
          : t("fairValueInvestment.periodCount", {
              count,
              max: FAIR_VALUE_MAX_ROWS,
              sale: count + 1,
            })}
      </p>
      {fairValues.map((value, index) => (
        <FairValueInvestmentField
          // biome-ignore lint/suspicious/noArrayIndexKey: a row is its period; rows change only at the tail.
          key={index}
          id={`fair-value-investment-fairValues-${index}`}
          label={t("fairValueInvestment.field.fairValue", { period: index + 1 })}
          value={value}
          code={state.issues.get(fairValueIssueKey(["fairValues", index]))}
          limits={fairValueLimits}
          language={language}
          t={t}
          onChange={(next) => state.setFairValue(index, next)}
        />
      ))}
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={count >= FAIR_VALUE_MAX_ROWS}
          onClick={state.addPeriod}
        >
          {t("fairValueInvestment.addPeriod")}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={count === 0}
          onClick={state.removePeriod}
        >
          {t("fairValueInvestment.removePeriod")}
        </button>
      </div>
      <Amount field="dividends" state={state} language={language} t={t} />
    </fieldset>
  );
}

/** FAMA-35 (D1068): the assumptions; the purchase, holding and sale blocks; the sample. */
export function FairValueInvestmentInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section
      className="card fair-value-investment-inputs"
      aria-labelledby="fair-value-investment-inputs"
    >
      <h3 id="fair-value-investment-inputs">{t("fairValueInvestment.inputs")}</h3>
      <div className="fair-value-investment-note">
        <p>{t("fairValueInvestment.assumptionsTitle")}</p>
        <ul>
          {assumptions.map((key) => (
            <li key={key}>{t(`fairValueInvestment.assumption.${key}`)}</li>
          ))}
        </ul>
      </div>
      <fieldset className="fair-value-investment-block">
        <legend>{t("fairValueInvestment.buyBlock")}</legend>
        <Amount field="purchasePrice" {...props} />
        <Amount field="transactionCosts" {...props} />
      </fieldset>
      <HoldBlock {...props} />
      <fieldset className="fair-value-investment-block">
        <legend>{t("fairValueInvestment.sellBlock")}</legend>
        <Amount field="disposalPrice" {...props} />
      </fieldset>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("fairValueInvestment.sample")}
        </button>
      </div>
    </section>
  );
}
