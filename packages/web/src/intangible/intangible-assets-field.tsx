import {
  type IntangibleAssetField,
  type IntangibleAssetFieldCode,
  MAX_LIFE_YEARS,
} from "@erp/core/contracts/intangible-asset";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { IntangibleKey, IntangibleText } from "./intangible-assets-labels.ts";

type Props = {
  id: string;
  label: string;
  field: IntangibleAssetField;
  value: string;
  code: IntangibleAssetFieldCode | undefined;
  language: Language;
  t: IntangibleText;
  onChange: (value: string) => void;
};

/** The largest whole number a field takes; the test's year is bounded by the life (or 50). */
const wholeMax: Partial<Record<IntangibleAssetField, number>> = {
  lifeYears: MAX_LIFE_YEARS,
  startMonth: 12,
  impairmentYear: MAX_LIFE_YEARS,
};

/** A problem's message with its bounds: amounts 0.00 to 999,999,999.99, whole numbers 1 to max. */
export function issueText(
  code: IntangibleAssetFieldCode,
  field: IntangibleAssetField,
  language: Language,
  t: IntangibleText,
) {
  const key = `intangible.issue.${code}` satisfies IntangibleKey;
  return t(key, {
    min: decimalText("0.00", language),
    max: wholeMax[field] ?? decimalText("999999999.99", language),
  });
}

/** One labelled input and its problem right below it, read out by `role="alert"`. */
export function IntangibleInput({ id, label, field, value, code, language, t, onChange }: Props) {
  const amount = !(field in wholeMax);
  return (
    <div className="intangible-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={amount ? "decimal" : "numeric"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(code, field, language, t)}
        </span>
      )}
    </div>
  );
}
