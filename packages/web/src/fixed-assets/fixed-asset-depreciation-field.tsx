import {
  fixedAssetDepreciationLimits,
  type UnitsField,
  unitsLimits,
} from "@erp/core/contracts/fixed-asset-depreciation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DepreciationKey, DepreciationText } from "./fixed-asset-depreciation-labels.ts";
import type { PageFieldCode } from "./use-fixed-asset-depreciation.ts";

export type AmountField = "cost" | "residualValue" | "usefulLifeYears";
/** FAMA-40 (D1091): the three amounts, and the units with units of production. */
export type InputField = AmountField | UnitsField;
type Props = {
  field: InputField;
  value: string;
  code: PageFieldCode | undefined;
  language: Language;
  t: DepreciationText;
  onChange: (value: string) => void;
};

const isUnits = (field: InputField): field is UnitsField => field.endsWith("Units");
const whole = (field: InputField) => field === "usefulLifeYears" || isUnits(field);
const limitsOf = (field: InputField) =>
  isUnits(field) ? unitsLimits(field) : fixedAssetDepreciationLimits(field);

/**
 * Core reports a residual value at or above the cost (D1086 case 6), prior units above the total
 * and the period's above what is left (D1091 case 5) as `too_large`. Within the field's own bound
 * that is the cross-field rule, so the message names it; only these three fields have one, any
 * other field's `too_large` is beyond its own bound.
 */
function issueKey(field: InputField, value: string, code: PageFieldCode): DepreciationKey {
  const withinOwn = code === "too_large" && Number(value) <= Number(limitsOf(field).max);
  if (!withinOwn) return `depreciation.issue.${code}`;
  return field === "residualValue"
    ? "depreciation.issue.belowCost"
    : "depreciation.issue.aboveTotal";
}

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function FieldInput({ field, value, code, language, t, onChange }: Props) {
  const id = `depreciation-${field}`;
  const limits = limitsOf(field);
  const shown = (limit: string) => (whole(field) ? limit : decimalText(limit, language));
  return (
    <div className="depreciation-field">
      <label htmlFor={id}>{t(`depreciation.field.${field}`)}</label>
      <input
        id={id}
        inputMode={whole(field) ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {t(issueKey(field, value, code), { min: shown(limits.min), max: shown(limits.max) })}
        </span>
      )}
    </div>
  );
}
