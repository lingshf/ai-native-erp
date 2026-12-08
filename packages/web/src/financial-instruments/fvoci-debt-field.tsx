import type { FvociDebtFieldCode } from "@erp/core/contracts/fvoci-debt";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { FvociDebtText } from "./fvoci-debt-labels.ts";

/** A field's limits as the core states them; whole numbers are shown as typed, amounts grouped. */
export type FieldLimits = { readonly min: string; readonly max: string; readonly whole: boolean };

type Props = {
  id: string;
  label: string;
  value: string;
  code: FvociDebtFieldCode | undefined;
  limits: FieldLimits;
  language: Language;
  t: FvociDebtText;
  onChange: (value: string) => void;
};

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function FvociDebtField({ id, label, value, code, limits, language, t, onChange }: Props) {
  const shown = (limit: string) => (limits.whole ? limit : decimalText(limit, language));
  return (
    <div className="fvoci-debt-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={limits.whole ? "numeric" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {t(`fvociDebt.issue.${code}`, { min: shown(limits.min), max: shown(limits.max) })}
        </span>
      )}
    </div>
  );
}
