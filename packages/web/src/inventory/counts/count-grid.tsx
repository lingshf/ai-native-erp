import type { KeyboardEvent } from "react";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { formatMicros } from "../inventory-format.ts";
import { type DraftLine, difference, isSurplus } from "./count-draft.ts";

export const GRID_PAGE = 100;

/** A signed quantity always shows its sign, so a difference never relies on colour (§16.12). */
export const signedMicros = (micros: number, language: Language) =>
  `${micros > 0 ? "+" : ""}${formatMicros(micros, language)}`;

/**
 * §16.12 keyboard: Enter moves to the next row's counted input, Shift+Enter to the previous one;
 * the page's last row stays put (paging is the page buttons' job).
 */
function moveOnEnter(
  event: KeyboardEvent<HTMLInputElement>,
  index: number,
  first: number,
  last: number,
) {
  if (event.key !== "Enter") return;
  event.preventDefault();
  const target = event.shiftKey ? index - 1 : index + 1;
  if (target >= first && target <= last)
    document.getElementById(`count-counted-${target}`)?.focus();
}

type GridProps = {
  language: Language;
  t: InventoryText;
  lines: readonly DraftLine[];
  page: number;
  onPage: (page: number) => void;
  onChange: (index: number, patch: Partial<DraftLine>) => void;
  onRemove: (index: number) => void;
};

function GridRow({
  language,
  t,
  line,
  index,
  first,
  last,
  onChange,
  onRemove,
}: Omit<GridProps, "lines" | "page" | "onPage"> & {
  line: DraftLine;
  index: number;
  first: number;
  last: number;
}) {
  const diff = difference(line);
  const surplus = isSurplus(line);
  return (
    <tr>
      <th scope="row">{line.product}</th>
      <td>{line.name}</td>
      <td className="num">{line.book === null ? "—" : formatMicros(line.book, language)}</td>
      <td className="num">
        <input
          id={`count-counted-${index}`}
          aria-label={`${t("inv.count.counted")} ${line.product}`}
          inputMode="decimal"
          value={line.counted}
          onChange={(event) => onChange(index, { counted: event.target.value.trim() })}
          onKeyDown={(event) => moveOnEnter(event, index, first, last)}
        />
      </td>
      <td className="num">{diff === null ? "—" : signedMicros(Number(diff), language)}</td>
      <td className="num">
        <input
          id={`count-cost-${index}`}
          aria-label={`${t("inv.count.surplusCost")} ${line.product}`}
          inputMode="decimal"
          disabled={!surplus}
          value={surplus ? line.surplusCost : ""}
          onChange={(event) => onChange(index, { surplusCost: event.target.value.trim() })}
        />
      </td>
      <td>
        <button type="button" className="btn btn-secondary" onClick={() => onRemove(index)}>
          {t("inv.count.remove")}
        </button>
      </td>
    </tr>
  );
}

const columns = [
  "inv.product",
  "inv.name",
  "inv.count.book",
  "inv.count.counted",
  "inv.count.difference",
  "inv.count.surplusCost",
] as const;

/** The draft lines, 100 per page. */
export function CountGrid({ lines, page, onPage, ...row }: GridProps) {
  const pages = Math.max(1, Math.ceil(lines.length / GRID_PAGE));
  const first = page * GRID_PAGE;
  const last = Math.min(lines.length, first + GRID_PAGE) - 1;
  return (
    <>
      <div className="grid-wrap">
        <table className="grid" aria-label={row.t("inv.tab.counts")}>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key} scope="col">
                  {row.t(key)}
                </th>
              ))}
              <th scope="col" />
            </tr>
          </thead>
          <tbody>
            {lines.slice(first, last + 1).map((line, offset) => (
              <GridRow
                key={line.product}
                {...row}
                line={line}
                index={first + offset}
                first={first}
                last={last}
              />
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page === 0}
            onClick={() => onPage(page - 1)}
          >
            {row.t("inv.count.previous")}
          </button>
          <span>
            {page + 1} / {pages}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page + 1 >= pages}
            onClick={() => onPage(page + 1)}
          >
            {row.t("inv.count.next")}
          </button>
        </div>
      )}
    </>
  );
}
