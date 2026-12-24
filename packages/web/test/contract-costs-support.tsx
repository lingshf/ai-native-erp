// FAMA-96 (D1361): helpers for the contract costs page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// eight fields, the two result tables, the claims, the field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check and the task's changes (E 1,000,000, b; T 12 and m 6, c;
// m 61, x1; R "1,000,000", T "60.0" and E cleared, a′ and i; T 60.5, n3).
import type { ContractCostsField } from "@erp/core/contracts/contract-costs";
import type { ContractCostsContrast, ContractCostsSampleInputs } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/contract-costs/contract-costs-inputs.tsx";
import type { contractCostsEn } from "../src/contract-costs/contract-costs-labels-en.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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

export type Text = typeof zh | typeof contractCostsEn;
const languageOf = (t: Text): Language => (t === zh ? "zh" : "en");

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-47`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: typeof App = App,
) {
  window.history.replaceState(null, "", `/#/contract-costs${query}`);
  const fetcher = serve(replies);
  prefer(languageOf(t), false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["ccs.title"], level: 2 });
  return fetcher;
}

export const input = (name: ContractCostsField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: ContractCostsField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ccs.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["ccs.sample"] });
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ccs-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: ContractCostsField, t: Text = zh) =>
  t["ccs.fixField"].replace("{field}", t[`ccs.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: ContractCostsField, t: Text = zh) =>
  t["ccs.missingField"].replace("{field}", t[`ccs.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ccs-results > .ccs-note")?.textContent;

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
  [...document.querySelectorAll(".ccs-table")].map((shown) => {
    const title = shown.getAttribute("aria-label") ?? "";
    return [title, table(title)] as const;
  });
/** The bold rows' labels, table by table. */
export const strongRows = () =>
  [...document.querySelectorAll(".ccs-table")].map((shown) =>
    [...shown.querySelectorAll("tr.ccs-strong th")].map((cell) => cell.textContent),
  );
/** The column heads, table by table. */
export const heads = () =>
  [...document.querySelectorAll(".ccs-table")].map((shown) =>
    [...shown.querySelectorAll("thead th")].map((cell) => cell.textContent),
  );
/** Each table's wrapper: its classes and how many children it holds (its own: just the table). */
export const wrappers = () =>
  [...document.querySelectorAll(".ccs-table")].map(
    (shown) => `${shown.parentElement?.className} (${shown.parentElement?.childElementCount})`,
  );

/** A contrast's two tables as the page shows them: titles, row labels and amounts (to the cent). */
export function tablesOf({ expected: e }: ContractCostsContrast, t: Text = zh) {
  const row = (label: keyof Text, ...values: string[]) => [
    t[label],
    ...values.map((value) => decimalText(value, languageOf(t))),
  ];
  return [
    [
      t["ccs.costs"],
      [
        row("ccs.row.incurred", e.costsIncurredToObtain, e.costsIncurredToFulfil),
        row("ccs.row.expensed", e.expensedToObtain, e.expensedToFulfil),
        row("ccs.row.asset", e.assetToObtain, e.assetToFulfil),
        row("ccs.row.monthly", e.monthlyToObtain, e.monthlyToFulfil),
        row("ccs.row.amortised", e.amortisedToObtain, e.amortisedToFulfil),
        row("ccs.row.carrying", e.carryingToObtain, e.carryingToFulfil),
      ],
    ],
    [
      t["ccs.test"],
      [
        row("ccs.row.carryingTotal", e.carryingTotal),
        row("ccs.row.considerationLeft", e.considerationLeft),
        row("ccs.row.costsToCome", e.costsToComeShown),
        row("ccs.row.difference", e.difference),
        row("ccs.row.impairmentLoss", e.impairmentLoss),
        row("ccs.row.carryingAfter", e.carryingAfter),
      ],
    ],
  ] as const;
}

export const claims = () =>
  [...document.querySelectorAll(".ccs-claim")].map((claim) => claim.textContent);
export const rules = () =>
  [...document.querySelectorAll(".ccs-rules li")].map((li) => li.textContent);
export const shown = () => document.querySelector(".ccs-results")?.textContent ?? "";

/** Case b: E 1,000,000, the consideration left all spent: the impairment is full. */
export const fullImpairment = () => type(input("costsToCome"), "1000000");
/** Case c: T 12 and m 6, a period of a year: the expedient applies. */
export function shortPeriod() {
  type(input("amortisationMonths"), "12");
  type(input("elapsedMonths"), "6");
}
/** x1: m 61 > T 60 — the whole-set rule elapsed_exceeds_period. */
export const overElapsed = () => type(input("elapsedMonths"), "61");
export const mendElapsed = () => type(input("elapsedMonths"), "12");
/** R "1,000,000": a comma is `invalid` (a′). */
export const commaConsideration = () => type(input("remainingConsideration"), "1,000,000");
/** T "60.0": a month count with a decimal point is `invalid` (a′). */
export const decimalMonths = () => type(input("amortisationMonths"), "60.0");
/** n3: T 60.5, `invalid` with the whole-number hint. */
export const halfMonth = () => type(input("amortisationMonths"), "60.5");
/** E cleared (row i): `required`. */
export const clearCostsToCome = () => type(input("costsToCome"), "");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: Partial<ContractCostsSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as ContractCostsField), value);
}

/** FA-47 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-47");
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
