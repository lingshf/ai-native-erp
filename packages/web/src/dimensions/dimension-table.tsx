import type { DimensionDto } from "@erp/core/contracts/dimensions";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { Fragment } from "react";
import type { RowSlot } from "../ai-interpret/use-row-panel.ts";
import type { Language } from "../ui/index.ts";
import type { PinnedWindow } from "../ui/pinned-window.ts";
import { SpacerRow } from "../ui/spacer-row.tsx";
import { DimensionInterpret, DimensionInterpretNote } from "./dimension-interpret.tsx";
import type { Kind, T } from "./dimension-types.ts";

type EditRow = (row: DimensionDto) => void;
/** What a row's ✦ needs: the company, the page's preferences and the list's one panel slot. */
export type InterpretRow = {
  company: CompanyDto;
  teaching: boolean;
  language: Language;
  slot: RowSlot;
};

const columns = ["dim.identifier", "dim.name", "master.active", "dim.edit"] as const;

function DimensionRow({
  row,
  index,
  onEdit,
  t,
  interpret,
}: {
  row: DimensionDto;
  index: number;
  onEdit: EditRow;
  t: T;
  interpret: InterpretRow;
}) {
  return (
    <tr aria-rowindex={index + 2} style={{ height: 44 }}>
      <td>{row.code}</td>
      <td>{"name" in row ? row.name : t(`dim.${row.kind}`)}</td>
      <td>
        <label className="ui-master-hit">
          <input
            type="checkbox"
            checked={row.active}
            disabled
            aria-label={`${t("master.active")} ${row.code}`}
          />
        </label>
      </td>
      <td style={{ whiteSpace: "nowrap" }}>
        <button
          type="button"
          className="btn btn-subtle btn-sm"
          aria-label={`${t("dim.edit")} ${row.code}`}
          onClick={() => onEdit(row)}
        >
          {t("dim.edit")}
        </button>{" "}
        <DimensionInterpret row={row} {...interpret} />
      </td>
    </tr>
  );
}

/** One kind's configuration rows: `view` is the pane's row window, `interpret.slot` its ✦ panel. */
export function DimensionTable({
  kind,
  rows,
  view,
  empty,
  onEdit,
  t,
  interpret,
}: {
  kind: Kind;
  rows: readonly DimensionDto[];
  view: PinnedWindow<DimensionDto>;
  empty: boolean;
  onEdit: EditRow;
  t: T;
  interpret: InterpretRow;
}) {
  const { scroll, visible, after } = view;
  return (
    <div className="card">
      <DimensionInterpretNote
        panel={interpret.slot.panel}
        rows={rows}
        language={interpret.language}
      />
      <section
        className="grid-wrap ui-master-scroll"
        ref={scroll}
        aria-label={t(`dim.${kind}`)}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Named virtual list must support keyboard scrolling.
        tabIndex={0}
      >
        <table className="grid" aria-label={t(`dim.${kind}`)} aria-rowcount={rows.length + 1}>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key} scope="col" style={key === "dim.edit" ? { width: 176 } : undefined}>
                  {t(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ row, index, gap }) => (
              <Fragment key={row.code}>
                <SpacerRow height={gap} columns={columns.length} />
                <DimensionRow {...{ row, index, onEdit, t, interpret }} />
              </Fragment>
            ))}
            <SpacerRow height={after} columns={columns.length} />
          </tbody>
        </table>
        {empty && <p className="empty-state">{t("dim.empty")}</p>}
      </section>
    </div>
  );
}
