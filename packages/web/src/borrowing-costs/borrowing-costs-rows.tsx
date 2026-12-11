import { useEffect, useRef } from "react";
import type { Language } from "../ui/labels.ts";
import { type FieldKind, fieldId, NumberInput } from "./borrowing-costs-field.tsx";
import type { RowList } from "./borrowing-costs-form.ts";
import type { BorrowingCostsKey, BorrowingCostsText } from "./borrowing-costs-labels.ts";
import type { BorrowingCostsState, RowEditorView } from "./use-borrowing-costs.ts";

type Shown = { state: BorrowingCostsState; language: Language; t: BorrowingCostsText };
type Column = {
  readonly field: string;
  readonly kind: FieldKind;
  readonly header: BorrowingCostsKey;
};
type ListWords = Record<"heading" | "row" | "add" | "remove", BorrowingCostsKey>;

/** Each list's columns and words; the first column takes the focus. */
const lists = {
  general: {
    columns: [
      { field: "principal", kind: "positive", header: "bc.field.principal" },
      { field: "rate", kind: "percent", header: "bc.field.rate" },
    ],
    heading: "bc.general",
    row: "bc.generalRow",
    add: "bc.addGeneral",
    remove: "bc.removeGeneral",
  },
  expenditures: {
    columns: [
      { field: "month", kind: "month", header: "bc.field.month" },
      { field: "amount", kind: "positive", header: "bc.field.amount" },
    ],
    heading: "bc.expenditures",
    row: "bc.expenditureRow",
    add: "bc.addExpenditure",
    remove: "bc.removeExpenditure",
  },
} as const satisfies Record<RowList, ListWords & { columns: readonly Column[] }>;

const addId = (list: RowList) => `bc-${list}-add`;

/**
 * Moves the focus after the render that shows the change (S60 rule 24): to the first field of
 * the row at an index, or to the add button when no row is left. The clicked button may be gone.
 */
function useFocusAfter(list: RowList) {
  const pending = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (pending.current === undefined) return;
    document.getElementById(pending.current)?.focus();
    pending.current = undefined;
  });
  const first = lists[list].columns[0].field;
  return (index: number | undefined) => {
    pending.current = index === undefined ? addId(list) : fieldId(`${list}.${index}.${first}`);
  };
}

/** Where the row a key names sits once the row at `removed` is gone. */
function indexAfterRemoval(
  rows: RowEditorView["rows"],
  rowId: number | undefined,
  removed: number,
) {
  const index = rows.findIndex((row) => row.id === rowId);
  if (index < 0) return undefined;
  return index > removed ? index - 1 : index;
}

// A row's fields are named by its list's columns; the editor's own type checks the names.
const cellValue = (row: object, field: string) => (row as Record<string, string>)[field] ?? "";

type LineProps = Shown & {
  list: RowList;
  editor: RowEditorView;
  index: number;
  onRemove: () => void;
};

/** One row: its number as the row header, its two fields and its remove button. */
function RowLine({ list, editor, index, state, language, t, onRemove }: LineProps) {
  const words = lists[list];
  const row = editor.rows[index];
  if (!row) return null;
  const header = `bc-${list}-row-${row.id}`;
  return (
    <tr>
      <th scope="row" id={header} className="num">
        {t(words.row, { n: index + 1 })}
      </th>
      {words.columns.map(({ field, kind }) => (
        <td key={field}>
          <NumberInput
            path={`${list}.${index}.${field}`}
            label={{ labelledBy: `${header} bc-${list}-${field}` }}
            kind={kind}
            value={cellValue(row, field)}
            code={state.issues.get(`${list}.${index}.${field}`)}
            language={language}
            t={t}
            onChange={(value) => editor.set(row.id, field, value)}
          />
        </td>
      ))}
      <td>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!editor.canRemove}
          onClick={onRemove}
        >
          {t(words.remove, { n: index + 1 })}
        </button>
      </td>
    </tr>
  );
}

/**
 * FAMA-50 (D1149): the general borrowings (0 to 3 rows) or the expenditures (1 to 5 rows) as a
 * table of numbered rows, then the add button, disabled at the limit. Fields' ids and issues
 * follow the row's position. With no general borrowing a note says so instead of the table.
 */
export function RowTable(shown: Shown & { list: RowList }) {
  const { list, state, t } = shown;
  const focusAfter = useFocusAfter(list);
  const editor: RowEditorView = state[list];
  const words = lists[list];
  const remove = (index: number) => {
    const next = editor.remove(index);
    focusAfter(indexAfterRemoval(editor.rows, next, index));
  };
  return (
    <section className="bc-group" aria-labelledby={`bc-${list}`}>
      <h4 id={`bc-${list}`}>{t(words.heading)}</h4>
      {editor.rows.length === 0 ? (
        <p className="bc-note">{t("bc.noGeneral")}</p>
      ) : (
        <div className="card grid-wrap scroll-hint">
          <table className="grid bc-rows" aria-labelledby={`bc-${list}`}>
            <thead>
              <tr>
                <th scope="col" className="num">
                  #
                </th>
                {words.columns.map(({ field, header }) => (
                  <th key={field} scope="col" id={`bc-${list}-${field}`}>
                    {t(header)}
                  </th>
                ))}
                <td />
              </tr>
            </thead>
            <tbody>
              {editor.rows.map((row, index) => (
                <RowLine
                  key={row.id}
                  {...shown}
                  editor={editor}
                  index={index}
                  onRemove={() => remove(index)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="bc-actions">
        <button
          id={addId(list)}
          type="button"
          className="btn btn-secondary"
          disabled={!editor.canAdd}
          onClick={() => focusAfter(editor.add() === undefined ? undefined : editor.rows.length)}
        >
          {t(words.add)}
        </button>
      </div>
    </section>
  );
}
