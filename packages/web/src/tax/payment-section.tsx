import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { lastDay, periodFrom } from "./tax-address.ts";
import { useOneClick } from "./tax-actions.ts";
import { Field, Problem, type TaxPage } from "./tax-parts.tsx";
import { preparePayment } from "./tax-writes.ts";

/** The typed amount in minor units, or null unless it is positive with at most `scale` decimals. */
export function minorOf(text: string, scale: number): number | null {
  const match = /^(\d+)(?:\.(\d+))?$/u.exec(text.trim());
  const fraction = match?.[2] ?? "";
  if (!match || fraction.length > scale) return null;
  const minor = Number(`${match[1]}${fraction.padEnd(scale, "0")}`);
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

/** Registers a payment of the payable; the date starts at the end of the page's tax period. */
export function PaymentSection({ page }: { page: TaxPage }) {
  const { company, t } = page;
  const [params] = useSearchParams();
  const [date, setDate] = useState(() => lastDay(periodFrom(params).period));
  const [amount, setAmount] = useState("");
  const [recorded, setRecorded] = useState("");
  const amountMinor = minorOf(amount, company.scale);
  const body = { company: company.code, accountingDate: date, amountMinor: amountMinor ?? 0 };
  const register = useOneClick(
    `${date}|${amount}`,
    (signal) => preparePayment(body, signal),
    (answer) => {
      setAmount("");
      setRecorded(answer.event?.eventId ?? "");
    },
    company.code,
  );
  const invalid = amount !== "" && amountMinor === null;
  return (
    <section aria-labelledby="tax-payment-title">
      <h3 id="tax-payment-title">{t("tax.payment")}</h3>
      <Field id="tax-payment-date" label={t("tax.preview.accountingDate")}>
        <input
          id="tax-payment-date"
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </Field>
      <Field id="tax-payment-amount" label={t("tax.amount")}>
        <input
          id="tax-payment-amount"
          inputMode="decimal"
          value={amount}
          aria-invalid={invalid}
          aria-describedby={invalid ? "tax-payment-amount-error" : undefined}
          onChange={(event) => {
            setRecorded("");
            setAmount(event.target.value);
          }}
        />
      </Field>
      {invalid && (
        <p id="tax-payment-amount-error" className="ui-error-text">
          {t("tax.error.amount", { scale: company.scale })}
        </p>
      )}
      {register.error !== null && (
        <Problem page={page} error={register.error} onRetry={register.retry} />
      )}
      {recorded && <p role="status">{t("tax.recorded", { event: recorded })}</p>}
      <button
        type="button"
        className="btn btn-primary"
        disabled={register.pending || amountMinor === null || !date}
        onClick={register.run}
      >
        {t("tax.pay")}
      </button>
    </section>
  );
}
