// FAMA-67 (D1263): the error-correction page — FA-35's deep link with the effect table, what the
// page discloses, the field rules (n1–n3, 20/21 characters) with no stale result, an unchosen materiality,
// the Tab order, "载入教学样例 FA-35" by keyboard, the label column at 390 px and the English page.
// The claims are in -claims, the ✦ state table in -state and the async events in -races and
// -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fa35Contrasts, fa35FieldErrors, fa35Inputs, withFa35 } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { errorCorrectionEn as en } from "../src/error-correction/error-correction-labels-en.ts";
import { errorCorrectionZh as zh } from "../src/error-correction/error-correction-labels.ts";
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
} from "./error-correction-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["erc.fixFields"]) {
  expect(effect()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ");
  if (code === "invalid") return zh["erc.issue.invalid"];
  const max = field === "taxRate" || field === "reserveRate" ? "100.00" : "999,999,999.99";
  return zh["erc.issue.range"].replace("{min}", "0").replace("{max}", max);
}

const rowsOf = (t: Text, amounts: readonly string[]) =>
  (
    [
      "erc.row.expenseAdjustment",
      "erc.row.taxExpenseReduction",
      "erc.row.netProfitReduction",
      "erc.row.surplusReserveReduction",
      "erc.row.retainedEarningsReduction",
    ] as const
  ).map((key, at) => [t[key], amounts[at]]);
const sampleEffect = rowsOf(zh, [
  "500,000.00",
  "125,000.00",
  "375,000.00",
  "37,500.00",
  "337,500.00",
]);
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(
    ".erc-inputs input, .erc-inputs select, .erc-inputs button",
  ),
];

describe("FAMA-67 error-correction page", () => {
  it("opens FA-35 from ?sample=FA-35: the five rows, then drops the sample from the address", async () => {
    await open("?sample=FA-35");
    expect(effect()).toEqual(sampleEffect);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/error-correction"));
  });

  it("notes the sign in the table head and emphasises only negative amounts", async () => {
    await open("?sample=FA-35");
    const note = document.querySelector(".erc-table thead .erc-sign-note");
    expect(note?.textContent).toBe(zh["erc.signNote"]);
    expect(document.querySelectorAll(".erc-table td.erc-emphasis")).toHaveLength(0);
    fill(fa35Contrasts.profitUnderstated.inputs);
    const emphasised = [...document.querySelectorAll(".erc-table td.erc-emphasis")];
    expect(emphasised.map((cell) => cell.textContent)).toEqual([
      "−300,000.00",
      "−75,000.00",
      "−225,000.00",
      "−22,500.00",
      "−202,500.00",
    ]);
  });

  it("says two notes before the inputs and the scope note last, after the claims", async () => {
    await open("?sample=FA-35");
    const notes = [...document.querySelectorAll(".erc-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["erc.assume.error"], zh["erc.assume.tax"]]);
    const result = [...(document.querySelector(".erc-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["erc.assume.scope"]);
    const sentences = result.filter((element) => element.classList.contains("erc-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-35", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.errorCorrection;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["erc.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["erc.privacy"])).toBeTruthy();
  });

  const caseNames = ["n1 (B empty)", "n1 (materiality unchosen)", "n2", "n3"];
  it.each(fa35FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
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
      expectNoResult(marked.length > 0 ? zh["erc.fixFields"] : zh["erc.incomplete"]);
    },
  );

  it("a correctExpense of exactly 20 characters is valid; 21 is invalid", async () => {
    await open();
    fill(withFa35({ correctExpense: "00000000000500000.00" }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(effect()).toEqual(sampleEffect);
    fill(withFa35({ correctExpense: "000000000000500000.00" }));
    expect(issueOf("correctExpense")).toBe(zh["erc.issue.invalid"]);
    expectNoResult();
  });

  it("materiality 否 keeps every field shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-35");
    fill(withFa35({ material: "no", taxRate: "100.01" }));
    for (const name of Object.keys(fa35Inputs) as (keyof typeof fa35Inputs)[])
      expect(input(name)).toBeTruthy();
    expect(issueOf("taxRate")).toBe(issueWords("taxRate out_of_range"));
    expectNoResult();
  });

  it("Tab goes materiality, B, C, r, k, then 载入 FA-35; materiality is a native select", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("material"),
      input("recordedExpense"),
      input("correctExpense"),
      input("taxRate"),
      input("reserveRate"),
      sampleButton(),
    ]);
    expect(input("material").tagName).toBe("SELECT");
    const options = [...(input("material") as HTMLSelectElement).options];
    expect(options.map(({ value, text }) => [value, text])).toEqual([
      ["", zh["erc.material.choose"]],
      ["yes", zh["erc.material.yes"]],
      ["no", zh["erc.material.no"]],
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(fa35Inputs) as (keyof typeof fa35Inputs)[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["erc.incomplete"]);
  });

  it("Enter on 载入 FA-35 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("correctExpense").value).toBe(fa35Inputs.correctExpense);
    expect(effect()).toEqual(sampleEffect);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = readFileSync(
      resolve(import.meta.dirname, "../src/error-correction/error-correction.css"),
      "utf8",
    );
    expect(css).toMatch(/\.erc-table th,\s*\.erc-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.erc-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-35", [], en);
    expect(screen.getByRole("heading", { name: en["erc.results"], level: 3 })).toBeTruthy();
    expect(effect(en)[0]).toEqual(rowsOf(en, ["500,000.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["erc.privacy"])).toBeTruthy();
  });
});
