// FAMA-92 (D1347): helpers for the loyalty-points page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page,
// its eight fields, the two result tables, the claims, the field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check and the task's changes (P 120,000, f; R 9,500, b;
// E 10,001, x1; P "100,000", N "10000.0" and Q cleared, a′ and i; N 10000.5, n3).
import {
  type CustomerLoyaltyPointsField,
  customerLoyaltyPointsFieldText,
} from "@erp/core/contracts/customer-loyalty-points";
import type {
  CustomerLoyaltyPointsContrast,
  CustomerLoyaltyPointsSampleInputs,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/customer-loyalty-points/customer-loyalty-points-inputs.tsx";
import type { customerLoyaltyPointsEn } from "../src/customer-loyalty-points/customer-loyalty-points-labels-en.ts";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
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

export type Text = typeof zh | typeof customerLoyaltyPointsEn;
const languageOf = (t: Text): Language => (t === zh ? "zh" : "en");

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-45`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: typeof App = App,
) {
  window.history.replaceState(null, "", `/#/customer-loyalty-points${query}`);
  const fetcher = serve(replies);
  prefer(languageOf(t), false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["clp.title"], level: 2 });
  return fetcher;
}

export const input = (name: CustomerLoyaltyPointsField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: CustomerLoyaltyPointsField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["clp.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["clp.sample"] });
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".clp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: CustomerLoyaltyPointsField, t: Text = zh) =>
  t["clp.fixField"].replace("{field}", t[`clp.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: CustomerLoyaltyPointsField, t: Text = zh) =>
  t["clp.missingField"].replace("{field}", t[`clp.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".clp-results > .clp-note")?.textContent;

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
  [...document.querySelectorAll(".clp-table")].map((shown) => {
    const title = shown.getAttribute("aria-label") ?? "";
    return [title, table(title)] as const;
  });

/** A contrast's two tables as the page shows them: titles, row labels and amounts (to the cent). */
export function tablesOf({ inputs, expected }: CustomerLoyaltyPointsContrast, t: Text = zh) {
  const money = (value: string) => decimalText(value, languageOf(t));
  const typed = (field: CustomerLoyaltyPointsField) =>
    money(customerLoyaltyPointsFieldText(field, inputs[field]));
  const { ratios } = expected;
  return [
    [
      t["clp.allocation"],
      [
        [
          t["clp.row.goods"],
          typed("goodsStandalonePrice"),
          ratios.goods,
          money(expected.goodsAllocated),
        ],
        [
          t["clp.row.points"],
          money(expected.pointsStandalonePrice),
          ratios.points,
          money(expected.pointsAllocated),
        ],
        [t["clp.row.total"], money(expected.standaloneTotal), "100.00", typed("contractPrice")],
      ],
    ],
    [
      t["clp.revenue"],
      [
        [t["clp.row.cumulativeRevenue"], money(expected.cumulativeRevenue)],
        [t["clp.row.priorRevenue"], typed("priorPointsRevenue")],
        [t["clp.row.currentRevenue"], money(expected.currentRevenue)],
        [t["clp.row.pointsAllocated"], money(expected.pointsAllocated)],
        [t["clp.row.lessCumulative"], money(expected.cumulativeRevenue)],
        [t["clp.row.contractLiability"], money(expected.contractLiability)],
      ],
    ],
  ] as const;
}

export const claims = () =>
  [...document.querySelectorAll(".clp-claim")].map((claim) => claim.textContent);
export const rules = () =>
  [...document.querySelectorAll(".clp-rules li")].map((li) => li.textContent);
export const shown = () => document.querySelector(".clp-results")?.textContent ?? "";

/** Case f: P 120,000, a premium over the stand-alone prices. */
export const premiumPrice = () => type(input("contractPrice"), "120000");
/** Case b: R 9,500, every expected point redeemed. */
export const allRedeemed = () => type(input("pointsRedeemed"), "9500");
/** x1: E 10,001 > N — the whole-set rule expected_exceeds_granted. */
export const overExpected = () => type(input("expectedTotalRedemption"), "10001");
export const mendExpected = () => type(input("expectedTotalRedemption"), "9500");
/** P "100,000": a grouping comma is `invalid` (a′). */
export const commaPrice = () => type(input("contractPrice"), "100,000");
/** N "10000.0": a whole field with a decimal point is `invalid` (a′). */
export const decimalPoints = () => type(input("pointsGranted"), "10000.0");
/** n3: N 10000.5, `invalid` with the whole-number hint. */
export const halfPoint = () => type(input("pointsGranted"), "10000.5");
/** Q cleared (row i): `required`. */
export const clearPrior = () => type(input("priorPointsRevenue"), "");
export const mendPrior = () => type(input("priorPointsRevenue"), "0.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: Partial<CustomerLoyaltyPointsSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as CustomerLoyaltyPointsField), value);
}

/** FA-45 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-45");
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
