import type { InputHTMLAttributes } from "react";
import { FastTab } from "../ui/components/index.tsx";
import { ORDER_TEXT_MAX_LENGTH, type FieldErrors } from "../trade-orders/order-entry-fields.tsx";
import { OrderRoundingField } from "../trade-orders/order-general-tab.tsx";
import type { QuoteDraft } from "./quote-draft.ts";
import type { QT } from "./quote-model.ts";

type EditQuote = (change: Partial<QuoteDraft>) => void;
type HeaderPath = "quoteId" | "party" | "quoteDate" | "validUntil";

type QuoteFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  path: HeaderPath | "currency";
  label: string;
  errors: FieldErrors;
};

/** One labelled header input whose id and error text follow its contract path. */
function QuoteField({ path, label, errors, children, ...input }: QuoteFieldProps) {
  return (
    <div className="ui-field">
      <label htmlFor={`tquo-${path}`}>{label}</label>
      <input id={`tquo-${path}`} autoComplete="off" {...input} {...errors.props(path)} />
      {errors.text(path) ?? children}
    </div>
  );
}

const quoteSummary = (draft: QuoteDraft) =>
  [draft.quoteId.trim(), draft.party.trim(), `${draft.quoteDate} – ${draft.validUntil}`]
    .filter(Boolean)
    .join(" · ");

type QuoteGeneralTabProps = {
  t: QT;
  currency: string;
  draft: QuoteDraft;
  busy: boolean;
  errors: FieldErrors;
  onEdit: EditQuote;
};

export function QuoteGeneralTab({
  t,
  currency,
  draft,
  busy,
  errors,
  onEdit,
}: QuoteGeneralTabProps) {
  const text = (path: HeaderPath) => ({
    path,
    errors,
    value: draft[path],
    onChange: (event: { target: { value: string } }) => onEdit({ [path]: event.target.value }),
  });
  return (
    <FastTab id="tquo-general" title={t("tord.entry")} summary={quoteSummary(draft)}>
      <fieldset disabled={busy} className="ui-form-grid">
        <QuoteField
          label={t("tquo.quoteId")}
          maxLength={ORDER_TEXT_MAX_LENGTH}
          {...text("quoteId")}
        >
          <p className="ui-hint">{t("tord.codeHint")}</p>
        </QuoteField>
        <QuoteField
          label={t("tquo.customer")}
          list="tord-party-options"
          maxLength={ORDER_TEXT_MAX_LENGTH}
          {...text("party")}
        />
        <QuoteField
          label={t("tord.currency")}
          path="currency"
          errors={errors}
          readOnly
          value={currency}
        />
        <QuoteField label={t("tquo.quoteDate")} type="date" {...text("quoteDate")} />
        <QuoteField label={t("tquo.validUntil")} type="date" {...text("validUntil")} />
        <label className="ui-check" htmlFor="tquo-priceIncludesTax">
          <input
            id="tquo-priceIncludesTax"
            type="checkbox"
            checked={draft.priceIncludesTax}
            onChange={(event) => onEdit({ priceIncludesTax: event.target.checked })}
          />
          {t("tord.priceIncludesTax")}
        </label>
        <OrderRoundingField t={t} rounding={draft.rounding} onEdit={onEdit} />
      </fieldset>
    </FastTab>
  );
}
