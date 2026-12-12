import type { HighLowFieldCode } from "@erp/core/contracts/high-low";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { HighLowText } from "./high-low-labels.ts";

/** A whole-number activity (rows and the forecast) or a cost in yuan. */
export type FieldKind = "activity" | "cost";

const bounds = {
  activity: ["0", "999999999"],
  cost: ["0.00", "999999999.99"],
} as const satisfies Record<FieldKind, readonly [string, string]>;

/** A filled field's problem; blank fields are never marked, so `required` does not reach here. */
function issueText(code: HighLowFieldCode, kind: FieldKind, language: Language, t: HighLowText) {
  if (code === "out_of_range") {
    const [min, max] = bounds[kind];
    return t("hl.issue.range", {
      min: decimalText(min, language),
      max: decimalText(max, language),
    });
  }
  return t(kind === "activity" ? "hl.issue.whole" : "hl.issue.amount");
}

type Props = {
  /** The issue path, e.g. `rows.2.cost`; the input's id is derived from it. */
  path: string;
  /** A visible label, or the ids of the row and column headers naming a table cell. */
  label: string | { readonly labelledBy: string };
  kind: FieldKind;
  value: string;
  code: HighLowFieldCode | undefined;
  language: Language;
  t: HighLowText;
  onChange: (value: string) => void;
};

export const fieldId = (path: string) => `hl-${path.replaceAll(".", "-")}`;

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
export function NumberInput({ path, label, kind, value, code, language, t, onChange }: Props) {
  const id = fieldId(path);
  return (
    <div className="hl-field">
      {typeof label === "string" && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        aria-labelledby={typeof label === "string" ? undefined : label.labelledBy}
        inputMode={kind === "activity" ? "numeric" : "decimal"}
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
