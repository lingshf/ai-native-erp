import type {
  FxStatementTranslationField,
  FxStatementTranslationFieldCode,
} from "@erp/core/contracts/fx-statement-translation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type {
  FxStatementTranslationKey,
  FxStatementTranslationText,
} from "./fx-statement-translation-labels.ts";
import type { FxStatementTranslationState } from "./use-fx-statement-translation.ts";

type Shown = {
  state: FxStatementTranslationState;
  language: Language;
  t: FxStatementTranslationText;
};

const AMOUNT = "999999999.99";
const RATE = ["0.0001", "99.9999"] as const;
/** Each field's bounds (D1251 inputs table). */
const bounds = {
  totalAssets: ["0.01", AMOUNT],
  totalLiabilities: ["0.01", AMOUNT],
  paidInCapital: ["0.01", AMOUNT],
  netProfit: [`-${AMOUNT}`, AMOUNT],
  openingRetainedEarnings: [`-${AMOUNT}`, AMOUNT],
  openingTranslationDifference: [`-${AMOUNT}`, AMOUNT],
  closingRate: RATE,
  capitalRate: RATE,
  averageRate: RATE,
} as const satisfies Record<FxStatementTranslationField, readonly [string, string]>;

/** The three input groups in Tab order (D1251 page). */
const groups = [
  ["fst.group.foreign", ["totalAssets", "totalLiabilities", "paidInCapital", "netProfit"]],
  ["fst.group.opening", ["openingRetainedEarnings", "openingTranslationDifference"]],
  ["fst.group.rates", ["closingRate", "capitalRate", "averageRate"]],
] as const satisfies readonly (readonly [
  FxStatementTranslationKey,
  readonly FxStatementTranslationField[],
])[];

const isRate = (field: FxStatementTranslationField) => bounds[field] === RATE;
/** D1280 ①: a field whose lower bound is negative gets the full keyboard, which has a minus. */
const isSigned = (field: FxStatementTranslationField) => bounds[field][0].startsWith("-");

/** A field's problem; an empty field is never marked, it only hides the result. */
function issueText(
  field: FxStatementTranslationField,
  code: FxStatementTranslationFieldCode,
  { language, t }: Shown,
) {
  if (code === "required") return t("fst.issue.required");
  if (code === "invalid")
    return t(isRate(field) ? "fst.issue.invalidRate" : "fst.issue.invalidAmount");
  const [min, max] = bounds[field];
  return t("fst.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: FxStatementTranslationField) => `fst-${field}`;

/** One labelled input and its problem right below it, read out by `role="alert"`. */
function FieldInput({ field, ...shown }: Shown & { field: FxStatementTranslationField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="fst-field">
      <label htmlFor={id}>{t(`fst.${field}`)}</label>
      <input
        id={id}
        inputMode={isSigned(field) ? "text" : "decimal"}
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

/** FAMA-63 (D1251): the fixed notes, then the three groups of inputs in Tab order and FA-32. */
export function FxStatementTranslationInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card fst-inputs" aria-labelledby="fst-inputs">
      <h3 id="fst-inputs">{t("fst.inputs")}</h3>
      <ul className="fst-note fst-assumptions">
        <li>{t("fst.assume.scope")}</li>
        <li>{t("fst.assume.tieOut")}</li>
        <li>{t("fst.assume.revaluation")}</li>
      </ul>
      {groups.map(([legend, fields]) => (
        <fieldset key={legend} className="fst-group">
          <legend>{t(legend)}</legend>
          <div className="fst-fields">
            {fields.map((field) => (
              <FieldInput key={field} {...shown} field={field} />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("fst.sample")}
        </button>
      </div>
    </section>
  );
}
