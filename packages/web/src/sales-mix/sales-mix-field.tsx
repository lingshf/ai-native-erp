import type { SalesMixFieldCode } from "@erp/core/contracts/sales-mix";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SalesMixText } from "./sales-mix-labels.ts";

/** A unit price or cost, a whole mix count, or a total amount (F and T). */
export type FieldKind = "unit" | "mix" | "amount";

const bounds = {
  unit: ["0.00", "999999.99"],
  mix: ["1", "999"],
  amount: ["0.00", "999999999.99"],
} as const satisfies Record<FieldKind, readonly [string, string]>;

/** A filled field's problem; blank fields are never marked, so `required` does not reach here. */
function issueText(code: SalesMixFieldCode, kind: FieldKind, language: Language, t: SalesMixText) {
  if (code === "out_of_range") {
    const [min, max] = bounds[kind];
    return t("sm.issue.range", {
      min: decimalText(min, language),
      max: decimalText(max, language),
    });
  }
  return t(kind === "mix" ? "sm.issue.whole" : "sm.issue.amount");
}

type Props = {
  /** The issue path, e.g. `products.2.mix`; the input's id is derived from it. */
  path: string;
  /** A visible label, or the ids of the row and column headers naming a table cell. */
  label: string | { readonly labelledBy: string };
  kind: FieldKind;
  value: string;
  code: SalesMixFieldCode | undefined;
  language: Language;
  t: SalesMixText;
  onChange: (value: string) => void;
};

export const fieldId = (path: string) => `sm-${path.replaceAll(".", "-")}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
export function NumberInput({ path, label, kind, value, code, language, t, onChange }: Props) {
  const id = fieldId(path);
  return (
    <div className="sm-field">
      {typeof label === "string" && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        aria-labelledby={typeof label === "string" ? undefined : label.labelledBy}
        inputMode={kind === "mix" ? "numeric" : "decimal"}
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
