// FAMA-66 (D1261): the subsequent-events page — FA-34's deep link with the effect table, what the
// page discloses, the field rules (n1–n3, 20/21 characters) with no stale result, an unchosen E,
// the Tab order, "载入教学样例 FA-34" by keyboard, the label column at 390 px and the English page.
// The claims are in -claims, the ✦ state table in -state and the async events in -races and
// -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fa34Contrasts, fa34FieldErrors, fa34Inputs, withFa34 } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { subsequentEventsEn as en } from "../src/subsequent-events/subsequent-events-labels-en.ts";
import { subsequentEventsZh as zh } from "../src/subsequent-events/subsequent-events-labels.ts";
import {
  claims,
  effect,
  explain,
  fill,
  input,
  issueOf,
  open,
  press,
  sampleButton,
  type Text,
} from "./subsequent-events-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["sev.fixFields"]) {
  expect(effect()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ");
  if (code === "invalid") return zh["sev.issue.invalid"];
  const max = field === "taxRate" || field === "reserveRate" ? "100.00" : "999,999,999.99";
  return zh["sev.issue.range"].replace("{min}", "0").replace("{max}", max);
}

const rowsOf = (t: Text, amounts: readonly string[]) =>
  (
    [
      "sev.row.lossAdjustment",
      "sev.row.taxExpenseReduction",
      "sev.row.netProfitReduction",
      "sev.row.surplusReserveReduction",
      "sev.row.retainedEarningsReduction",
    ] as const
  ).map((key, at) => [t[key], amounts[at]]);
const sampleEffect = rowsOf(zh, [
  "200,000.00",
  "50,000.00",
  "150,000.00",
  "15,000.00",
  "135,000.00",
]);
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(
    ".sev-inputs input, .sev-inputs select, .sev-inputs button",
  ),
];

describe("FAMA-66 subsequent-events page", () => {
  it("opens FA-34 from ?sample=FA-34: the five rows, then drops the sample from the address", async () => {
    await open("?sample=FA-34");
    expect(effect()).toEqual(sampleEffect);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/subsequent-events"));
  });

  it("notes the sign in the table head and emphasises only negative amounts", async () => {
    await open("?sample=FA-34");
    const note = document.querySelector(".sev-table thead .sev-sign-note");
    expect(note?.textContent).toBe(zh["sev.signNote"]);
    expect(document.querySelectorAll(".sev-table td.sev-emphasis")).toHaveLength(0);
    fill(fa34Contrasts.lossDecrease.inputs);
    const emphasised = [...document.querySelectorAll(".sev-table td.sev-emphasis")];
    expect(emphasised.map((cell) => cell.textContent)).toEqual([
      "−200,000.00",
      "−50,000.00",
      "−150,000.00",
      "−15,000.00",
      "−135,000.00",
    ]);
  });

  it("says two notes before the inputs and the scope note last, after the claims", async () => {
    await open("?sample=FA-34");
    const notes = [...document.querySelectorAll(".sev-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["sev.assume.lawsuit"], zh["sev.assume.tax"]]);
    const result = [...(document.querySelector(".sev-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["sev.assume.scope"]);
    const sentences = result.filter((element) => element.classList.contains("sev-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-34", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.subsequentEvents;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["sev.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["sev.privacy"])).toBeTruthy();
  });

  const caseNames = ["n1 (P0 empty)", "n1 (E unchosen)", "n2", "n3"];
  it.each(fa34FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [Parameters<typeof input>[0]];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expectNoResult(marked.length > 0 ? zh["sev.fixFields"] : zh["sev.incomplete"]);
    },
  );

  it("a settlement of exactly 20 characters is valid; 21 is invalid", async () => {
    await open();
    fill(withFa34({ settlement: "00000000001000000.00" }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(effect()).toEqual(sampleEffect);
    fill(withFa34({ settlement: "000000000001000000.00" }));
    expect(issueOf("settlement")).toBe(zh["sev.issue.invalid"]);
    expectNoResult();
  });

  it("E 否 keeps every field shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-34");
    fill(withFa34({ conditionExisted: "no", taxRate: "100.01" }));
    for (const name of Object.keys(fa34Inputs) as (keyof typeof fa34Inputs)[])
      expect(input(name)).toBeTruthy();
    expect(issueOf("taxRate")).toBe(issueWords("taxRate out_of_range"));
    expectNoResult();
  });

  it("Tab goes E, P0, S, r, k, then 载入 FA-34; E is a native select", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("conditionExisted"),
      input("recognisedProvision"),
      input("settlement"),
      input("taxRate"),
      input("reserveRate"),
      sampleButton(),
    ]);
    expect(input("conditionExisted").tagName).toBe("SELECT");
    const options = [...(input("conditionExisted") as HTMLSelectElement).options];
    expect(options.map(({ value, text }) => [value, text])).toEqual([
      ["", zh["sev.condition.choose"]],
      ["yes", zh["sev.condition.yes"]],
      ["no", zh["sev.condition.no"]],
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(fa34Inputs) as (keyof typeof fa34Inputs)[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["sev.incomplete"]);
  });

  it("Enter on 载入 FA-34 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("settlement").value).toBe(fa34Inputs.settlement);
    expect(effect()).toEqual(sampleEffect);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = readFileSync(
      resolve(import.meta.dirname, "../src/subsequent-events/subsequent-events.css"),
      "utf8",
    );
    expect(css).toMatch(/\.sev-table th,\s*\.sev-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.sev-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-34", [], en);
    expect(screen.getByRole("heading", { name: en["sev.results"], level: 3 })).toBeTruthy();
    expect(effect(en)[0]).toEqual(rowsOf(en, ["200,000.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["sev.privacy"])).toBeTruthy();
  });
});
