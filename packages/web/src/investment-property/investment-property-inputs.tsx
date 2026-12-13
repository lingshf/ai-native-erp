import type {
  InvestmentPropertyField,
  InvestmentPropertyFieldCode,
} from "@erp/core/contracts/investment-property";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type FieldKey, fields } from "./investment-property-form.ts";
import type {
  InvestmentPropertyKey,
  InvestmentPropertyText,
} from "./investment-property-labels.ts";
import type { InvestmentPropertyState } from "./use-investment-property.ts";

type Shown = { state: InvestmentPropertyState; language: Language; t: InvestmentPropertyText };
type Bounds = readonly [string, string] | undefined;

const AMOUNT_BOUNDS = ["0.00", "999999999.99"] as const;
/** Each scalar field's label and, for a plain `out_of_range`, its bounds (D1183 inputs table). */
const fieldText = {
  cost: { label: "ip.cost", bounds: ["0.01", "999999999.99"] },
  residual: { label: "ip.residual", bounds: undefined },
  life: { label: "ip.life", bounds: ["1", "50"] },
  years: { label: "ip.years", bounds: ["1", "10"] },
} as const satisfies Record<
  InvestmentPropertyField,
  { label: InvestmentPropertyKey; bounds: Bounds }
>;

/** A field's problem; only a fair value cell is ever marked `required`. */
function issueText(
  whole: boolean,
  bounds: Bounds,
  code: InvestmentPropertyFieldCode,
  { language, t }: Pick<Shown, "language" | "t">,
) {
  if (code === "required") return t("ip.issue.required");
  if (code === "years_exceed_life") return t("ip.issue.exceedsLife");
  if (code === "invalid") return t(whole ? "ip.issue.whole" : "ip.issue.amount");
  if (!bounds) return t("ip.issue.residual");
  const [min, max] = bounds;
  return t("ip.issue.range", {
    min: decimalText(min, language),
    max: decimalText(max, language),
  });
}

export const fieldId = (key: FieldKey) => `ip-${key.replace(".", "-")}`;

type InputProps = Shown & {
  fieldKey: FieldKey;
  label: string;
  whole: boolean;
  bounds: Bounds;
  value: string;
  onChange: (value: string) => void;
};

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ fieldKey, label, whole, bounds, value, onChange, ...shown }: InputProps) {
  const id = fieldId(fieldKey);
  const code = shown.state.issues.get(fieldKey);
  return (
    <div className="ip-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={whole ? "numeric" : "decimal"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(whole, bounds, code, shown)}
        </span>
      )}
    </div>
  );
}

/** C, R, n and m in order. */
function ScalarInputs(shown: Shown) {
  const { state, t } = shown;
  return fields.map((field) => (
    <NumberInput
      key={field}
      {...shown}
      fieldKey={field}
      label={t(fieldText[field].label)}
      whole={field === "life" || field === "years"}
      bounds={fieldText[field].bounds}
      value={state.form[field]}
      onChange={(value) => state.set(field, value)}
    />
  ));
}

/** One cell per compared year; m adds and drops them (D1183). */
function FairValueInputs(shown: Shown) {
  const { state, t } = shown;
  return state.form.fairValues.map((value, at) => (
    <NumberInput
      // The k-th cell is the k-th year's: its value stays as m changes around it.
      // biome-ignore lint/suspicious/noArrayIndexKey: a cell is identified by its year.
      key={at}
      {...shown}
      fieldKey={`fairValues.${at}`}
      label={t("ip.fairValue", { n: at + 1 })}
      whole={false}
      bounds={AMOUNT_BOUNDS}
      value={value}
      onChange={(next) => state.setFairValue(at, next)}
    />
  ));
}

/** FAMA-54 (D1183): the fixed assumptions, the inputs in Tab order and FA-27. */
export function InvestmentPropertyInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card ip-inputs" aria-labelledby="ip-inputs">
      <h3 id="ip-inputs">{t("ip.inputs")}</h3>
      <ul className="ip-note ip-assumptions">
        <li>{t("ip.assume.asset")}</li>
        <li>{t("ip.assume.models")}</li>
        <li>{t("ip.assume.rounding")}</li>
      </ul>
      <div className="ip-fields">
        <ScalarInputs {...shown} />
        <FairValueInputs {...shown} />
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("ip.sample")}
        </button>
      </div>
    </section>
  );
}
