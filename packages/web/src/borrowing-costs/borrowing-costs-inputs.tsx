import type { ReactNode } from "react";
import type { Language } from "../ui/labels.ts";
import { type FieldKind, NumberInput } from "./borrowing-costs-field.tsx";
import type { FormField } from "./borrowing-costs-form.ts";
import type { BorrowingCostsKey, BorrowingCostsText } from "./borrowing-costs-labels.ts";
import { RowTable } from "./borrowing-costs-rows.tsx";
import type { BorrowingCostsState } from "./use-borrowing-costs.ts";

type Shown = { state: BorrowingCostsState; language: Language; t: BorrowingCostsText };
type FieldSpec = {
  readonly field: FormField;
  /** The core's issue path for the field. */
  readonly path: string;
  readonly kind: FieldKind;
  readonly label: BorrowingCostsKey;
};

const periodFields = [
  { field: "start", path: "start", kind: "month", label: "bc.start" },
  { field: "end", path: "end", kind: "month", label: "bc.end" },
] as const satisfies readonly FieldSpec[];

const interruptionFields = [
  { field: "interruptionFrom", path: "interruption.from", kind: "month", label: "bc.from" },
  { field: "interruptionTo", path: "interruption.to", kind: "month", label: "bc.to" },
] as const satisfies readonly FieldSpec[];

const specificFields = [
  { field: "principal", path: "specific.principal", kind: "amount", label: "bc.principal" },
  { field: "rate", path: "specific.rate", kind: "percent", label: "bc.rate" },
  { field: "idleYield", path: "specific.idleYield", kind: "percent", label: "bc.idleYield" },
] as const satisfies readonly FieldSpec[];

/** Labelled number inputs for the fields of the form itself (not of a row). */
function Fields({ fields, state, language, t }: Shown & { fields: readonly FieldSpec[] }) {
  return (
    <div className="bc-fields">
      {fields.map(({ field, path, kind, label }) => (
        <NumberInput
          key={field}
          path={path}
          label={t(label)}
          kind={kind}
          value={state.form[field]}
          code={state.issues.get(path)}
          language={language}
          t={t}
          onChange={(value) => state.setField(field, value)}
        />
      ))}
    </div>
  );
}

/** A titled group of the form; its note says what its fields mean. */
function Group(props: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section className="bc-group" aria-labelledby={props.id}>
      <h4 id={props.id}>{props.title}</h4>
      {props.note && <p className="bc-note">{props.note}</p>}
      {props.children}
    </section>
  );
}

/** The optional interruption: both months or neither, and whether it is abnormal. */
function Interruption(shown: Shown) {
  const { state, t } = shown;
  return (
    <Group id="bc-interruption" title={t("bc.interruption")} note={t("bc.interruptionNote")}>
      <Fields fields={interruptionFields} {...shown} />
      <label className="bc-check">
        <input
          type="checkbox"
          checked={state.form.abnormal}
          onChange={(event) => state.setAbnormal(event.target.checked)}
        />
        {t("bc.abnormal")}
      </label>
    </Group>
  );
}

/**
 * FAMA-50 (D1149): the page's fixed assumptions, then the capitalisation period, the
 * interruption, the specific borrowing, the general borrowings, the expenditures and FA-25.
 */
export function BorrowingCostsInputsCard(shown: Shown) {
  const { state, t } = shown;
  return (
    <section className="card bc-inputs" aria-labelledby="bc-inputs">
      <h3 id="bc-inputs">{t("bc.inputs")}</h3>
      <ul className="bc-note bc-assumptions">
        <li>{t("bc.assume.months")}</li>
        <li>{t("bc.assume.borrowings")}</li>
        <li>{t("bc.assume.start")}</li>
      </ul>
      <Group id="bc-period" title={t("bc.period")}>
        <Fields fields={periodFields} {...shown} />
      </Group>
      <Interruption {...shown} />
      <Group id="bc-specific" title={t("bc.specific")} note={t("bc.specificNote")}>
        <Fields fields={specificFields} {...shown} />
      </Group>
      <RowTable list="general" {...shown} />
      <RowTable list="expenditures" {...shown} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("bc.sample")}
        </button>
      </div>
    </section>
  );
}
