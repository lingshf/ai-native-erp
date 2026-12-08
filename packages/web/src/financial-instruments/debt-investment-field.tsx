import {
  type DebtInvestmentField,
  type DebtInvestmentFieldCode,
  debtInvestmentLimits,
} from "@erp/core/contracts/debt-investment";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { DebtInvestmentText } from "./debt-investment-labels.ts";

type Props = {
  field: DebtInvestmentField;
  value: string;
  code: DebtInvestmentFieldCode | undefined;
  language: Language;
  t: DebtInvestmentText;
  onChange: (value: string) => void;
};

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function Field({ field, value, code, language, t, onChange }: Props) {
  const id = `debt-investment-${field}`;
  const limits = debtInvestmentLimits(field);
  const shown = (limit: string) => (field === "periods" ? limit : decimalText(limit, language));
  return (
    <div className="debt-investment-field">
      <label htmlFor={id}>{t(`debtInvestment.field.${field}`)}</label>
      <input
        id={id}
        inputMode={field === "periods" ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {t(`debtInvestment.issue.${code}`, { min: shown(limits.min), max: shown(limits.max) })}
        </span>
      )}
    </div>
  );
}
