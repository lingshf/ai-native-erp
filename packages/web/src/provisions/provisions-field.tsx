import type { ProvisionFieldCode } from "@erp/core/contracts/provisions";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProvisionsText } from "./provisions-labels.ts";

/** How a field reads and its bounds: an amount, a percentage or a whole number of years. */
export type FieldKind = "amount" | "percent" | "years";

const bounds = {
  amount: ["0.00", "999999999.99"],
  percent: ["0", "100"],
  years: ["0", "30"],
} as const satisfies Record<FieldKind, readonly [string, string]>;

/** A field's problem with its bounds filled in; `sum` is shown by the outcome rows instead. */
function issueText(
  code: ProvisionFieldCode,
  kind: FieldKind,
  language: Language,
  t: ProvisionsText,
) {
  const [min, max] = bounds[kind];
  const params = { min: decimalText(min, language), max: decimalText(max, language) };
  if (code === "required") return t("prov.issue.required");
  if (code === "order") return t("prov.issue.order");
  if (code === "sum") return t("prov.issue.sum");
  if (kind === "years") return t("prov.issue.wholeRange", params);
  if (code === "invalid") return t("prov.issue.invalid");
  return t("prov.issue.range", params);
}

type Props = {
  id: string;
  /** A visible label, or the ids of the row and column headers naming a table cell. */
  label: string | { readonly labelledBy: string };
  kind: FieldKind;
  value: string;
  code: ProvisionFieldCode | undefined;
  language: Language;
  t: ProvisionsText;
  onChange: (value: string) => void;
};

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
export function NumberInput({ id, label, kind, value, code, language, t, onChange }: Props) {
  return (
    <div className="prov-field">
      {typeof label === "string" && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        aria-labelledby={typeof label === "string" ? undefined : label.labelledBy}
        inputMode={kind === "years" ? "numeric" : "decimal"}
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
