import type { SupportAllocationFieldCode } from "@erp/core/contracts/support-allocation";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "./page-text.ts";
import type { SupportText } from "./support-allocation-labels.ts";

/** A cost (0.00 to 999,999,999.99) or a share (0.00 to 100.00); each knows its bounds. */
export type DecimalKind = "cost" | "share";
type CellCode = Exclude<SupportAllocationFieldCode, "sum_not_100" | "production_share_required">;

const bounds = {
  cost: ["0.00", "999999999.99"],
  share: ["0.00", "100.00"],
} as const satisfies Record<DecimalKind, readonly [string, string]>;

/** A department as shown: its number (S1…, P1…) and its page-only name when there is one. */
export const departmentLabel = (code: string, name: string) =>
  name.trim() ? `${code} ${name.trim()}` : code;

/** A cell's problem with its bounds filled in. */
function issueText(code: CellCode, kind: DecimalKind, language: Language, t: SupportText) {
  const [min, max] = bounds[kind];
  return t(`support.issue.${code}`, {
    min: decimalText(min, language),
    max: decimalText(max, language),
  });
}

type Props = {
  id: string;
  label: string;
  kind: DecimalKind;
  value: string;
  code: SupportAllocationFieldCode | undefined;
  language: Language;
  t: SupportText;
  onChange: (value: string) => void;
};

/** One labelled decimal input and its problem right below it, read out by `role="alert"`. */
export function DecimalInput({ id, label, kind, value, code, language, t, onChange }: Props) {
  const cell = code === "sum_not_100" || code === "production_share_required" ? undefined : code;
  return (
    <div className="support-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        required
        aria-invalid={cell ? true : undefined}
        aria-describedby={cell ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {cell && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(cell, kind, language, t)}
        </span>
      )}
    </div>
  );
}
