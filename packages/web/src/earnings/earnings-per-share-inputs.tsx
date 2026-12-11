import type { Language } from "../ui/labels.ts";
import { type FieldKind, MonthSelect, NumberInput } from "./earnings-per-share-field.tsx";
import type { HeadField, RowList } from "./earnings-per-share-form.ts";
import type { EpsKey, EpsText } from "./earnings-per-share-labels.ts";
import type { EarningsPerShareState } from "./use-earnings-per-share.ts";

type Shown = { state: EarningsPerShareState; language: Language; t: EpsText };
type FieldSpec = { readonly field: string; readonly kind: FieldKind; readonly label: EpsKey };

const headFields = [
  { field: "profit", kind: "signedAmount", label: "eps.profit" },
  { field: "preferredDividends", kind: "amount", label: "eps.preferredDividends" },
  { field: "openingShares", kind: "shares", label: "eps.openingShares" },
] as const satisfies readonly (FieldSpec & { field: HeadField })[];

/** Each list's typed fields in form order; a change's month is its select, before these. */
const rowFields = {
  changes: [{ field: "shares", kind: "signedShares", label: "eps.field.shares" }],
  options: [
    { field: "count", kind: "shares", label: "eps.field.count" },
    { field: "exercisePrice", kind: "price", label: "eps.field.exercisePrice" },
    { field: "averagePrice", kind: "price", label: "eps.field.averagePrice" },
  ],
  convertibles: [
    { field: "interest", kind: "amount", label: "eps.field.interest" },
    { field: "taxRate", kind: "taxRate", label: "eps.field.taxRate" },
    { field: "shares", kind: "shares", label: "eps.field.convertShares" },
  ],
} as const satisfies Record<RowList, readonly FieldSpec[]>;

const lists = ["changes", "options", "convertibles"] as const satisfies readonly RowList[];

/** A row as shown: a change by its number, an option as O1/O2 and a bond as C1/C2. */
export function rowCode(list: RowList, index: number, t: EpsText) {
  if (list === "changes") return t("eps.change", { n: index + 1 });
  return `${list === "options" ? "O" : "C"}${index + 1}`;
}

type RowProps = Shown & { list: RowList; index: number };

/** One row: its fields, a change's running-total problem, and its remove button. */
function RowFields({ list, index, state, language, t }: RowProps) {
  const row = state.form[list][index];
  if (!row) return null;
  const code = rowCode(list, index, t);
  const id = `eps-${list}-${index}`;
  // Only a change has a problem of its own: the running total after it is not positive.
  const rowIssue = state.issues.has(`${list}.${index}`);
  const values = row as unknown as Readonly<Record<string, string>>;
  return (
    <fieldset className="eps-row">
      <legend>{code}</legend>
      {"month" in row && (
        <MonthSelect
          id={`${id}-month`}
          label={t("eps.field.month")}
          value={row.month}
          language={language}
          onChange={(month) => state.setRow("changes", row.id, "month", month)}
        />
      )}
      {rowFields[list].map(({ field, kind, label }) => (
        <NumberInput
          key={field}
          id={`${id}-${field}`}
          label={t(label)}
          kind={kind}
          value={values[field] ?? ""}
          code={state.issues.get(`${list}.${index}.${field}`)}
          language={language}
          t={t}
          onChange={(value) => state.setRow(list, row.id, field, value)}
        />
      ))}
      {rowIssue && (
        <p className="ui-error-text eps-row-issue" role="alert">
          {t("eps.issue.shares_not_positive", { code })}
        </p>
      )}
      <div className="eps-row-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => state.removeRow(list, index)}
        >
          {t("eps.remove", { code })}
        </button>
      </div>
    </fieldset>
  );
}

/** A list's heading, its rows and its add button, disabled at the list's maximum. */
function RowGroup({ list, ...shown }: Shown & { list: RowList }) {
  const { state, t } = shown;
  return (
    <section className="eps-group" aria-labelledby={`eps-${list}`}>
      <h4 id={`eps-${list}`}>{t(`eps.${list}`)}</h4>
      {state.form[list].map((row, index) => (
        <RowFields key={row.id} list={list} index={index} {...shown} />
      ))}
      <div className="eps-row-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAdd(list)}
          onClick={() => state.addRow(list)}
        >
          {t(`eps.add.${list}`)}
        </button>
      </div>
    </section>
  );
}

/** FAMA-46 (D1135): profit, dividends and shares, then the three lists, and FA-23. */
export function EarningsPerShareInputsCard(shown: Shown) {
  const { state, language, t } = shown;
  return (
    <section className="card eps-inputs" aria-labelledby="eps-inputs">
      <h3 id="eps-inputs">{t("eps.inputs")}</h3>
      <div className="eps-head-fields">
        {headFields.map(({ field, kind, label }) => (
          <NumberInput
            key={field}
            id={`eps-${field}`}
            label={t(label)}
            kind={kind}
            value={state.form[field]}
            code={state.issues.get(field)}
            language={language}
            t={t}
            onChange={(value) => state.setHead(field, value)}
          />
        ))}
      </div>
      {lists.map((list) => (
        <RowGroup key={list} list={list} {...shown} />
      ))}
      <p className="eps-note">{t("eps.assumptions")}</p>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("eps.sample")}
        </button>
      </div>
    </section>
  );
}
