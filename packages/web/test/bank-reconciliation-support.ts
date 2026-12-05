// FAMA-16 (D935): helpers shared by the bank reconciliation page tests, including a keyboard that
// moves only by Tab and presses only Enter or Space — no mouse events are fired by a test.
import { act, fireEvent, screen } from "@testing-library/react";
import type {
  bankReconciliationEn,
  bankReconciliationZh,
} from "../src/bank/bank-reconciliation-labels.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";

export type Text = typeof bankReconciliationZh | typeof bankReconciliationEn;
export const at = (query: string) =>
  window.history.replaceState(null, "", `/#/bank-reconciliation${query}`);
export const prefer = (language: "zh" | "en", teaching: boolean, theme: "red" | "green") =>
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
export const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
export const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["bankReconciliation.explain"]}` }) as HTMLButtonElement;

const tabbable =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex="0"]';
const nameOf = (element: Element) =>
  element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "";

/** Tab: the focus moves to the next tabbable element in document order, as a browser does. */
export function tab() {
  const order = [...document.querySelectorAll<HTMLElement>(tabbable)];
  const next = order[order.indexOf(document.activeElement as HTMLElement) + 1] ?? order[0];
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Tab" });
  act(() => next?.focus());
  return next;
}

/** Tabs until the focused element is named `name`; fails rather than reaching it any other way. */
export function tabTo(name: string) {
  for (let step = 0; step < 400; step += 1) {
    const focused = tab();
    if (focused && nameOf(focused) === name) return focused;
  }
  throw new Error(`Tab never reached ${name}`);
}

/** Enter or Space on the focused button activates it the way the browser does: by its own click. */
export function press(key: "Enter" | " ") {
  const focused = document.activeElement as HTMLElement;
  fireEvent.keyDown(focused, { key });
  fireEvent.keyUp(focused, { key });
  if (focused instanceof HTMLButtonElement) act(() => focused.click());
}

/** Typing into the focused field replaces its text. */
export function type(value: string) {
  fireEvent.change(document.activeElement as HTMLInputElement, { target: { value } });
}
