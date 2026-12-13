import type { AssetGroupImpairmentFieldCode } from "@erp/core/contracts/asset-group-impairment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { assetFields, type FieldKey, fields } from "./asset-group-impairment-form.ts";
import type {
  AssetGroupImpairmentKey,
  AssetGroupImpairmentText,
} from "./asset-group-impairment-labels.ts";
import type { AssetGroupImpairmentState } from "./use-asset-group-impairment.ts";

type Shown = { state: AssetGroupImpairmentState; language: Language; t: AssetGroupImpairmentText };
type Rule = { label: AssetGroupImpairmentKey; bounds: readonly [string, string] };

const ASSET_MAX = "999999999.99";
const GROUP_MAX = "9999999999.99";
/** Each field's label and bounds, in Tab order (D1192 inputs table). */
const fieldRule = {
  goodwill: { label: "agi.goodwill", bounds: ["0.00", ASSET_MAX] },
  groupNetFairValue: { label: "agi.groupNetFairValue", bounds: ["0.00", GROUP_MAX] },
  valueInUse: { label: "agi.valueInUse", bounds: ["0.00", GROUP_MAX] },
  count: { label: "agi.count", bounds: ["1", "5"] },
  carrying: { label: "agi.carrying", bounds: ["0.01", ASSET_MAX] },
  netFairValue: { label: "agi.netFairValue", bounds: ["0.00", ASSET_MAX] },
} as const satisfies Record<(typeof fields)[number] | (typeof assetFields)[number], Rule>;

/** A field's problem; only a carrying amount is ever marked `required`. */
function issueText(
  whole: boolean,
  [min, max]: Rule["bounds"],
  code: AssetGroupImpairmentFieldCode,
  { language, t }: Pick<Shown, "language" | "t">,
) {
  if (code === "required") return t("agi.issue.required");
  if (code === "invalid") return t(whole ? "agi.issue.whole" : "agi.issue.amount");
  return t("agi.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (key: FieldKey) => `agi-${key.replaceAll(".", "-")}`;

type InputProps = Shown & {
  fieldKey: FieldKey;
  label: string;
  rule: Rule;
  value: string;
  onChange: (value: string) => void;
};

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
function NumberInput({ fieldKey, label, rule, value, onChange, ...shown }: InputProps) {
  const id = fieldId(fieldKey);
  const code = shown.state.issues.get(fieldKey);
  const whole = fieldKey === "count";
  return (
    <div className="agi-field">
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
          {issueText(whole, rule.bounds, code, shown)}
        </span>
      )}
    </div>
  );
}

/** G, GNF, PV and k in order. */
function ScalarInputs(shown: Shown) {
  const { state, t } = shown;
  return fields.map((field) => (
    <NumberInput
      key={field}
      {...shown}
      fieldKey={field}
      label={t(fieldRule[field].label)}
      rule={fieldRule[field]}
      value={state.form[field]}
      onChange={(value) => state.set(field, value)}
    />
  ));
}

/** Each asset's carrying amount and net fair value; k adds and drops the rows (D1192). */
function AssetInputs(shown: Shown) {
  const { state, t } = shown;
  return state.form.assets.flatMap((asset, at) =>
    assetFields.map((field) => (
      <NumberInput
        // Asset i's cells stay asset i's as k changes after them.
        // biome-ignore lint/suspicious/noArrayIndexKey: a cell is identified by its asset and field.
        key={`${at}.${field}`}
        {...shown}
        fieldKey={`assets.${at}.${field}`}
        label={t(fieldRule[field].label, { n: at + 1 })}
        rule={fieldRule[field]}
        value={asset[field]}
        onChange={(value) => state.setAsset(at, field, value)}
      />
    )),
  );
}

/** FAMA-55 (D1192): the fixed notes, the inputs in Tab order and FA-28. */
export function AssetGroupImpairmentInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card agi-inputs" aria-labelledby="agi-inputs">
      <h3 id="agi-inputs">{t("agi.inputs")}</h3>
      <ul className="agi-note agi-assumptions">
        <li>{t("agi.assume.twoStep")}</li>
        <li>{t("agi.assume.annual")}</li>
        <li>{t("agi.assume.floor")}</li>
        <li>{t("agi.assume.valueInUse")}</li>
      </ul>
      <div className="agi-fields">
        <ScalarInputs {...shown} />
        <AssetInputs {...shown} />
      </div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("agi.sample")}
        </button>
      </div>
    </section>
  );
}
