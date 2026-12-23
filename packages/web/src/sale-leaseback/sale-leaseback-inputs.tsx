import {
  type SaleLeasebackFieldCode,
  type SaleLeasebackNumberField,
  saleLeasebackFieldRange,
  saleLeasebackTransfers,
} from "@erp/core/contracts/sale-leaseback";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { SaleLeasebackText } from "./sale-leaseback-labels.ts";
import type { SaleLeasebackState } from "./use-sale-leaseback.ts";

type Shown = {
  state: SaleLeasebackState;
  language: Language;
  t: SaleLeasebackText;
};

/** The two groups and their numbers; the transfer's choice comes first in its group. */
const groups = {
  transfer: ["carryingAmount", "fairValue", "price"],
  leaseback: ["annualRent", "term", "discountRate"],
} as const satisfies Record<string, readonly SaleLeasebackNumberField[]>;

type Group = keyof typeof groups;

/** A value's problem; the bounds come from the core. */
function issueText(field: SaleLeasebackNumberField, code: SaleLeasebackFieldCode, shown: Shown) {
  const { language, t } = shown;
  if (code === "required") return t("slb.issue.required");
  if (code === "invalid") return t("slb.issue.invalid");
  const [min, max] = saleLeasebackFieldRange(field);
  return t("slb.issue.range", { min: decimalText(min, language), max: decimalText(max, language) });
}

export const fieldId = (field: string) => `slb-${field}`;

/** One labelled value and its problem, read out by `role="alert"`; the term takes whole years. */
function ValueInput({ field, ...shown }: Shown & { field: SaleLeasebackNumberField }) {
  const { state, t } = shown;
  const id = fieldId(field);
  const code = state.issues.get(field);
  return (
    <div className="slb-field">
      <label htmlFor={id}>{t(`slb.${field}`)}</label>
      <input
        id={id}
        inputMode={field === "term" ? "numeric" : "decimal"}
        aria-invalid={code ? true : undefined}
        aria-describedby={code ? `${id}-issue` : undefined}
        value={state.form[field]}
        onChange={(event) => state.set(field, event.target.value)}
      />
      {code && (
        <span id={`${id}-issue`} className="ui-error-text" role="alert">
          {issueText(field, code, shown)}
        </span>
      )}
    </div>
  );
}

/** FA-30's choice: one fieldset, two radios; Tab stops once and the arrow keys switch. */
function TransferChoice({ state, t }: Shown) {
  return (
    <fieldset className="slb-transfer">
      <legend>{t("slb.transfer")}</legend>
      {saleLeasebackTransfers.map((transfer) => (
        <label key={transfer} className="slb-radio">
          <input
            type="radio"
            name="slb-transfer"
            value={transfer}
            checked={state.form.transfer === transfer}
            onChange={() => state.setTransfer(transfer)}
          />
          {t(`slb.transfer.${transfer}`)}
        </label>
      ))}
    </fieldset>
  );
}

/** One group: its title, then its values. */
function FieldGroup({ group, ...shown }: Shown & { group: Group }) {
  return (
    <fieldset className="slb-group">
      <legend>{shown.t(`slb.group.${group}`)}</legend>
      {group === "transfer" && <TransferChoice {...shown} />}
      <div className="slb-fields">
        {groups[group].map((field) => (
          <ValueInput key={field} {...shown} field={field} />
        ))}
      </div>
    </fieldset>
  );
}

/** FAMA-88 (D1336): the choice and the six values in two groups in Tab order, and FA-43. */
export function SaleLeasebackInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card slb-inputs" aria-labelledby="slb-inputs">
      <h3 id="slb-inputs">{t("slb.inputs")}</h3>
      {(Object.keys(groups) as Group[]).map((group) => (
        <FieldGroup key={group} {...shown} group={group} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("slb.sample")}
        </button>
      </div>
    </section>
  );
}
