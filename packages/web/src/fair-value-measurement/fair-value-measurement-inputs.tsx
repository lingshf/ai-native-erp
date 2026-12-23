import {
  type FairValueMeasurementAmountField,
  type FairValueMeasurementFieldCode,
  type FairValueMeasurementMarket,
  fairValueMeasurementFieldRange,
  fairValueMeasurementMarkets,
} from "@erp/core/contracts/fair-value-measurement";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { FairValueMeasurementText } from "./fair-value-measurement-labels.ts";
import type { FairValueMeasurementState } from "./use-fair-value-measurement.ts";

type Shown = {
  state: FairValueMeasurementState;
  language: Language;
  t: FairValueMeasurementText;
};

/** One market's three amounts, in Tab order. */
const marketFields = (market: FairValueMeasurementMarket) =>
  [`price${market}`, `transactionCost${market}`, `transportCost${market}`] as const;

/** An amount's problem; the bounds come from the core. */
function issueText(
  field: FairValueMeasurementAmountField,
  code: FairValueMeasurementFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("fvm.issue.required");
  if (code === "invalid") return t("fvm.issue.invalid");
  const [min, max] = fairValueMeasurementFieldRange(field);
  return t("fvm.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `fvm-${field}`;

/**
 * The principal market: a native select as FA-36's and FA-39's, first in Tab order and switched
 * with the arrow keys. It always holds one of its three options, so it has no problem to show.
 */
function PrincipalMarketSelect({ state, t }: Shown) {
  const id = fieldId("principalMarket");
  return (
    <div className="fvm-field">
      <label htmlFor={id}>{t("fvm.principalMarket")}</label>
      <select
        id={id}
        value={state.form.principalMarket}
        onChange={(event) => state.set("principalMarket", event.target.value)}
      >
        <option value="none">{t("fvm.principalMarket.none")}</option>
        {fairValueMeasurementMarkets.map((market) => (
          <option key={market} value={market}>
            {t(`fvm.market.${market}`)}
          </option>
        ))}
      </select>
    </div>
  );
}

/** One labelled amount with a decimal keyboard and its problem, read out by `role="alert"`. */
function AmountInput({ field, ...shown }: Shown & { field: FairValueMeasurementAmountField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="fvm-field">
      <label htmlFor={id}>{t(`fvm.${field}`)}</label>
      <input
        id={id}
        inputMode="decimal"
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, shown)}
        </span>
      )}
    </div>
  );
}

/** One market's group: its title, then its price, transaction costs and transport costs. */
function MarketGroup({ market, ...shown }: Shown & { market: FairValueMeasurementMarket }) {
  return (
    <fieldset className="fvm-group">
      <legend>{shown.t(`fvm.market.${market}`)}</legend>
      <div className="fvm-fields">
        {marketFields(market).map((field) => (
          <AmountInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-82 (D1321): the principal market, the two markets' amounts in Tab order, and FA-40. */
export function FairValueMeasurementInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card fvm-inputs" aria-labelledby="fvm-inputs">
      <h3 id="fvm-inputs">{t("fvm.inputs")}</h3>
      <div className="fvm-fields">
        <PrincipalMarketSelect {...shown} />
      </div>
      {fairValueMeasurementMarkets.map((market) => (
        <MarketGroup key={market} {...shown} market={market} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("fvm.sample")}
        </button>
      </div>
    </section>
  );
}
