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

const amount = (field: InputField): field is AmountField =>
  field === "cost" || field === "residualValue" || field === "usefulLifeYears";
const whole = (field: InputField) => field !== "cost" && field !== "residualValue";
const limitsOf = (field: InputField) =>
  amount(field) ? fixedAssetDepreciationLimits(field) : unitsLimits(field);

/** A `too_large` within the field's own bound is the cross-field rule, named by its own message. */
const crossFieldKey: Partial<Record<InputField, DepreciationKey>> = {
  residualValue: "depreciation.issue.belowCost",
  priorUnits: "depreciation.issue.aboveTotal",
  periodUnits: "depreciation.issue.aboveRemaining",
};

/**
 * Core reports a residual value at or above the cost (D1086 case 6), prior units above the total
 * and the period's above what is left (D1091 case 5) as `too_large`; within the field's own bound
 * that is the cross-field rule, so the message names it.
 */
function issueKey(field: InputField, value: string, code: PageFieldCode): DepreciationKey {
  const cross = crossFieldKey[field];
  const withinOwn = code === "too_large" && Number(value) <= Number(limitsOf(field).max);
  return cross && withinOwn ? cross : `depreciation.issue.${code}`;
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
