import { useState } from "react";
import { inventoryBalanceSchema } from "@erp/core/contracts/inventory";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { MasterDataFailure, masterRequest } from "../../master-data-client.ts";
import { type Draft, type DraftLine, isDay } from "./count-draft.ts";
import { readOnHand } from "./use-counts.ts";

type Stock = Awaited<ReturnType<typeof readOnHand>>;
type Problem = { text: string } | { error: unknown };
type BookState = {
  draft: Draft;
  setDraft: (update: (old: Draft) => Draft) => void;
  show: (index: number, field: string) => void;
};
const lineOf = (product: string, name: string, book: number | null): DraftLine => ({
  product,
  name,
  book,
  counted: "",
  surplusCost: "",
});

/** Every product on hand on the count date, keeping what was already typed for it. */
function mergeOnHand(lines: readonly DraftLine[], stock: Stock) {
  const typed = new Map(lines.map((line) => [line.product, line]));
  const loaded = stock
    .filter((row) => row.quantityMicros !== 0)
    .map((row) => ({
      ...lineOf(row.product, row.name, row.quantityMicros),
      ...typed.get(row.product),
      name: row.name,
      book: row.quantityMicros,
    }));
  const extra = lines.filter((line) => !loaded.some((row) => row.product === line.product));
  return [...loaded, ...extra];
}

/**
 * The book of each line on the stock's date; unknown (null) when the product is not listed. A
 * line without its name (an AI-11 fill) takes the listed name.
 */
function rebook(lines: readonly DraftLine[], stock: Stock) {
  const rows = new Map(stock.map((row) => [row.product, row]));
  return lines.map((line) => ({
    ...line,
    name: line.name || (rows.get(line.product)?.name ?? ""),
    book: rows.get(line.product)?.quantityMicros ?? null,
  }));
}

/** How many book reads are in flight, and a wrapper that counts one until it settles. */
function useReading() {
  const [reading, setReading] = useState(0);
  const track = <T>(read: Promise<T>) => {
    setReading((count) => count + 1);
    return read.finally(() => setReading((count) => count - 1));
  };
  return { reading: reading > 0, track };
}

/**
 * The book reference quantities (§16.12): load on hand, add one product and change the count
 * date. Every read is for one date; a response for a date the draft has left is discarded, and a
 * date change clears every book until the new date's quantities arrive. `reading` is true while
 * any read is in flight, so a line is not classified (shortage or surplus) from a stale book.
 */
export function useBookReads(
  company: string,
  t: InventoryText,
  { draft, setDraft, show }: BookState,
  report: (problem: Problem) => void,
) {
  const { reading, track } = useReading();
  const fail = (error: unknown) => report({ error });
  const linesFor = (countDate: string, next: (lines: DraftLine[]) => DraftLine[]) =>
    setDraft((old) => (old.countDate === countDate ? { ...old, lines: next(old.lines) } : old));
  const loadOnHand = () => {
    const countDate = draft.countDate;
    return track(readOnHand(company, countDate)).then(
      (stock) => linesFor(countDate, (lines) => mergeOnHand(lines, stock)),
      fail,
    );
  };
  const reread = (countDate: string) => {
    if (!isDay(countDate) || !draft.lines.length) return;
    void track(readOnHand(company, countDate)).then(
      (stock) => linesFor(countDate, (lines) => rebook(lines, stock)),
      fail,
    );
  };
  const changeDate = (countDate: string) => {
    const unknown = (line: DraftLine) => ({ ...line, book: null });
    setDraft((old) => ({ ...old, countDate, lines: old.lines.map(unknown) }));
    reread(countDate);
  };
  const add = (product: string) => {
    const at = draft.lines.findIndex((line) => line.product === product);
    if (at >= 0) return show(at, `count-counted-${at}`);
    const countDate = draft.countDate;
    const query = new URLSearchParams({ company, asOf: countDate });
    track(
      masterRequest(
        `/api/v1/trade/inventory/${encodeURIComponent(product)}?${query}`,
        inventoryBalanceSchema,
      ),
    ).then(
      (row) =>
        setDraft((old) => {
          const book = old.countDate === countDate ? row.quantityMicros : null;
          return { ...old, lines: [...old.lines, lineOf(row.product, row.name, book)] };
        }),
      (error) =>
        error instanceof MasterDataFailure && error.status === 404
          ? report({ text: `${t("inv.detail.notFound")} · ${product}` })
          : fail(error),
    );
  };
  return { reading, loadOnHand, changeDate, add, refresh: () => reread(draft.countDate) };
}
