import {
  isVariableCostingUnitsField,
  type VariableCostingField,
  type VariableCostingFieldCode,
  variableCostingLimits,
} from "@erp/core/contracts/variable-costing";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { VariableCostingKey, VariableCostingText } from "./variable-costing-labels.ts";

type Props = {
  field: VariableCostingField;
  value: string;
  code: VariableCostingFieldCode | undefined;
  language: Language;
  t: VariableCostingText;
  onChange: (value: string) => void;
};

/**
 * Core reports sales above beginning units plus units made as `too_large`; within the field's own
 * bound that is the cross-field rule, so the message names it (D1090 case 5).
 */
function issueKey(field: VariableCostingField, value: string, code: VariableCostingFieldCode) {
  const { max } = variableCostingLimits(field);
  const aboveAvailable =
    field === "salesUnits" &&
    code === "too_large" &&
    BigInt(value) <= BigInt(max.replaceAll(",", ""));
  return (
    aboveAvailable ? "variableCosting.issue.aboveAvailable" : `variableCosting.issue.${code}`
  ) satisfies VariableCostingKey;
}

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function VariableCostingInput({ field, value, code, language, t, onChange }: Props) {
  const id = `variable-costing-${field}`;
  const whole = isVariableCostingUnitsField(field);
  const limits = variableCostingLimits(field);
  const shown = (limit: string) =>
    whole ? limit : decimalText(limit.replaceAll(",", ""), language);
  return (
    <div className="variable-costing-field">
      <label htmlFor={id}>{t(`variableCosting.field.${field}`)}</label>
      <input
        id={id}
        inputMode={whole ? "numeric" : "decimal"}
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
