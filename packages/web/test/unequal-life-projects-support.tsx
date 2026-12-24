// FAMA-97 (D1362): helpers for the unequal-life projects page tests, as FAMA-95's
// gradual-supply-support.tsx. The app, the stubbed ✦ endpoint and the panel's controls are
// FAMA-42's, imported from its support file; the result is read in
// unequal-life-projects-tables.ts and re-exported here. This adds the page, its fields, the
// field-naming reasons (D1280 ②), a whole-input fill, the no-result check shared by the page and
// field tests and the task's changes (task "异步事件表": IB 140,000, b, project B is chosen;
// k "10%", `invalid`; nB 3, the whole-set rule, case x1; IA cleared, `required`). The
// field-error cases are in unequal-life-projects-field-cases.ts.
import type { UnequalLifeProjectsField } from "@erp/core/contracts/unequal-life-projects";
import {
  ma45Contrasts,
  ma45Inputs,
  ma45RuleBreaks,
  type UnequalLifeProjectsContrast,
  type UnequalLifeProjectsSampleInputs,
} from "@erp/core/textbook";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fieldId } from "../src/unequal-life-projects/unequal-life-projects-inputs.tsx";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import { prefer, press } from "./bank-reconciliation-support.ts";
import {
  type Fetcher,
  panel,
  type Reply,
  send,
  serve,
  type,
} from "./support-allocation-support.tsx";
import { claims, type Text, tables } from "./unequal-life-projects-tables.ts";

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
export * from "./unequal-life-projects-tables.ts";

type AppComponent = typeof App;

/**
 * Renders the app on the page; `query` such as `?sample=MA-45`; `Root` after a module reset;
 * `teaching` turns the teaching tip on.
 */
export async function open(
  query = "",
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  teaching = false,
) {
  window.history.replaceState(null, "", `/#/management/unequal-life-projects${query}`);
  const fetcher = serve(replies);
  prefer(t === zh ? "zh" : "en", teaching, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["ulp.title"], level: 2 });
  return fetcher;
}

/** The text input of field `name`. */
export const input = (name: UnequalLifeProjectsField) => {
  const found = document.getElementById(fieldId(name));
  expect(found, name).toBeTruthy();
  return found as HTMLInputElement;
};
/** The message under a field, or undefined when it has none. */
export const issueOf = (name: UnequalLifeProjectsField) =>
  document.getElementById(input(name).getAttribute("aria-describedby") ?? "")?.textContent;
/** Every field marked invalid. */
export const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ulp.explain"] }) as HTMLButtonElement;
export const sampleButton = (t: Text = zh) =>
  screen.getByRole("button", { name: t["ulp.sample"] });
/** Opens the panel with this page's ✦ and sends. */
export async function openAndSend(fetcher: Fetcher) {
  fireEvent.click(explain());
  await send(fetcher);
}
export const stale = () => document.querySelector(".ulp-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** D1280 ②: the reason naming `field`, the first marked one. */
export const fixReason = (field: UnequalLifeProjectsField, t: Text = zh) =>
  t["ulp.fixField"].replace("{field}", t[`ulp.${field}`]);
/** D1280 ②: the reason naming `field`, the first empty one when none is marked. */
export const missingReason = (field: UnequalLifeProjectsField, t: Text = zh) =>
  t["ulp.missingField"].replace("{field}", t[`ulp.${field}`]);
/** The page's note under the results heading: the reason ✦ is blocked, when it is. */
export const blockedNote = () => document.querySelector(".ulp-results .ulp-note")?.textContent;
/** ✦ is blocked by `reason` again and a click opens nothing. */
export function expectReblocked(reason: string) {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}

/** b: IB 140,000 makes project B the choice. */
const { agreesB } = ma45Contrasts;
/** x1: nB 3, equal to nA, the whole-set rule same_life. */
const ruleX1 = ma45RuleBreaks[0];

/** IB 140,000 (b): project B is chosen. */
export const choiceChange = () => type(input("investmentB"), agreesB.inputs.investmentB);
/** IB back to the sample's 160,000. */
export const mendInvestmentB = () => type(input("investmentB"), ma45Inputs.investmentB);
/** IA cleared: `required` (row i). */
export const clearInvestmentA = () => type(input("investmentA"), "");
/** IA back to the sample's 100,000. */
export const mendInvestmentA = () => type(input("investmentA"), ma45Inputs.investmentA);
/** k "10%": a sign is `invalid` (a′). */
export const percentRate = () => type(input("discountRate"), "10%");
/** k back to the sample's 10. */
export const mendRate = () => type(input("discountRate"), ma45Inputs.discountRate);
/** nB 3 (case x1): both lives are equal, the whole-set rule. */
export const breakRule = () => type(input("lifeB"), ruleX1?.inputs.lifeB ?? "");
/** nB back to the sample's 6: mends the whole-set rule. */
export const mendRule = () => type(input("lifeB"), ma45Inputs.lifeB);

/** Types a whole input into the form, as a student would. */
export function fill(inputs: UnequalLifeProjectsSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    type(input(name as UnequalLifeProjectsField), value);
}

/** Opens the page with a contrast typed in. */
export async function typed(contrast: UnequalLifeProjectsContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

/** MA-45 (or the page after `setUp`) answered once by the default demo answer. */
export async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-45");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Focus on the open panel's collapse button. */
export const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
export function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
export function expectNoResult(reason: string) {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}
