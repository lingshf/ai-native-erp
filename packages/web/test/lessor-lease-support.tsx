// FAMA-75 (D1309): helpers for the lessor-lease page tests. The app, the stubbed ✦ endpoint and
// the panel's controls are FAMA-42's, imported from its support file; this adds the page, its
// fields, the result tables and the schedule, FA-36's field-naming reasons (D1280 ②), a
// whole-input fill, the no-result check shared by the page and field tests and the task's changes
// (task "异步事件表": L 7, case a; U 200000 after it, case c; r 6.001, `invalid`; n 7, the
// whole-set rule; U cleared, `required`).
import type { LessorLeaseField } from "@erp/core/contracts/lessor-lease";
import type { LessorLeaseSampleInputs } from "@erp/core/textbook";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { fieldId } from "../src/lessor-lease/lessor-lease-inputs.tsx";
import type { lessorLeaseEn } from "../src/lessor-lease/lessor-lease-labels-en.ts";
import { lessorLeaseZh as zh } from "../src/lessor-lease/lessor-lease-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";

export { press, tab } from "./bank-reconciliation-support.ts";
export {
  answer,
  cancel,
  collapse,
  type Fetcher,
  held,
  holdReply,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export type Text = typeof zh | typeof lessorLeaseEn;
type AppComponent = typeof App;

/** Renders the app on the page; `query` such as `?sample=FA-38`; `Root` after a module reset. */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
) {
  window.history.replaceState(null, "", `/#/lessor-lease${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  // The results heading has the same words, further down.
  await screen.findByRole("heading", { name: t["ll.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: LessorLeaseField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: LessorLeaseField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ll.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) => screen.getByRole("button", { name: t["ll.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ll-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: LessorLeaseField, t: Text = zh) =>
  t["ll.fixField"].replace("{field}", t[`ll.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: LessorLeaseField, t: Text = zh) =>
  t["ll.missingField"].replace("{field}", t[`ll.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ll-results .ll-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

type TableKey = "ll.classificationTable" | "ll.investment" | "ll.rental" | "ll.schedule";
/** A result table's body as rows of cell texts; empty when it is not shown. */
export const table = (key: TableKey, t: Text = zh, part = "tbody") =>
  [...document.querySelectorAll(`table[aria-label="${t[key]}"] ${part} tr`)].map((row) =>
    [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
  );
/** 分类 as [item, value] rows. */
export const classification = (t: Text = zh) => table("ll.classificationTable", t);
/** 租赁投资 as [item, amount] rows; empty for an operating lease. */
export const investment = (t: Text = zh) => table("ll.investment", t);
/** 租金收入 as [item, amount] rows; empty for a finance lease. */
export const rental = (t: Text = zh) => table("ll.rental", t);
/** 利息收入分摊's period rows, then its total row. */
export const schedule = (t: Text = zh) => table("ll.schedule", t);
export const scheduleTotal = (t: Text = zh) => table("ll.schedule", t, "tfoot")[0];

/** FA-38's classification rows in Chinese. */
export const sampleClassification = [
  [zh["ll.row.receiptsPresentValue"], "421,236.38"],
  [zh["ll.row.fairValue"], "436,181.54"],
  [zh["ll.row.term"], "满足"],
  [zh["ll.row.presentValue"], "满足"],
  [zh["ll.row.classification"], "融资租赁"],
];
/** FA-38's investment rows in Chinese. */
export const sampleInvestment = [
  [zh["ll.row.grossInvestment"], "520,000.00"],
  [zh["ll.row.netInvestment"], "436,181.54"],
  [zh["ll.row.unearnedFinanceIncome"], "83,818.46"],
];
/** FA-38's five schedule rows and its total row. */
export const sampleSchedule = [
  ["1", "436,181.54", "26,170.89", "100,000.00", "362,352.43"],
  ["2", "362,352.43", "21,741.15", "100,000.00", "284,093.58"],
  ["3", "284,093.58", "17,045.62", "100,000.00", "201,139.20"],
  ["4", "201,139.20", "12,068.35", "100,000.00", "113,207.55"],
  ["5", "113,207.55", "6,792.45", "100,000.00", "20,000.00"],
];
export const sampleTotal = [zh["ll.total"], "", "83,818.46", "500,000.00", ""];

/** The claim and detail sentences under the tables, in order. */
export const claims = () =>
  [...document.querySelectorAll(".ll-claim")].map((claim) => claim.textContent);
/** The whole-set rule texts shown instead of a result. */
export const rules = () =>
  [...document.querySelectorAll(".ll-rules li")].map((li) => li.textContent);
/** Everything the results section shows. */
export const shown = () => document.querySelector(".ll-results")?.textContent ?? "";

/** L 7 (case a): the term test fails, still a finance lease. */
export const longLife = () => type(input("usefulLife"), "7");
/** U 200000 (case c, after case a): neither test is met, an operating lease. */
export const largeResidual = () => type(input("unguaranteedResidual"), "200000");
/** r 6.001: three decimal places, `invalid`. */
export const fractionalRate = () => type(input("ratePercent"), "6.001");
export const mendRate = () => type(input("ratePercent"), "6");
/** n 7 (n4): longer than the useful life, so the whole-set rule breaks. */
export const termPastLife = () => type(input("periods"), "7");
export const mendTerm = () => type(input("periods"), "5");
/** U cleared: `required`. */
export const clearResidual = () => type(input("unguaranteedResidual"), "");
export const mendResidual = () => type(input("unguaranteedResidual"), "20000.00");

/** Types a whole input into the form, as a student would. */
export function fill(inputs: LessorLeaseSampleInputs) {
  for (const [name, value] of Object.entries(inputs)) type(input(name as LessorLeaseField), value);
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(classification()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
