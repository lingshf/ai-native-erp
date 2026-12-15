import {
  type ShareBasedPaymentFieldCode,
  type ShareBasedPaymentIssuePath,
  type ShareBasedPaymentScalarField,
  shareBasedPaymentYears,
} from "@erp/core/contracts/share-based-payment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { exerciseFields, grantFields, pathKey, valueAt } from "./share-based-payment-form.ts";
import type { ShareBasedPaymentKey, ShareBasedPaymentText } from "./share-based-payment-labels.ts";
import type { ShareBasedPaymentState } from "./use-share-based-payment.ts";

type Shown = { state: ShareBasedPaymentState; language: Language; t: ShareBasedPaymentText };
type Rule = { kind: "amount" | "count"; bounds: readonly [string, string] };
type ScalarRule = Rule & { label: ShareBasedPaymentKey };

const AMOUNT = "99999.99";
const PERSONS: Rule = { kind: "count", bounds: ["0", "10000"] };
/** Each scalar field's label, kind and bounds (D1217 inputs table). */
const scalarRule = {
  fairValue: { label: "sbp.fairValue", kind: "amount", bounds: ["0.01", AMOUNT] },
  optionsPerPerson: { label: "sbp.optionsPerPerson", kind: "count", bounds: ["1", "100000"] },
  grantees: { label: "sbp.grantees", kind: "count", bounds: ["1", "10000"] },
  vestingYears: { label: "sbp.vestingYears", kind: "count", bounds: ["1", "5"] },
  exercisePrice: { label: "sbp.exercisePrice", kind: "amount", bounds: ["0.00", AMOUNT] },
  parValue: { label: "sbp.parValue", kind: "amount", bounds: ["0.01", "100.00"] },
  exercisedPersons: { label: "sbp.exercisedPersons", ...PERSONS },
} as const satisfies Record<ShareBasedPaymentScalarField, ScalarRule>;

/** The cross-field codes' words; the field's own codes are worded by `issueText`. */
const crossFieldWords = {
  above_grantees: "sbp.issue.aboveGrantees",
  left_decreasing: "sbp.issue.leftDecreasing",
  expected_below_left: "sbp.issue.expectedBelowLeft",
  exercised_over_vested: "sbp.issue.exercisedOverVested",
  premium_negative: "sbp.issue.premiumNegative",
} as const satisfies Partial<Record<ShareBasedPaymentFieldCode, ShareBasedPaymentKey>>;

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(rule: Rule, code: ShareBasedPaymentFieldCode, { language, t }: Shown) {
  if (code === "required") return t("sbp.issue.required");
  if (code === "invalid")
    return t(rule.kind === "amount" ? "sbp.issue.invalidAmount" : "sbp.issue.invalidCount");
  if (code !== "out_of_range") return t(crossFieldWords[code]);
  const [min, max] = rule.bounds;
  return t("sbp.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (path: ShareBasedPaymentIssuePath) => `sbp-${path.join("-")}`;

type InputProps = Shown & { path: ShareBasedPaymentIssuePath; label: string; rule: Rule };

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ path, label, rule, ...shown }: InputProps) {
  const { state } = shown;
  const id = fieldId(path);
  const code = state.issues.get(pathKey(path));
  const [field, at = 0] = path;
  const change = (value: string) =>
    field === "left" || field === "expected"
      ? state.setYear(field, at, value)
      : state.set(field, value);
  return (
    <div className="sbp-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={rule.kind === "amount" ? "decimal" : "numeric"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={valueAt(state.form, path)}
        onChange={(event) => change(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(rule, code, shown)}
        </span>
      )}
    </div>
  );
}

/** One group of scalar inputs under its title. */
function ScalarGroup({
  title,
  fields,
  ...shown
}: Shown & { title: ShareBasedPaymentKey; fields: readonly ShareBasedPaymentScalarField[] }) {
  const titleId = `${title.replace(".", "-")}-group`;
  return (
    <fieldset className="sbp-group" aria-labelledby={titleId}>
      <h4 id={titleId}>{shown.t(title)}</h4>
      <div className="sbp-fields">
        {fields.map((field) => (
          <NumberInput
            key={field}
            {...shown}
            path={[field]}
            label={shown.t(scalarRule[field].label)}
            rule={scalarRule[field]}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** One year end's row: L_k, then P_k, or the words for the vesting date in the last year. */
function YearRow({ at, last, ...shown }: Shown & { at: number; last: boolean }) {
  const { t } = shown;
  const k = at + 1;
  return (
    <fieldset className="sbp-year" aria-label={t("sbp.yearEnd", { k })}>
      <NumberInput {...shown} path={["left", at]} label={t("sbp.left", { k })} rule={PERSONS} />
      {last ? (
        <p className="sbp-note sbp-actual">{t("sbp.actual")}</p>
      ) : (
        <NumberInput
          {...shown}
          path={["expected", at]}
          label={t("sbp.expected", { k })}
          rule={PERSONS}
        />
      )}
    </fieldset>
  );
}

/** The n year rows, shown only for a valid n (D1217). */
function YearGroup(shown: Shown) {
  const years = shareBasedPaymentYears(shown.state.form);
  if (years === undefined) return null;
  return (
    <fieldset className="sbp-group" aria-labelledby="sbp-years-group">
      <h4 id="sbp-years-group">{shown.t("sbp.years")}</h4>
      {Array.from({ length: years }, (_, at) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a row is identified by its year.
        <YearRow key={at} {...shown} at={at} last={at === years - 1} />
      ))}
    </fieldset>
  );
}

/** FAMA-58 (D1217): the fixed notes, the three groups of inputs in Tab order and FA-29. */
export function ShareBasedPaymentInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card sbp-inputs" aria-labelledby="sbp-inputs">
      <h3 id="sbp-inputs">{t("sbp.inputs")}</h3>
      <ul className="sbp-note sbp-assumptions">
        <li>{t("sbp.assume.scope")}</li>
        <li>{t("sbp.assume.fairValue")}</li>
        <li>{t("sbp.assume.identity")}</li>
      </ul>
      <ScalarGroup {...shown} title="sbp.grant" fields={grantFields} />
      <YearGroup {...shown} />
      <ScalarGroup {...shown} title="sbp.exercise" fields={exerciseFields} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("sbp.sample")}
        </button>
      </div>
    </section>
  );
}
