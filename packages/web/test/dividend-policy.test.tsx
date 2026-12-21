// FAMA-68 (D1265): the dividend-policy page — MA-28's deep link with the comparison table, what
// the page discloses, the field rules (n1–n3, 20/21 characters) with no stale result, the Tab
// order, "载入教学样例 MA-28" by keyboard, the label column at 390 px and the English page. The
// claims are in -claims, the ✦ state table in -state and the async events in -races and -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ma28Contrasts, ma28FieldErrors, ma28Inputs, withMa28 } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { dividendPolicyEn as en } from "../src/dividend-policy/dividend-policy-labels-en.ts";
import { dividendPolicyZh as zh } from "../src/dividend-policy/dividend-policy-labels.ts";
import {
  claims,
  comparison,
  explain,
  fill,
  input,
  issueOf,
  open,
  press,
  sampleButton,
  type Text,
} from "./dividend-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["dvp.fixFields"]) {
  expect(comparison()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ");
  if (code === "invalid") return zh["dvp.issue.invalid"];
  const max =
    field === "targetEquityRatio" || field === "payoutRatio" ? "100.00" : "999,999,999.99";
  return zh["dvp.issue.range"].replace("{min}", "0").replace("{max}", max);
}

const rowKeys = [
  "dvp.row.equityNeed",
  "dvp.row.residualDividend",
  "dvp.row.residualRetained",
  "dvp.row.externalEquity",
  "dvp.row.fixedDividend",
  "dvp.row.fixedRetained",
  "dvp.row.difference",
] as const;
const rowsOf = (t: Text, amounts: readonly string[]) =>
  rowKeys.map((key, at) => [t[key], amounts[at]]);
const sampleComparison = rowsOf(zh, [
  "1,080,000.00",
  "920,000.00",
  "1,080,000.00",
  "0.00",
  "800,000.00",
  "1,200,000.00",
  "120,000.00",
]);
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".dvp-inputs input, .dvp-inputs button"),
];

describe("FAMA-68 dividend-policy page", () => {
  it("opens MA-28 from ?sample=MA-28: the seven rows, then drops the sample from the address", async () => {
    await open("?sample=MA-28");
    expect(comparison()).toEqual(sampleComparison);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/dividend-policy"));
  });

  it("groups NI, I and e under the plan and p under the fixed payout policy", async () => {
    await open();
    const groups = [...document.querySelectorAll(".dvp-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([
      [
        zh["dvp.group.plan"],
        ["dvp-netIncome", "dvp-investmentRequirement", "dvp-targetEquityRatio"],
      ],
      [zh["dvp.group.fixed"], ["dvp-payoutRatio"]],
    ]);
  });

  it("notes the sign in the table head and emphasises only a negative difference", async () => {
    await open("?sample=MA-28");
    const note = document.querySelector(".dvp-table thead .dvp-sign-note");
    expect(note?.textContent).toBe(zh["dvp.signNote"]);
    expect(document.querySelectorAll(".dvp-table td.dvp-emphasis")).toHaveLength(0);
    fill(ma28Contrasts.shortfall.inputs);
    const emphasised = [...document.querySelectorAll(".dvp-table td.dvp-emphasis")];
    expect(emphasised.map((cell) => cell.textContent)).toEqual(["−400,000.00"]);
  });

  it("says two notes before the inputs and the one-year note last, after the claims", async () => {
    await open("?sample=MA-28");
    const notes = [...document.querySelectorAll(".dvp-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["dvp.assume.plan"], zh["dvp.assume.scope"]]);
    const result = [...(document.querySelector(".dvp-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["dvp.oneYear"]);
    const sentences = result.filter((element) => element.classList.contains("dvp-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-28", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.dividendPolicy;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["dvp.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["dvp.privacy"])).toBeTruthy();
  });

  const caseNames = ["n1 (NI empty)", "n2 (e 100.01)", "n2 (NI −0.01)", "n3"];
  it.each(ma28FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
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
      expectNoResult(marked.length > 0 ? zh["dvp.fixFields"] : zh["dvp.incomplete"]);
    },
  );

  it("a net income of exactly 20 characters is valid; 21 is invalid", async () => {
    await open();
    fill(withMa28({ netIncome: "00000000002000000.00" }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
    fill(withMa28({ netIncome: "000000000002000000.00" }));
    expect(issueOf("netIncome")).toBe(zh["dvp.issue.invalid"]);
    expectNoResult();
  });

  it("every value keeps the same four fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-28");
    for (const contrast of [ma28Contrasts.shortfall, ma28Contrasts.w3]) {
      fill(contrast.inputs);
      for (const name of Object.keys(ma28Inputs) as (keyof typeof ma28Inputs)[])
        expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(5);
    }
  });

  it("Tab goes NI, I, e, p, then 载入 MA-28", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("netIncome"),
      input("investmentRequirement"),
      input("targetEquityRatio"),
      input("payoutRatio"),
      sampleButton(),
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(ma28Inputs) as (keyof typeof ma28Inputs)[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["dvp.incomplete"]);
  });

  it("Enter on 载入 MA-28 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("netIncome").value).toBe(ma28Inputs.netIncome);
    expect(comparison()).toEqual(sampleComparison);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = readFileSync(
      resolve(import.meta.dirname, "../src/dividend-policy/dividend-policy.css"),
      "utf8",
    );
    expect(css).toMatch(/\.dvp-table th,\s*\.dvp-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.dvp-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-28", [], en);
    expect(screen.getByRole("heading", { name: en["dvp.results"], level: 3 })).toBeTruthy();
    expect(comparison(en)[0]).toEqual(rowsOf(en, ["1,080,000.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["dvp.privacy"])).toBeTruthy();
  });
});
