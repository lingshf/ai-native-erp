// FAMA-90 (D1340): helpers for the variable-consideration page tests. The app, the stubbed ✦
// endpoint and the panel's controls are FAMA-42's, imported from its support file; this adds the
// page, its nine fields (the method's native select among them), the two result tables, the
// claims, the field-naming reasons (D1280 ②), a whole-input fill, the no-result check and the
// task's changes (method mostLikely, c; C 150,000, a; p₃ 49.99, x1; C 100,000, "100,000" and
// cleared, a′ and i; p₂ -30, a′).
import {
  type VariableConsiderationField,
  type VariableConsiderationMethod,
  type VariableConsiderationNumberField,
  variableConsiderationFieldText,
  variableConsiderationMethodName,
} from "@erp/core/contracts/variable-consideration";
import type {
  VariableConsiderationContrast,
  VariableConsiderationSampleInputs,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { fieldId } from "../src/variable-consideration/variable-consideration-inputs.tsx";
import type { variableConsiderationEn } from "../src/variable-consideration/variable-consideration-labels-en.ts";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import { press, prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export {
  answer,
  cancel,
  collapse,
  type Fetcher,
  held,
  panel,
  panelAlert,
  type Reply,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export type Text = typeof zh | typeof variableConsiderationEn;
const languageOf = (t: Text): Language => (t === zh ? "zh" : "en");

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-44`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: typeof App = App,
) {
  window.history.replaceState(null, "", `/#/variable-consideration${query}`);
  const fetcher = serve(replies);
  prefer(languageOf(t), false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["vc.title"], level: 2 });
  return fetcher;
}

export const input = (name: VariableConsiderationNumberField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
export const methodSelect = () => document.getElementById(fieldId("method")) as HTMLSelectElement;
/** Chooses the method in its native select, as the arrow keys or a pick would. */
export const chooseMethod = (method: VariableConsiderationMethod) =>
  fireEvent.change(methodSelect(), { target: { value: method } });
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: VariableConsiderationNumberField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["vc.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["vc.sample"] });
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".vc-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one; probabilities with their ordinal. */
export const fixReason = (field: VariableConsiderationField, t: Text = zh) =>
  t["vc.fixField"].replace("{field}", t[`vc.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: VariableConsiderationField, t: Text = zh) =>
  t["vc.missingField"].replace("{field}", t[`vc.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".vc-results > .vc-note")?.textContent;

/**
 * ✦ stays in the Tab order, `aria-disabled="true"`, and its title — with no aria-describedby, its
 * accessible description — is the reason the page states under the heading.
 */
export function expectBlocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().hasAttribute("disabled")).toBe(false);
  expect(explain().hasAttribute("aria-describedby")).toBe(false);
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expectBlocked(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}
/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
export function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}
/** Focus on the open panel's collapse button. */
export const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

type Rows = (string | null)[][];
/** A result table's body as rows of cells; empty when it is not shown. */
const table = (label: string): Rows =>
  [...document.querySelectorAll(`table[aria-label="${label}"] tbody tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** Every result table the page shows, by title in the page's order: [title, rows]. */
export const tables = () =>
  [...document.querySelectorAll(".vc-table")].map((shown) => {
    const title = shown.getAttribute("aria-label") ?? "";
    return [title, table(title)] as const;
  });

/** A contrast's two tables as the page shows them: titles, row labels and amounts (to the cent). */
export function tablesOf({ inputs, expected }: VariableConsiderationContrast, t: Text = zh) {
  const language = languageOf(t);
  const money = (value: string) => decimalText(value, language);
  const typed = (field: VariableConsiderationNumberField) =>
    money(variableConsiderationFieldText(inputs[field]));
  const outcome = (n: 1 | 2 | 3) => [
    t[`vc.outcome${n}`],
    typed(`amount${n}`),
    typed(`probability${n}`),
    money(expected.weighted[`outcome${n}`]),
  ];
  const method = variableConsiderationMethodName(language, expected.method);
  return [
    [
      t["vc.outcomes"],
      [
        outcome(1),
        outcome(2),
        outcome(3),
        [t["vc.row.total"], "", "", money(expected.expectedValue)],
      ],
    ],
    [
      t["vc.price"],
      [
        [t["vc.row.expectedValue"], money(expected.expectedValue)],
        [t["vc.row.mostLikely"], money(expected.mostLikely)],
        [t["vc.row.estimate"].replace("{method}", method), money(expected.estimate)],
        [t["vc.row.constraintAmount"], typed("constraintAmount")],
        [t["vc.row.constrained"], money(expected.constrained)],
        [t["vc.row.included"], money(expected.included)],
        [t["vc.row.fixedConsideration"], typed("fixedConsideration")],
        [t["vc.row.transactionPrice"], money(expected.transactionPrice)],
      ],
    ],
  ] as const;
}

export const claims = () =>
  [...document.querySelectorAll(".vc-claim")].map((claim) => claim.textContent);
export const rules = () =>
  [...document.querySelectorAll(".vc-rules li")].map((li) => li.textContent);
export const shown = () => document.querySelector(".vc-results")?.textContent ?? "";

/** Case c: the most likely amount method. */
export const mostLikelyMethod = () => chooseMethod("mostLikely");
/** Case a: C 150,000, so the limit no longer binds. */
export const looseConstraint = () => type(input("constraintAmount"), "150000");
/** x1: p₃ 49.99, the three probabilities sum to 99.99% — the whole-set rule probability_sum. */
export const brokenSum = () => type(input("probability3"), "49.99");
export const mendSum = () => type(input("probability3"), "50");
/** C "100,000": a grouping comma is `invalid` (a′). */
export const commaConstraint = () => type(input("constraintAmount"), "100,000");
/** p₂ -30: a sign is `invalid` (a′). */
export const negativeProbability = () => type(input("probability2"), "-30");
/** C cleared (row i): `required`. */
export const clearConstraint = () => type(input("constraintAmount"), "");
export const mendConstraint = () => type(input("constraintAmount"), "100000.00");

/** Types a whole input into the form, as a student would; the method by its select. */
export function fill(inputs: Partial<VariableConsiderationSampleInputs>) {
  for (const [name, value] of Object.entries(inputs)) {
    if (name === "method") chooseMethod(value as VariableConsiderationMethod);
    else type(input(name as VariableConsiderationNumberField), value);
  }
}

/** FA-44 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-44");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

export async function roundTrip() {
  switchCompany("BRANCH");
  await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
  switchCompany("DEFAULT");
  await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
  expectBlocked(reason);
}
