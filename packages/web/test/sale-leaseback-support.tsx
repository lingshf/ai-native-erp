// FAMA-88 (D1336): helpers for the sale-and-leaseback page tests. The app, the stubbed ✦ endpoint
// and the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// choice and fields, the result tables and the entry, the field-naming reasons (D1280 ②), the
// whole-set rule texts, a whole-input fill, the no-result check and the task's changes (P
// 4,600,000, c; R 200,000, d; not a sale, i; R 750,000, r3; P 5,400,000.001, a′; R cleared, i).
import {
  type SaleLeasebackField,
  type SaleLeasebackNumberField,
  saleLeasebackFieldText,
} from "@erp/core/contracts/sale-leaseback";
import type { SaleLeasebackContrast, SaleLeasebackSampleInputs } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { App } from "../src/App.tsx";
import { decimalText } from "../src/management/page-text.ts";
import { fieldId } from "../src/sale-leaseback/sale-leaseback-inputs.tsx";
import type { saleLeasebackEn } from "../src/sale-leaseback/sale-leaseback-labels-en.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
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

export type Text = typeof zh | typeof saleLeasebackEn;

/** Every test file's afterEach: unmount, unstub the endpoint and forget the preferences. */
export function resetPage() {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
}

/** Renders the app on the page; `query` such as `?sample=FA-43`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: typeof App = App,
) {
  window.history.replaceState(null, "", `/#/sale-leaseback${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["slb.title"], level: 2 });
  return fetcher;
}

export const input = (name: SaleLeasebackNumberField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: SaleLeasebackNumberField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
export const radio = (transfer: SaleLeasebackSampleInputs["transfer"], t: Text = zh) =>
  screen.getByRole("radio", { name: t[`slb.transfer.${transfer}`] }) as HTMLInputElement;
/** Chooses whether the transfer is a sale, as a click on its radio would. */
export const choose = (transfer: SaleLeasebackSampleInputs["transfer"], t: Text = zh) =>
  fireEvent.click(radio(transfer, t));

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["slb.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["slb.sample"] });
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".slb-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: SaleLeasebackField, t: Text = zh) =>
  t["slb.fixField"].replace("{field}", t[`slb.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: SaleLeasebackField, t: Text = zh) =>
  t["slb.missingField"].replace("{field}", t[`slb.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".slb-results > .slb-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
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
  [...document.querySelectorAll(".slb-table")].map(
    (shown) =>
      [shown.getAttribute("aria-label"), table(shown.getAttribute("aria-label") ?? "")] as const,
  );

type RowKey = Extract<keyof Text, `slb.row.${string}` | `slb.account.${string}`>;
type Cell = readonly [key: RowKey, ...amounts: string[]];

/** A contrast's tables as the page shows them: titles, row labels and amounts (to the cent). */
export function tablesOf({ inputs, expected }: SaleLeasebackContrast, t: Text = zh) {
  const language: Language = t === zh ? "zh" : "en";
  const money = (value: string) => (value ? decimalText(value, language) : "");
  const typed = (field: SaleLeasebackNumberField) => saleLeasebackFieldText(field, inputs[field]);
  const shown = (title: keyof Text, cells: readonly Cell[]) =>
    [t[title], cells.map(([key, ...amounts]) => [t[key], ...amounts.map(money)])] as const;
  const [carrying, price] = [typed("carryingAmount"), typed("price")];
  if (expected.transfer === "notSale")
    return [
      shown("slb.assetKept", [
        ["slb.row.assetKept", carrying],
        ["slb.row.financialLiability", expected.financialLiability],
      ]),
      shown("slb.journal", [
        ["slb.account.cash", price, ""],
        ["slb.account.financialLiability", "", expected.financialLiability],
        ["slb.account.total", expected.entryTotal, expected.entryTotal],
      ]),
    ];
  const { pricing } = expected.claims;
  const offMarket: Cell[] =
    pricing === "aboveFair"
      ? [["slb.row.lessExtraFinancing", expected.offMarketAmount]]
      : pricing === "belowFair"
        ? [["slb.row.addPrepaidRent", expected.offMarketAmount]]
        : [];
  const financing: Cell[] =
    pricing === "aboveFair" ? [["slb.account.extraFinancing", "", expected.extraFinancing]] : [];
  return [
    shown("slb.leasebackValue", [
      ["slb.row.annuityFactor", expected.annuityFactor],
      ["slb.row.presentValue", expected.presentValue],
      ...offMarket,
      ["slb.row.marketValue", expected.marketValue],
    ]),
    shown("slb.rightOfUse", [
      ["slb.row.carryingAmount", carrying],
      ["slb.row.rightOfUseAsset", expected.rightOfUseAsset],
      ["slb.row.fairValue", typed("fairValue")],
      ["slb.row.lessCarryingAmount", carrying],
      ["slb.row.totalGain", expected.totalGain],
      ["slb.row.recognisedGain", expected.recognisedGain],
      ["slb.row.retainedGain", expected.retainedGain],
    ]),
    shown("slb.journal", [
      ["slb.account.cash", price, ""],
      ["slb.account.rightOfUseAsset", expected.rightOfUseAsset, ""],
      ["slb.account.fixedAsset", "", carrying],
      ["slb.account.leaseLiability", "", expected.leaseLiability],
      ...financing,
      ["slb.account.disposalGain", "", expected.recognisedGain],
      ["slb.account.total", expected.entryTotal, expected.entryTotal],
    ]),
  ];
}

export const claims = () =>
  [...document.querySelectorAll(".slb-claim")].map((claim) => claim.textContent);
export const rules = () =>
  [...document.querySelectorAll(".slb-rules li")].map((li) => li.textContent);
export const shown = () => document.querySelector(".slb-results")?.textContent ?? "";

/** Case c: P 4,600,000, below fair value. */
export const belowFairPrice = () => type(input("price"), "4600000");
export const smallRent = () => type(input("annualRent"), "200000");
/** r3: R 750,000 — the whole-set rule leaseback_whole_asset. */
export const wholeAssetRent = () => type(input("annualRent"), "750000");
/** P 5,400,000.001: three decimal places, `invalid` (a′). */
export const fractionalPrice = () => type(input("price"), "5400000.001");
export const mendPrice = () => type(input("price"), "5400000");
/** R cleared (n7, row i): `required`. */
export const clearRent = () => type(input("annualRent"), "");
export const mendRent = () => type(input("annualRent"), "480000.00");

/** Types a whole input into the form, as a student would; the choice by its radio. */
export function fill(inputs: Partial<SaleLeasebackSampleInputs>, t: Text = zh) {
  for (const [name, value] of Object.entries(inputs)) {
    if (name === "transfer") choose(value as SaleLeasebackSampleInputs["transfer"], t);
    else type(input(name as SaleLeasebackNumberField), value);
  }
}

/** FA-43 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-43");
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
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
