import { useEffect, useRef } from "react";

/** The row number to focus once that row exists, or the add button. */
type PendingFocus = number | "add";

/**
 * Keyboard users keep their place on a page that adds and removes rows (D953, CHUNK-01): a new row
 * takes the focus on its first input, `${prefix}-${row}-${field}`, and removing a row hands the
 * focus to the add button, which is never disabled right after a removal. The new row is awaited
 * by its number: an effect of an earlier commit, run late, must not take it.
 */
export function useFocusAfterChange(count: number, prefix: string, field: string) {
  const pending = useRef<PendingFocus | undefined>(undefined);
  const add = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const next = pending.current;
    if (next === "add") add.current?.focus();
    else if (next === count) document.getElementById(`${prefix}-${count}-${field}`)?.focus();
    else return;
    pending.current = undefined;
  }, [count, prefix, field]);
  return {
    add,
    focusNewRow: () => (pending.current = count + 1),
    focusAdd: () => (pending.current = "add"),
  };
}
