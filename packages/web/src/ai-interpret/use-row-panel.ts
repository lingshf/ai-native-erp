import { useState } from "react";
import { usePinnedWindow } from "../ui/pinned-window.ts";
import type { PanelState } from "./use-interpret.ts";

/** D1104 ⑤, D1123: the one open row panel and its last D1106 report; null when none is open. */
export type RowPanel = { readonly key: string; readonly state: PanelState } | null;

type Claim = { readonly company: string; readonly key: string; readonly state: PanelState };
export type RowSlot = ReturnType<typeof useRowPanel>;

/**
 * A list page's single panel slot, shared by its rows' ✦ (`keys` are the listed rows). A row claims
 * it from the click that opens it (D1115 `onToggle`), before the panel has loaded; the panel's
 * reports (D1106) then keep it current, and only that row's close clears it. A button that unmounts
 * before its panel loads reports nothing, so a claim also ends when its company or row leaves the
 * list. `waiting(key)` says why a row's ✦ must wait: another row holds the panel, or its own sends.
 */
export function useRowPanel(company: string, keys: readonly string[]) {
  const [claim, setClaim] = useState<Claim | null>(null);
  const held = claim?.company === company && keys.includes(claim.key);
  if (claim && !held) setClaim(null);
  const panel: RowPanel = held ? { key: claim.key, state: claim.state } : null;
  const report = (key: string) => (state: PanelState) =>
    setClaim((current) =>
      state.open ? { company, key, state } : current?.key === key ? null : current,
    );
  const toggle = (key: string) => (open: boolean) =>
    report(key)({ open, pending: false, answered: null, error: null });
  const waiting = (key: string) =>
    !panel ? undefined : panel.key !== key ? "other" : panel.state.pending ? "busy" : undefined;
  return { panel, report, toggle, waiting };
}

/** A coded list's panel slot and the rows to render, which keep the open ✦ row mounted (D1123). */
export function usePinnedRowPanel<Row extends { readonly code: string }>(
  company: string,
  rows: readonly Row[],
) {
  const codes = rows.map((row) => row.code);
  const slot = useRowPanel(company, codes);
  const view = usePinnedWindow(rows, slot.panel ? codes.indexOf(slot.panel.key) : -1);
  return { slot, view };
}
