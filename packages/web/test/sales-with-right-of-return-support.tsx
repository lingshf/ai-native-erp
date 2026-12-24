// FAMA-94 (D1352): helpers for the right-of-return page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page,
// its six fields, the two result tables, the claims, the field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check and the task's changes (k 900, b; r1 25, f; k 5,001, x1;
// p "5,00" and k cleared, a′ and i; n 5000.5, n3).
import type { SalesWithRightOfReturnField } from "@erp/core/contracts/sales-with-right-of-return";
import type {
  SalesWithRightOfReturnContrast,
  SalesWithRightOfReturnSampleInputs,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/sales-with-right-of-return/sales-with-right-of-return-inputs.tsx";
import type { salesWithRightOfReturnEn } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels-en.ts";
import { salesWithRightOfReturnZh as zh } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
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

export type Text = typeof zh | typeof salesWithRightOfReturnEn;
const languageOf = (t: Text): Language => (t === zh ? "zh" : "en");

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-46`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: typeof App = App,
) {
  window.history.replaceState(null, "", `/#/sales-with-right-of-return${query}`);
  const fetcher = serve(replies);
  prefer(languageOf(t), false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["swr.title"], level: 2 });
  return fetcher;
}

export const input = (name: SalesWithRightOfReturnField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: SalesWithRightOfReturnField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["swr.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["swr.sample"] });
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".swr-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: SalesWithRightOfReturnField, t: Text = zh) =>
  t["swr.fixField"].replace("{field}", t[`swr.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: SalesWithRightOfReturnField, t: Text = zh) =>
  t["swr.missingField"].replace("{field}", t[`swr.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".swr-results > .swr-note")?.textContent;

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
  [...document.querySelectorAll(".swr-table")].map((shown) => {
    const title = shown.getAttribute("aria-label") ?? "";
    return [title, table(title)] as const;
  });
/** The bold rows' labels, table by table. */
export const strongRows = () =>
  [...document.querySelectorAll(".swr-table")].map((shown) =>
    [...shown.querySelectorAll("tr.swr-strong th")].map((cell) => cell.textContent),
  );
/** The column heads, table by table. */
export const heads = () =>
  [...document.querySelectorAll(".swr-table")].map((shown) =>
    [...shown.querySelectorAll("thead th")].map((cell) => cell.textContent),
  );
/** Each table's wrapper: its classes and how many children it holds (its own: just the table). */
export const wrappers = () =>
  [...document.querySelectorAll(".swr-table")].map(
    (shown) => `${shown.parentElement?.className} (${shown.parentElement?.childElementCount})`,
  );

/** A contrast's two tables as the page shows them: titles, row labels and amounts (to the cent). */
export function tablesOf({ expected: e }: SalesWithRightOfReturnContrast, t: Text = zh) {
  const money = (value: string) => decimalText(value, languageOf(t));
  const row = (label: keyof Text, left: string, right: string) => [
    t[label],
    money(left),
    money(right),
  ];
  return [
    [
      t["swr.refund"],
      [
        row("swr.row.atSale", e.refundLiabilityAtSale, e.returnAssetAtSale),
        row("swr.row.change", e.refundLiabilityChange, e.returnAssetChange),
        row("swr.row.balance", e.refundLiability, e.returnAsset),
        row("swr.row.returned", e.refundsPaid, e.returnedGoodsCost),
        row("swr.row.left", e.refundLiabilityLeft, e.returnAssetLeft),
      ],
    ],
    [
      t["swr.revenue"],
      [
        row("swr.row.atSale", e.revenueAtSale, e.costAtSale),
        row("swr.row.change", e.revenueChange, e.costChange),
        row("swr.row.settlement", e.refundLiabilityLeft, e.returnAssetLeft),
        row("swr.row.total", e.cumulativeRevenue, e.cumulativeCost),
      ],
    ],
  ] as const;
}

export const claims = () =>
  [...document.querySelectorAll(".swr-claim")].map((claim) => claim.textContent);
export const rules = () =>
  [...document.querySelectorAll(".swr-rules li")].map((li) => li.textContent);
export const shown = () => document.querySelector(".swr-results")?.textContent ?? "";

/** Case b: k 900, more returned than expected. */
export const moreReturned = () => type(input("unitsReturned"), "900");
/** Case f: r1 25, the rate revised up. */
export const higherRate = () => type(input("revisedReturnRate"), "25");
/** x1: k 5,001 > n — the whole-set rule returned_exceeds_sold. */
export const overReturned = () => type(input("unitsReturned"), "5001");
export const mendReturned = () => type(input("unitsReturned"), "600");
/** p "5,00": a comma is `invalid` (a′). */
export const commaPrice = () => type(input("unitPrice"), "5,00");
/** n "5000.0": a whole field with a decimal point is `invalid` (a′). */
export const decimalUnits = () => type(input("quantitySold"), "5000.0");
/** n3: n 5000.5, `invalid` with the whole-number hint. */
export const halfUnit = () => type(input("quantitySold"), "5000.5");
/** k cleared (row i): `required`. */
export const clearReturned = () => type(input("unitsReturned"), "");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: Partial<SalesWithRightOfReturnSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as SalesWithRightOfReturnField), value);
}

/** FA-46 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-46");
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
