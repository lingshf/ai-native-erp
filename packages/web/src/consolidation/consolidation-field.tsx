import {
  type ConsolidationEliminationField,
  type ConsolidationFieldCode,
  consolidationEliminationLimits,
} from "@erp/core/contracts/consolidation-elimination";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { ConsolidationText } from "./consolidation-labels.ts";

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function Field({
  field,
  value,
  code,
  language,
  t,
  onChange,
}: {
  field: ConsolidationEliminationField;
  value: string;
  code: ConsolidationFieldCode | undefined;
  language: Language;
  t: ConsolidationText;
  onChange: (value: string) => void;
}) {
  const id = `consolidation-${field}`;
  const limits = consolidationEliminationLimits(field);
  return (
    <div className="consolidation-field">
      <label htmlFor={id}>{t(`consolidation.field.${field}`)}</label>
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
          {t(`consolidation.issue.${code}`, {
            min: decimalText(limits.min, language),
            max: decimalText(limits.max, language),
          })}
        </span>
      )}
    </div>
  );
}
