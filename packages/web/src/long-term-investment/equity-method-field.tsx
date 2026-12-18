import {
  type EquityMethodField,
  type EquityMethodFieldCode,
  equityMethodLimits,
} from "@erp/core/contracts/equity-method";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { EquityMethodText } from "./equity-method-labels.ts";

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function Field({
  field,
  value,
  code,
  language,
  t,
  onChange,
}: {
  field: EquityMethodField;
  value: string;
  code: EquityMethodFieldCode | undefined;
  language: Language;
  t: EquityMethodText;
  onChange: (value: string) => void;
}) {
  const id = `equity-method-${field}`;
  const limits = equityMethodLimits(field);
  return (
    <div className="equity-method-field">
      <label htmlFor={id}>{t(`equityMethod.field.${field}`)}</label>
      <input
        id={id}
        inputMode={limits.min.startsWith("-") ? "text" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {t(`equityMethod.issue.${code}`, {
            min: decimalText(limits.min, language),
            max: decimalText(limits.max, language),
          })}
        </span>
      )}
    </div>
  );
}
