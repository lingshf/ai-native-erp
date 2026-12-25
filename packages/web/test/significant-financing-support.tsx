// FAMA-98 (D1364): helpers for the significant financing page tests, on FAMA-42's app, endpoint
// stub and panel controls: the page, its timing radios and three numbers, the two tables, the
// claims, the D1280 ② reasons, a whole-input fill and the task's changes (b, c, a, a′, n3, i).
import type {
  SignificantFinancingField,
  SignificantFinancingNumberField,
  SignificantFinancingTiming,
} from "@erp/core/contracts/significant-financing";
import type {
  SignificantFinancingContrast,
  SignificantFinancingSampleInputs,
} from "@erp/core/textbook";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/significant-financing/significant-financing-inputs.tsx";
import type { significantFinancingEn } from "../src/significant-financing/significant-financing-labels-en.ts";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import type { Language } from "../src/ui/labels.ts";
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

export type Text = typeof zh | typeof significantFinancingEn;
export const languageOf = (t: Text): Language => (t === zh ? "zh" : "en");
/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-48`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: typeof App = App,
) {
  window.history.replaceState(null, "", `/#/significant-financing${query}`);
  const fetcher = serve(replies);
  prefer(languageOf(t), false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["sfc.title"], level: 2 });
  return fetcher;
}

export const input = (name: SignificantFinancingNumberField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: SignificantFinancingNumberField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
export const radio = (timing: SignificantFinancingTiming, t: Text = zh) =>
  screen.getByRole("radio", { name: t[`sfc.timing.${timing}`] }) as HTMLInputElement;
/** Chooses the payment timing, as a click on its radio would. */
export const choose = (timing: SignificantFinancingTiming, t: Text = zh) =>
  fireEvent.click(radio(timing, t));
/** An arrow key on the focused radio, as a browser moves a native group: focus, check the next. */
export function arrow(key: "ArrowDown" | "ArrowRight" | "ArrowUp" | "ArrowLeft") {
  const focused = document.activeElement as HTMLInputElement;
  expect(focused.type).toBe("radio");
  fireEvent.keyDown(focused, { key });
  const group = [
    ...document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${focused.name}"]`),
  ];
  const step = key === "ArrowDown" || key === "ArrowRight" ? 1 : -1;
  const next = group[(group.indexOf(focused) + step + group.length) % group.length] as HTMLElement;
  act(() => next.focus());
  act(() => next.click());
}

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["sfc.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["sfc.sample"] });
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".sfc-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: SignificantFinancingNumberField, t: Text = zh) =>
  t["sfc.fixField"].replace("{field}", t[`sfc.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: SignificantFinancingNumberField, t: Text = zh) =>
  t["sfc.missingField"].replace("{field}", t[`sfc.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".sfc-results > .sfc-note")?.textContent;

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

const shownTables = () => [...document.querySelectorAll(".sfc-table")];
const cellsOf = (selector: string) =>
  shownTables().map((shown) =>
    [...shown.querySelectorAll(selector)].map((cell) => cell.textContent),
  );
/** Every result table the page shows, by title in the page's order: [title, rows of cells]. */
export const tables = () =>
  shownTables().map((shown) => {
    const rows = [...shown.querySelectorAll("tbody tr")].map((row) =>
      [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
    );
    return [shown.getAttribute("aria-label") ?? "", rows] as const;
  });
/** The bold rows' labels, table by table. */
export const strongRows = () => cellsOf("tr.sfc-strong th");
/** The column heads, table by table. */
export const heads = () => cellsOf("thead th");
/** Each table's wrapper: its classes and how many children it holds (its own: just the table). */
export const wrappers = () =>
  shownTables().map(
    (shown) => `${shown.parentElement?.className} (${shown.parentElement?.childElementCount})`,
  );
/** Table 2's heads under `timing`: the year, then what the balance is. */
export const scheduleHeads = (timing: SignificantFinancingTiming, t: Text = zh) => [
  t["sfc.col.year"],
  t[`sfc.col.${timing}.opening`],
  t[`sfc.col.${timing}.interest`],
  t[`sfc.col.${timing}.closing`],
];

/**
 * A contrast's tables as the page shows them: titles, row labels and amounts (to the cent);
 * table 2, a row per year and the total of the interest, only when the expedient does not apply.
 */
export function tablesOf({ expected: e }: SignificantFinancingContrast, t: Text = zh) {
  const money = (value: string) => (value ? decimalText(value, languageOf(t)) : "");
  const price = [
    [t["sfc.row.consideration"], money(e.consideration)],
    [t["sfc.row.transactionPrice"], money(e.transactionPrice)],
    [t["sfc.row.financingComponent"], money(e.financingComponent)],
  ];
  const years = e.schedule.map(({ opening, interest, closing }, at) => [
    t["sfc.row.year"].replace("{year}", String(at + 1)),
    ...[opening, interest, closing].map(money),
  ]);
  const total = [t["sfc.row.total"], "", money(e.financingComponent), ""];
  const schedule = years.length ? [[t["sfc.schedule"], [...years, total]] as const] : [];
  return [[t["sfc.price"], price] as const, ...schedule];
}
export const claims = () =>
  [...document.querySelectorAll(".sfc-claim")].map((claim) => claim.textContent);
export const shown = () => document.querySelector(".sfc-results")?.textContent ?? "";

/** Case b: n 1, an interval of a year: the expedient applies and table 2 goes. */
export const noFinancing = () => type(input("years"), "1");
/** Case c: r 0, no interest: the price equals the consideration. */
export const zeroRate = () => type(input("discountRate"), "0");
/** Case a: advance payment of K 1,000,000: the price is above the consideration. */
export function toAdvance() {
  choose("advance");
  type(input("consideration"), "1000000");
}
/** K "1,210,000": a comma is `invalid` (a′). */
export const commaConsideration = () => type(input("consideration"), "1,210,000");
/** n3: n 2.5, `invalid` with the whole-number hint. */
export const halfYear = () => type(input("years"), "2.5");
/** K cleared (row i): `required`. */
export const clearConsideration = () => type(input("consideration"), "");

/** Types a whole input into the form, as a student would; the timing by its radio. */
export function fill(inputs: Partial<SignificantFinancingSampleInputs>, t: Text = zh) {
  for (const [name, value] of Object.entries(inputs) as [SignificantFinancingField, string][]) {
    if (name === "timing") choose(value as SignificantFinancingTiming, t);
    else type(input(name), value);
  }
}

/** FA-48 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-48");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}
/** A company round trip: BRANCH, then back to DEFAULT. */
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
