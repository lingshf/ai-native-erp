import {
  FAIR_VALUE_MAX_ROWS,
  type FairValueInvestmentFieldCode,
} from "@erp/core/contracts/fair-value-investment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { FairValueInvestmentText } from "./fair-value-investment-labels.ts";

type Props = {
  id: string;
  label: string;
  value: string;
  code: FairValueInvestmentFieldCode | undefined;
  limits: { readonly min: string; readonly max: string };
  language: Language;
  t: FairValueInvestmentText;
  onChange: (value: string) => void;
};

/** One labelled amount input and its problem right below it, read out by `role="alert"`. */
export function FairValueInvestmentField({
  id,
  label,
  value,
  code,
  limits,
  language,
  t,
  onChange,
}: Props) {
  return (
    <div className="fair-value-investment-field">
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
          {t(`fairValueInvestment.issue.${code}`, {
            min: decimalText(limits.min, language),
            max:
              code === "count_mismatch" ? FAIR_VALUE_MAX_ROWS : decimalText(limits.max, language),
          })}
        </span>
      )}
    </div>
  );
}
