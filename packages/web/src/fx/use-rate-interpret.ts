import { useState } from "react";
import type { FxRateDto } from "@erp/core/contracts/fx";
import type { InterpretTarget, PanelState } from "../ai-interpret/use-interpret.ts";
import { correctedBy, type useRates } from "./use-rates.ts";

type Rates = ReturnType<typeof useRates>;
/** The row whose panel is open and the last state that panel reported (D1106 `onPanel`). */
type Open = { id: string; row: FxRateDto; state: PanelState };
/** The row a refresh after a 409 took off the loaded pages, within one company and filter. */
type Missing = { list: string; validFrom: string; version: number };

const rowId = (row: Pick<FxRateDto, "validFrom" | "version">) => `${row.validFrom}.${row.version}`;

/**
 * AI-28 (D1105 §5, §6): the rate table's interpret state, kept only from what each row's panel
 * reports. `list` names the company and filter, so a row's button key and the 409 recovery hint
 * belong to one list; at most one panel is open at a time.
 */
export function useRateInterpret(company: string, list: string, rates: Rates) {
  const [open, setOpen] = useState<Open | null>(null);
  // The 409 state the user answered with "Refresh list"; a new send reports a new state.
  const [refreshed, setRefreshed] = useState<PanelState | null>(null);
  const [missing, setMissing] = useState<Missing | null>(null);
  const loaded = missing && rates.rows.some((row) => rowId(row) === rowId(missing));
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
  const onPanel = (row: FxRateDto) => (state: PanelState) => {
    const id = rowId(row);
    if (state.open && open?.id !== id) setMissing(null);
    setOpen((current) => (state.open ? { id, row, state } : current?.id === id ? null : current));
  };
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
    onPanel,
    blockedOf,
    changed,
    stale,
    refresh,
    missing: loaded ? null : missing,
  };
}
export type RateInterpret = ReturnType<typeof useRateInterpret>;
