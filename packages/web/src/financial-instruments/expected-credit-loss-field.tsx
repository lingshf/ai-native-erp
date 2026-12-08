import type { ExpectedCreditLossFieldCode } from "@erp/core/contracts/expected-credit-loss";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ExpectedCreditLossText } from "./expected-credit-loss-labels.ts";

/** A field's limits as the core states them; whole numbers are shown as typed, amounts grouped. */
export type FieldLimits = { readonly min: string; readonly max: string; readonly whole: boolean };

type Props = {
  id: string;
  label: string;
  value: string;
  code: ExpectedCreditLossFieldCode | undefined;
  limits: FieldLimits;
  /** The period's closing gross carrying amount when the expected loss is above it (D1070 ②). */
  carrying?: string | undefined;
  language: Language;
  t: ExpectedCreditLossText;
  onChange: (value: string) => void;
};

/** The problem's text: above the carrying amount names it, else FIN-1's range. */
function issueText(code: ExpectedCreditLossFieldCode, { limits, carrying, language, t }: Props) {
  const shown = (limit: string) => (limits.whole ? limit : decimalText(limit, language));
  if (code === "too_large" && carrying !== undefined)
    return t("expectedCreditLoss.issue.above_carrying", { max: decimalText(carrying, language) });
  return t(`expectedCreditLoss.issue.${code}` as const, {
    min: shown(limits.min),
    max: shown(limits.max),
  });
}

/** One labelled text input and its problem right below it, read out by `role="alert"`. */
export function ExpectedCreditLossField(props: Props) {
  const { id, label, value, code, limits, onChange } = props;
  return (
    <div className="expected-credit-loss-field">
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
          {issueText(code, props)}
        </span>
      )}
    </div>
  );
}
