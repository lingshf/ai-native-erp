import { useState } from "react";
import type { FxRateDto } from "@erp/core/contracts/fx";
import type { InterpretTarget, PanelState } from "../ai-interpret/use-interpret.ts";
import { correctedBy, type useRates } from "./use-rates.ts";

type Rates = ReturnType<typeof useRates>;
/** The row whose ✦ was pressed open, its list, and the last state its panel reported (D1106). */
type Open = { id: string; list: string; row: FxRateDto; state: PanelState };
/** The row a refresh after a 409 took off the loaded pages, within one company and filter. */
type Missing = { list: string; validFrom: string; version: number };

const rowId = (row: Pick<FxRateDto, "validFrom" | "version">) => `${row.validFrom}.${row.version}`;
const loading: PanelState = { open: true, pending: false, answered: null, error: null };

/**
 * AI-28 (D1105 §5, §6): the rate table's interpret state. A row owns the one panel from the click
 * that opens it (D1115 `onToggle`), before the panel loads, until it closes or leaves the list;
 * after that the panel's reports (`onPanel`) keep it current. `list` names the company and filter,
 * so a row's button key and the 409 recovery hint belong to one list.
 */
export function useRateInterpret(company: string, list: string, rates: Rates) {
  const [claimed, setOpen] = useState<Open | null>(null);
  // The 409 state the user answered with "Refresh list"; a new send reports a new state.
  const [refreshed, setRefreshed] = useState<PanelState | null>(null);
  const [missing, setMissing] = useState<Missing | null>(null);
  const listed = (id: string) => rates.rows.some((row) => rowId(row) === id);
  // A button that unmounts before its panel loads reports nothing, so its claim ends with its row.
  const open = claimed?.list === list && listed(claimed.id) ? claimed : null;
  if (claimed && !open) setOpen(null);
  const loaded = missing && listed(rowId(missing));
  if (missing && missing.list !== list) setMissing(null);

  const targetOf = (row: FxRateDto): InterpretTarget => ({
    company,
    month: row.validFrom.slice(0, 7),
    scope: {
      kind: "fxRate",
      type: row.type,
      currency: row.currency,
      validFrom: row.validFrom,
      version: row.version,
      correctedByShown: correctedBy(row, rates.highest),
    },
  });
  /** Opening: `state` is the panel's report, or `loading` when the click claims the row. */
  const report = (row: FxRateDto, state: PanelState) => {
    const id = rowId(row);
    if (state.open && open?.id !== id) setMissing(null);
    if (state.open) setOpen({ id, list, row, state });
    else setOpen((current) => (current?.id === id ? null : current));
  };
  const onToggle = (row: FxRateDto) => (opened: boolean) =>
    report(row, opened ? loading : { ...loading, open: false });
  const onPanel = (row: FxRateDto) => (state: PanelState) => report(row, state);
  /** Why the row's ✦ is unavailable, or undefined when it may be pressed. */
  const blockedOf = (row: FxRateDto, words: { busy: string; pending: string }) => {
    if (!open) return undefined;
    if (open.id !== rowId(row)) return words.busy;
    return open.state.pending ? words.pending : undefined;
  };
  const answered = open?.state.answered?.scope;
  const changed =
    open !== null &&
    answered?.kind === "fxRate" &&
    answered.correctedByShown !== correctedBy(open.row, rates.highest);
  const stale = open?.state.error === "conflict" && open.state !== refreshed;
  const refresh = () => {
    if (!open) return;
    setRefreshed(open.state);
    void rates.reload();
    setMissing({ list, validFrom: open.row.validFrom, version: open.row.version });
  };
  return {
    keyOf: (row: FxRateDto) => `${list}|${rowId(row)}`,
    targetOf,
    onToggle,
    onPanel,
    blockedOf,
    changed,
    stale,
    refresh,
    missing: loaded ? null : missing,
  };
}
export type RateInterpret = ReturnType<typeof useRateInterpret>;
