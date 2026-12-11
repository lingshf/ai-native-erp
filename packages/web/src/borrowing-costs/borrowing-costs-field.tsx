import type { BorrowingCostsFieldCode } from "@erp/core/contracts/borrowing-costs";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BorrowingCostsText } from "./borrowing-costs-labels.ts";

/** How a field reads and its bounds: a month, an amount from 0.00 or 0.01, or a percentage. */
export type FieldKind = "month" | "amount" | "positive" | "percent";

const bounds = {
  month: ["1", "12"],
  amount: ["0.00", "999999999.99"],
  positive: ["0.01", "999999999.99"],
  percent: ["0", "100"],
} as const satisfies Record<FieldKind, readonly [string, string]>;

/** A field's problem with its bounds filled in; `order` names which month comes first. */
function issueText(
  code: BorrowingCostsFieldCode,
  kind: FieldKind,
  path: string,
  language: Language,
  t: BorrowingCostsText,
) {
  const [min, max] = bounds[kind];
  const params = { min: decimalText(min, language), max: decimalText(max, language) };
  if (code === "required") return t("bc.issue.required");
  if (code === "order") return t(path === "end" ? "bc.issue.orderEnd" : "bc.issue.orderTo");
  if (code === "outside") return t("bc.issue.outside");
  if (code === "idle_rate") return t("bc.issue.idleRate");
  if (kind === "month") return t("bc.issue.month", params);
  if (code === "invalid") return t("bc.issue.invalid");
  return t("bc.issue.range", params);
}

type Props = {
  /** The issue path, e.g. `expenditures.2.month`; the input's id is derived from it. */
  path: string;
  /** A visible label, or the ids of the row and column headers naming a table cell. */
  label: string | { readonly labelledBy: string };
  kind: FieldKind;
  value: string;
  code: BorrowingCostsFieldCode | undefined;
  language: Language;
  t: BorrowingCostsText;
  onChange: (value: string) => void;
};

export const fieldId = (path: string) => `bc-${path.replaceAll(".", "-")}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
export function NumberInput({ path, label, kind, value, code, language, t, onChange }: Props) {
  const id = fieldId(path);
  return (
    <div className="bc-field">
      {typeof label === "string" && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        aria-labelledby={typeof label === "string" ? undefined : label.labelledBy}
        inputMode={kind === "month" ? "numeric" : "decimal"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(code, kind, path, language, t)}
        </span>
      )}
    </div>
  );
}
