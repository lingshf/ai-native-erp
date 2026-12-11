import type { JointProductsFieldCode } from "@erp/core/contracts/joint-products";
import type { Language } from "../ui/labels.ts";
import type { JointText } from "./joint-products-labels.ts";
import { decimalText } from "./page-text.ts";

/** A cost (0.00 to 999,999,999.99), a unit price (0.01 to 999,999.99) or a whole quantity. */
export type FieldKind = "cost" | "price" | "quantity";
type CellCode = Exclude<JointProductsFieldCode, "nrv_not_positive">;

const bounds = {
  cost: ["0.00", "999999999.99"],
  price: ["0.01", "999999.99"],
  quantity: ["1", "99999999"],
} as const satisfies Record<FieldKind, readonly [string, string]>;

/** A product as shown: its number (J1…) and its page-only name when there is one. */
export const productLabel = (index: number, name: string) =>
  name.trim() ? `J${index + 1} ${name.trim()}` : `J${index + 1}`;

/** A cell's problem with its bounds filled in; a quantity's range reads as one rule. */
function issueText(code: CellCode, kind: FieldKind, language: Language, t: JointText) {
  const [min, max] = bounds[kind];
  const params = { min: decimalText(min, language), max: decimalText(max, language) };
  const range = code === "out_of_range" || code === "too_large";
  return t(kind === "quantity" && range ? "joint.issue.quantity" : `joint.issue.${code}`, params);
}

type Props = {
  id: string;
  label: string;
  kind: FieldKind;
  value: string;
  code: JointProductsFieldCode | undefined;
  required?: boolean;
  language: Language;
  t: JointText;
  onChange: (value: string) => void;
};

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
export function NumberInput({ id, label, kind, value, code, required = true, ...rest }: Props) {
  const cell = code === "nrv_not_positive" ? undefined : code;
  return (
    <div className="joint-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={kind === "quantity" ? "numeric" : "decimal"}
        required={required}
        aria-invalid={cell ? true : undefined}
        aria-describedby={cell ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => rest.onChange(event.target.value)}
      />
      {cell && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(cell, kind, rest.language, rest.t)}
        </span>
      )}
    </div>
  );
}
