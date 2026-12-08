import {
  type BondPayableField,
  type BondPayableFieldCode,
  bondPayableLimits,
} from "@erp/core/contracts/bond-payable";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BondPayableText } from "./bond-payable-labels.ts";

type Props = {
  field: BondPayableField;
  value: string;
  code: BondPayableFieldCode | undefined;
  /** The number of periods as typed: the conversion period's limit follows it. */
  periods: string;
  language: Language;
  t: BondPayableText;
  onChange: (value: string) => void;
};

const whole = (field: BondPayableField) => field === "periods" || field === "conversionPeriod";

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function Field({ field, value, code, periods, language, t, onChange }: Props) {
  const id = `bond-payable-${field}`;
  const limits = bondPayableLimits(field, periods);
  const shown = (limit: string) => (whole(field) ? limit : decimalText(limit, language));
  return (
    <div className="bond-payable-field">
      <label htmlFor={id}>{t(`bondPayable.field.${field}`)}</label>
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
          {t(`bondPayable.issue.${code}`, { min: shown(limits.min), max: shown(limits.max) })}
        </span>
      )}
    </div>
  );
}
