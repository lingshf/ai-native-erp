import type { TradeDto } from "@erp/core/contracts/trade-master";
import { Fragment } from "react";
import { Badge } from "../ui/components/index.tsx";
import type { PinnedWindow } from "../ui/pinned-window.ts";
import { SpacerRow } from "../ui/spacer-row.tsx";
import { TradeInterpret, TradeInterpretNote, type TradeInterpretRow } from "./trade-interpret.tsx";
import type { T, TradeKind } from "./trade-master-types.ts";

const columns = ["trade.code", "trade.name", "master.active", "trade.edit"] as const;

type RowActions = {
  /** Edit waits while the editor is open. */
  editing: boolean;
  onEdit: (row: TradeDto) => void;
  t: T;
  interpret: TradeInterpretRow;
};

function TradeRow({
  row,
  index,
  editing,
  onEdit,
  t,
  interpret,
}: RowActions & { row: TradeDto; index: number }) {
  return (
    <tr aria-rowindex={index + 2} style={{ height: 44 }}>
      <td>{row.code}</td>
      <td>{row.data.name}</td>
      <td>
        {row.active ? (
          <Badge tone="success">{t("master.active")}</Badge>
        ) : (
          <span className="badge">{t("master.inactive")}</span>
        )}
      </td>
      <td style={{ whiteSpace: "nowrap" }}>
        <button
          type="button"
          className="btn btn-subtle btn-sm"
          aria-label={`${t("trade.edit")} ${row.code}`}
          disabled={editing}
          onClick={() => onEdit(row)}
        >
          {t("trade.edit")}
        </button>{" "}
        <TradeInterpret row={row} {...interpret} />
      </td>
    </tr>
  );
}

/** One kind's rows: `view` is the pane's row window, `interpret.slot` its one ✦ panel (D1167 ④). */
export function TradeTable({
  kind,
  rows,
  view,
  ...actions
}: RowActions & { kind: TradeKind; rows: readonly TradeDto[]; view: PinnedWindow<TradeDto> }) {
  const { t, interpret } = actions;
  const { scroll, visible, after } = view;
  return (
    <div className="card">
      <TradeInterpretNote panel={interpret.slot.panel} rows={rows} language={interpret.language} />
      <section
        className="grid-wrap ui-master-scroll"
        ref={scroll}
        aria-label={t(`trade.${kind}`)}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Named virtual list supports keyboard scrolling.
        tabIndex={0}
      >
        <table className="grid" aria-label={t(`trade.${kind}`)} aria-rowcount={rows.length + 1}>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key} scope="col" style={key === "trade.edit" ? { width: 176 } : undefined}>
                  {t(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(({ row, index, gap }) => (
              <Fragment key={row.code}>
                <SpacerRow height={gap} columns={columns.length} />
                <TradeRow row={row} index={index} {...actions} />
              </Fragment>
            ))}
            <SpacerRow height={after} columns={columns.length} />
          </tbody>
        </table>
      </section>
    </div>
  );
}
