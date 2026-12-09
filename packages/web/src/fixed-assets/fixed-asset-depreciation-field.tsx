import {
  type FixedAssetDepreciationFieldCode,
  fixedAssetDepreciationLimits,
} from "@erp/core/contracts/fixed-asset-depreciation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DepreciationKey, DepreciationText } from "./fixed-asset-depreciation-labels.ts";

export type AmountField = "cost" | "residualValue" | "usefulLifeYears";
type Props = {
  field: AmountField;
  value: string;
  code: FixedAssetDepreciationFieldCode | undefined;
  language: Language;
  t: DepreciationText;
  onChange: (value: string) => void;
};

const whole = (field: AmountField) => field === "usefulLifeYears";

/**
 * Core reports a residual value at or above the cost as `too_large`; within its own bounds that is
 * the cross-field rule, so the message says it must be less than the cost (D1086 case 6).
 */
function issueKey(field: AmountField, value: string, code: FixedAssetDepreciationFieldCode) {
  const { max } = fixedAssetDepreciationLimits(field);
  const belowCost =
    field === "residualValue" && code === "too_large" && Number(value) <= Number(max);
  return (
    belowCost ? "depreciation.issue.belowCost" : `depreciation.issue.${code}`
  ) satisfies DepreciationKey;
}

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function AmountInput({ field, value, code, language, t, onChange }: Props) {
  const id = `depreciation-${field}`;
  const limits = fixedAssetDepreciationLimits(field);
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
