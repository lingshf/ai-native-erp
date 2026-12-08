import {
  type LeaseLiabilityField,
  type LeaseLiabilityFieldCode,
  leaseLiabilityLimits,
  leaseTimings,
} from "@erp/core/contracts/lease-liability";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import type { LeaseLiabilityText } from "./lease-liability-labels.ts";

type Common = {
  code: LeaseLiabilityFieldCode | undefined;
  language: Language;
  t: LeaseLiabilityText;
  onChange: (value: string) => void;
};

/** A field's problem, read out by `role="alert"`. */
function Issue({
  id,
  field,
  code,
  language,
  t,
}: Omit<Common, "onChange"> & { id: string; field: LeaseLiabilityField }) {
  if (!code) return null;
  const limits = field === "timing" ? { min: "", max: "" } : leaseLiabilityLimits(field);
  const shown = (value: string) => (field === "periods" ? value : decimalText(value, language));
  return (
    <span id={id} className="ui-error-text" role="alert">
      {t(`leaseLiability.issue.${code}`, { min: shown(limits.min), max: shown(limits.max) })}
    </span>
  );
}

/** One labelled text input and its problem right below it. */
export function Field({
  field,
  value,
  ...common
}: Common & { field: Exclude<LeaseLiabilityField, "timing">; value: string }) {
  const id = `lease-liability-${field}`;
  return (
    <div className="lease-liability-field">
      <label htmlFor={id}>{common.t(`leaseLiability.field.${field}`)}</label>
      <input
        id={id}
        inputMode={field === "periods" ? "numeric" : "decimal"}
        required
        aria-invalid={common.code ? true : undefined}
        aria-describedby={common.code ? `${id}-issue` : undefined}
        value={value}
        onChange={(event) => common.onChange(event.target.value)}
      />
      <Issue id={`${id}-issue`} field={field} {...common} />
    </div>
  );
}

/** The payment timing: two radios, neither chosen at first — there is no default (D1047). */
export function TimingField({ value, ...common }: Common & { value: string }) {
  const id = "lease-liability-timing";
  const { code, t } = common;
  return (
    <fieldset
      className="lease-liability-timing"
      aria-invalid={code ? true : undefined}
      aria-describedby={code ? `${id}-issue` : undefined}
    >
      <legend>{t("leaseLiability.field.timing")}</legend>
      {leaseTimings.map((timing) => (
        <label key={timing}>
          <input
            type="radio"
            name={id}
            value={timing}
            checked={value === timing}
            required
            onChange={() => common.onChange(timing)}
          />{" "}
          {t(`leaseLiability.timing.${timing}`)}
        </label>
      ))}
      <Issue id={`${id}-issue`} field="timing" {...common} />
    </fieldset>
  );
}
