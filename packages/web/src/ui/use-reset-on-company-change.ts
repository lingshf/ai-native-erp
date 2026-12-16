import { useState } from "react";

/**
 * UI-19 (D1255, after #1069): a value that starts over at `initial` on every company change, so
 * going A → B → A never brings back A's earlier value. A page keeps its ✦'s `opened` and `panel`
 * here: the ✦ keyed by the company is new by then and has no panel, so a stale `opened` would
 * lift the block on an invalid input.
 */
export function useResetOnCompanyChange<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  if (held.company !== company) setHeld({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}
