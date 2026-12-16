import {
  type NonmonetaryExchangeField,
  type NonmonetaryExchangeFieldCode,
  nonmonetaryExchangeBases,
  nonmonetaryExchangeBootDirections,
} from "@erp/core/contracts/nonmonetary-exchange";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  NonmonetaryExchangeKey,
  NonmonetaryExchangeText,
} from "./nonmonetary-exchange-labels.ts";
import type { NonmonetaryExchangeState } from "./use-nonmonetary-exchange.ts";

type Shown = { state: NonmonetaryExchangeState; language: Language; t: NonmonetaryExchangeText };

const AMOUNT = "999999999.99";
/** Each field's bounds (D1240 inputs table). */
const bounds = {
  carryingAmount: ["0.01", AMOUNT],
  fairValue: ["0.01", AMOUNT],
  boot: ["0.01", AMOUNT],
  fees: ["0.00", "99999999.99"],
} as const satisfies Record<NonmonetaryExchangeField, readonly [string, string]>;

/** A field's label; the boot's names its direction. */
function fieldLabel(field: NonmonetaryExchangeField, { state, t }: Shown) {
  if (field !== "boot") return t(`ne.${field}`);
  return t(state.form.bootDirection === "received" ? "ne.boot.received" : "ne.boot.paid");
}

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(
  field: NonmonetaryExchangeField,
  code: NonmonetaryExchangeFieldCode,
  shown: Shown,
) {
  const { language, t } = shown;
  if (code === "required") return t("ne.issue.required");
  if (code === "invalid") return t("ne.issue.invalid");
  const [min, max] = bounds[field];
  return t("ne.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: NonmonetaryExchangeField) => `ne-${field}`;

/** One labelled amount input and its problem right below it, read out by `role="alert"`. */
function AmountInput({ field, ...shown }: Shown & { field: NonmonetaryExchangeField }) {
  const { state } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="ne-field">
      <label htmlFor={id}>{fieldLabel(field, shown)}</label>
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

/** One radio group, so Tab stops once and the arrow keys move between its choices. */
function RadioGroup<T extends string>({
  name,
  legend,
  choices,
  checked,
  onChoose,
  t,
}: {
  name: "basis" | "direction";
  legend: NonmonetaryExchangeKey;
  choices: readonly T[];
  checked: T;
  onChoose: (choice: T) => void;
  t: NonmonetaryExchangeText;
}) {
  return (
    <fieldset className="ne-group ne-choice">
      <legend>{t(legend)}</legend>
      {choices.map((choice) => (
        <label key={choice} className="ne-radio">
          <input
            type="radio"
            name={`ne-${name}`}
            value={choice}
            checked={checked === choice}
            onChange={() => onChoose(choice)}
          />
          {t(`ne.${name}.${choice}` as NonmonetaryExchangeKey)}
        </label>
      ))}
    </fieldset>
  );
}

/** FAMA-62 (D1240): the fixed notes, then the inputs in Tab order and FA-31. */
export function NonmonetaryExchangeInputsCard(shown: Shown) {
  const { state, t } = shown;
  const { form } = state;
  const amounts = (fields: readonly NonmonetaryExchangeField[]) =>
    fields.map((field) => <AmountInput key={field} {...shown} field={field} />);
  return (
    <section className="card ne-inputs" aria-labelledby="ne-inputs">
      <h3 id="ne-inputs">{t("ne.inputs")}</h3>
      <ul className="ne-note ne-assumptions">
        <li>{t("ne.assume.scope")}</li>
        <li>{t("ne.assume.basis")}</li>
        <li>{t("ne.assume.ratio")}</li>
        <li>{t("ne.assume.disposal")}</li>
        <li>{t("ne.assume.vat")}</li>
      </ul>
      <RadioGroup
        name="basis"
        legend="ne.basis"
        choices={nonmonetaryExchangeBases}
        checked={form.fairValueBasis}
        onChoose={state.setBasis}
        t={t}
      />
      <div className="ne-fields">{amounts(["carryingAmount", "fairValue"])}</div>
      <RadioGroup
        name="direction"
        legend="ne.direction"
        choices={nonmonetaryExchangeBootDirections}
        checked={form.bootDirection}
        onChoose={state.setDirection}
        t={t}
      />
      <div className="ne-fields">
        {amounts(form.bootDirection === "none" ? ["fees"] : ["boot", "fees"])}
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ne.sample")}
        </button>
      </div>
    </section>
  );
}
