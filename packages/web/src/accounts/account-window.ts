import { useRef } from "react";
import { useVirtualizer, type Range, type VirtualItem } from "@tanstack/react-virtual";
import type { AccountDto } from "@erp/core/contracts/master-data";

/**
 * Virtual rows keep the open ✦ row mounted, so scrolling never closes its panel (D1104 ⑤). The
 * overscanned window is spelled out here: importing the library's default extractor would grow the
 * shared `_esm.js` chunk for every route.
 */
function keepRow(index: number) {
  return ({ startIndex, endIndex, overscan, count }: Range) => {
    const first = Math.max(startIndex - overscan, 0);
    const last = Math.min(endIndex + overscan, count - 1);
    const shown = Array.from({ length: Math.max(last - first + 1, 0) }, (_, at) => first + at);
    return index < 0 || shown.includes(index) ? shown : [...shown, index].sort((a, b) => a - b);
  };
}

/** Rendered rows, each with the unrendered height above it, so a pinned row keeps the scroll geometry. */
function windowRows(rows: readonly AccountDto[], items: readonly VirtualItem[]) {
  return items.map((item, at) => ({
    account: rows[item.index],
    index: item.index,
    gap: item.start - (items[at - 1]?.end ?? 0),
  }));
}

/**
 * The rows to render: every row up to 100, beyond that a 44 px virtual window that also keeps the
 * `pinned` (open ✦) row. `after` is the unrendered height below the last rendered row.
 */
export function useAccountWindow(rows: readonly AccountDto[], pinned: string | undefined) {
  const scroll = useRef<HTMLElement>(null);
  const virtual = rows.length > 100;
  const virtualizer = useVirtualizer({
    count: virtual ? rows.length : 0,
    getScrollElement: () => scroll.current,
    estimateSize: () => 44,
    overscan: 5,
    rangeExtractor: keepRow(rows.findIndex((row) => row.code === pinned)),
  });
  const measured = virtualizer.getVirtualItems();
  const visible = virtual
    ? windowRows(rows, measured)
    : rows.map((account, index) => ({ account, index, gap: 0 }));
  const after = virtual ? virtualizer.getTotalSize() - (measured.at(-1)?.end ?? 0) : 0;
  return { scroll, visible, after };
}

export type AccountWindow = ReturnType<typeof useAccountWindow>;
