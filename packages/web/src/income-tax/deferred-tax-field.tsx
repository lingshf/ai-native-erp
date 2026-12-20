import type { DeferredTaxField, DeferredTaxIssueCode } from "@erp/core/contracts/deferred-tax";
import { isDeferredTaxSignedField } from "@erp/core/contracts/deferred-tax";
import type { DeferredTaxKey, DeferredTaxText } from "./deferred-tax-labels.ts";

/** The issue keys that differ by field; any other code names its own message. */
const fieldMessages: Partial<
  Record<DeferredTaxField, Partial<Record<DeferredTaxIssueCode, DeferredTaxKey>>>
> = {
  taxRate: {
    too_large: "deferredTax.issue.too_large_rate",
    too_small: "deferredTax.issue.too_small_rate",
  },
  accountingProfit: { too_small: "deferredTax.issue.too_small_profit" },
};
const issueKey = (field: DeferredTaxField, code: DeferredTaxIssueCode): DeferredTaxKey =>
  fieldMessages[field]?.[code] ?? `deferredTax.issue.${code}`;

/** A field's problem right below it, read out by `role="alert"`. */
export function Issue({
  id,
  field,
  code,
  t,
}: { id: string; field: DeferredTaxField } & IssueProps) {
  if (!code) return null;
  return (
    <span id={id} className="ui-error-text" role="alert">
      {t(issueKey(field, code))}
    </span>
  );
}
type IssueProps = { code: DeferredTaxIssueCode | undefined; t: DeferredTaxText };

/** One text input and its problem; the label is given by the caller (visible or by `aria-label`). */
export function Field({
  id,
  label,
  field,
  value,
  code,
  t,
  onChange,
}: IssueProps & {
  id: string;
  label: string;
  field: DeferredTaxField;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <>
      <input
        id={id}
        aria-label={label}
        inputMode={isDeferredTaxSignedField(field) ? "text" : "decimal"}
        required
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <Issue id={`${id}-issue`} field={field} code={code} t={t} />
    </>
  );
}
