import type { RevenueRecognitionFieldCode } from "@erp/core/contracts/revenue-recognition";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { RevenueKey, RevenueText } from "./revenue-recognition-labels.ts";

/** The amount and progress fields; each knows its bounds for the messages. */
export type AmountKind = "positive" | "nonNegative" | "progress";

type Props = {
  id: string;
  label: string;
  kind: AmountKind;
  value: string;
  code: RevenueRecognitionFieldCode | undefined;
  language: Language;
  t: RevenueText;
  onChange: (value: string) => void;
};

const bounds = {
  positive: ["0.01", "999999999.99"],
  nonNegative: ["0.00", "999999999.99"],
  progress: ["0.00", "100.00"],
} as const satisfies Record<AmountKind, readonly [string, string]>;

/** A problem's message; `not_applicable` says which field does not fit the method. */
export function issueText(
  code: RevenueRecognitionFieldCode,
  field: "progress" | "satisfied" | AmountKind,
  language: Language,
  t: RevenueText,
) {
  if (code === "not_applicable")
    return t(`revenue.issue.not_applicable.${field === "satisfied" ? "satisfied" : "progress"}`);
  const [min, max] = bounds[field === "satisfied" ? "progress" : field];
  const key = `revenue.issue.${code}` satisfies RevenueKey;
  return t(key, { min: decimalText(min, language), max: decimalText(max, language) });
}

/** One labelled decimal input and its problem right below it, read out by `role="alert"`. */
export function AmountInput({ id, label, kind, value, code, language, t, onChange }: Props) {
  return (
    <div className="revenue-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(code, kind, language, t)}
        </span>
      )}
    </div>
  );
}
