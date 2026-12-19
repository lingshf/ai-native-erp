import type { EarningsPerShareFieldCode } from "@erp/core/contracts/earnings-per-share";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { EpsKey, EpsText } from "./earnings-per-share-labels.ts";

/**
 * How a field reads and its bounds: a signed or unsigned amount, a price, a share count (signed
 * for a change) or a tax rate.
 */
export type FieldKind = "signedAmount" | "amount" | "price" | "shares" | "signedShares" | "taxRate";
type CellCode = Exclude<EarningsPerShareFieldCode, "shares_not_positive">;

const MAX_AMOUNT = "999999999.99";
const MAX_SHARES = "9999999999";
const bounds = {
  signedAmount: [`-${MAX_AMOUNT}`, MAX_AMOUNT],
  amount: ["0.00", MAX_AMOUNT],
  price: ["0.01", MAX_AMOUNT],
  shares: ["1", MAX_SHARES],
  signedShares: ["1", MAX_SHARES],
  taxRate: ["0", "100"],
} as const satisfies Record<FieldKind, readonly [string, string]>;

const whole = (kind: FieldKind) => kind === "shares" || kind === "signedShares";
/** The message key of a range problem for each kind. */
const rangeKey = {
  signedAmount: "eps.issue.range",
  amount: "eps.issue.range",
  price: "eps.issue.range",
  shares: "eps.issue.wholeRange",
  signedShares: "eps.issue.signedShares",
  taxRate: "eps.issue.taxRate",
} as const satisfies Record<FieldKind, EpsKey>;

/** A cell's problem with its bounds filled in. */
function issueText(code: CellCode, kind: FieldKind, language: Language, t: EpsText) {
  const [min, max] = bounds[kind];
  const params = { min: decimalText(min, language), max: decimalText(max, language) };
  if (code === "required") return t("eps.issue.required");
  if (code === "invalid") return t(whole(kind) ? "eps.issue.integer" : "eps.issue.invalid");
  return t(rangeKey[kind], params);
}

type Props = {
  id: string;
  label: string;
  kind: FieldKind;
  value: string;
  code: EarningsPerShareFieldCode | undefined;
  language: Language;
  t: EpsText;
  onChange: (value: string) => void;
};

/** One labelled number input and its problem right below it, read out by `role="alert"`. */
export function NumberInput({ id, label, kind, value, code, ...rest }: Props) {
  const cell = code === "shares_not_positive" ? undefined : code;
  return (
    <div className="eps-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={kind.startsWith("signed") ? "text" : whole(kind) ? "numeric" : "decimal"}
        required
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

const months = Array.from({ length: 12 }, (_, index) => index + 1);
const monthName = (month: number, language: Language) =>
  new Intl.DateTimeFormat(language, { month: "long" }).format(new Date(2026, month - 1, 1));

type MonthProps = {
  id: string;
  label: string;
  value: number;
  language: Language;
  onChange: (month: number) => void;
};

/** A change's month, January to December: a select, so it is never empty or out of range. */
export function MonthSelect({ id, label, value, language, onChange }: MonthProps) {
  return (
    <div className="eps-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {months.map((month) => (
          <option key={month} value={month}>
            {monthName(month, language)}
          </option>
        ))}
      </select>
    </div>
  );
}
