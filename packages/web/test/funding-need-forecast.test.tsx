// FAMA-70 (D1278): the funding-need-forecast page — MA-29's deep link with the forecast table, what
// the page discloses, the field rules (n1–n3, 20/21 characters) and the whole-set rule (h, n4) with
// no stale result, the Tab order, "载入教学样例 MA-29" by keyboard, the label column at 390 px, the
// English page and its keys. The claims are in -claims, the ✦ state table in -state and the async
// events in -races and -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ma29Contrasts,
  ma29FieldErrors,
  ma29Inputs,
  ma29RuleBreaks,
  withMa29,
} from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fundingNeedForecastEn as en } from "../src/funding-need-forecast/funding-need-forecast-labels-en.ts";
import { fundingNeedForecastZh as zh } from "../src/funding-need-forecast/funding-need-forecast-labels.ts";
import {
  claims,
  explain,
  fill,
  forecast,
  input,
  issueOf,
  open,
  press,
  rowsOf,
  rules,
  sampleAmounts,
  sampleButton,
  tab,
  type Text,
  tooMuchGrowth,
} from "./funding-need-forecast-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

type Field = keyof typeof ma29Inputs;
const fields = Object.keys(ma29Inputs) as Field[];

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["fnf.fixFields"]) {
  expect(forecast()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ");
  if (code === "invalid") return zh["fnf.issue.invalid"];
  const min = field === "baseSales" || field === "forecastSales" ? "0.01" : "0";
  const max = field === "netProfitMargin" || field === "payoutRatio" ? "100.00" : "999,999,999.99";
  return zh["fnf.issue.range"].replace("{min}", min).replace("{max}", max);
}

const sampleForecast = rowsOf(zh, sampleAmounts);
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".fnf-inputs input, .fnf-inputs button"),
];

describe("FAMA-70 funding-need-forecast page", () => {
  it("opens MA-29 from ?sample=MA-29: the seven rows, then drops the sample from the address", async () => {
    await open("?sample=MA-29");
    expect(forecast()).toEqual(sampleForecast);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/funding-need-forecast"));
  });

  it("groups S0, S1, A0 and L0 under sales and P, d and F under funding", async () => {
    await open();
    const groups = [...document.querySelectorAll(".fnf-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([
      [zh["fnf.group.sales"], fields.slice(0, 4).map((field) => `fnf-${field}`)],
      [zh["fnf.group.funding"], fields.slice(4).map((field) => `fnf-${field}`)],
    ]);
  });

  it("notes the sign in the table head and emphasises only negative amounts", async () => {
    await open("?sample=MA-29");
    const note = document.querySelector(".fnf-table thead .fnf-sign-note");
    expect(note?.textContent).toBe(zh["fnf.signNote"]);
    expect(document.querySelectorAll(".fnf-table td.fnf-emphasis")).toHaveLength(0);
    fill(ma29Contrasts.decline.inputs);
    const emphasised = [...document.querySelectorAll(".fnf-table td.fnf-emphasis")];
    expect(emphasised.map((cell) => cell.textContent)).toEqual([
      "−1,000,000.00",
      "−600,000.00",
      "−200,000.00",
      "−400,000.00",
      "−770,000.00",
    ]);
  });

  it("says three notes before the inputs and the one-year note last, after the claims", async () => {
    await open("?sample=MA-29");
    const notes = [...document.querySelectorAll(".fnf-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([
      zh["fnf.assume.method"],
      zh["fnf.assume.funding"],
      zh["fnf.assume.scope"],
    ]);
    const result = [...(document.querySelector(".fnf-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["fnf.oneYear"]);
    const sentences = result.filter((element) => element.classList.contains("fnf-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-29", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.fundingNeedForecast;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["fnf.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["fnf.privacy"])).toBeTruthy();
  });

  const caseNames = [
    "n1 (S0 empty)",
    "n2 (S0 0)",
    "n2 (F 1000000000)",
    "n2 (P 100.01)",
    "n2 (F −0.01)",
    "n3 (A0 6000000.001)",
    "n3 (A0 21 characters)",
  ];
  it.each(ma29FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [Field];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expect(rules()).toEqual([]);
      expectNoResult(marked.length > 0 ? zh["fnf.fixFields"] : zh["fnf.incomplete"]);
    },
  );

  it("base sales of exactly 20 characters are valid; 21 are invalid", async () => {
    await open();
    fill(withMa29({ baseSales: "00000000010000000.00" }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(forecast()).toEqual(sampleForecast);
    fill(withMa29({ baseSales: "000000000010000000.00" }));
    expect(issueOf("baseSales")).toBe(zh["fnf.issue.invalid"]);
    expectNoResult();
  });

  it("S1 exactly twice S0 is valid (h); one cent more shows only the rule (n4)", async () => {
    await open();
    fill(ma29Contrasts.doubled.inputs);
    expect(forecast()).toHaveLength(7);
    expect(rules()).toEqual([]);
    tooMuchGrowth();
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(rules()).toEqual([zh["fnf.rule.growth_too_large"]]);
    expectNoResult(zh["fnf.outOfScope"]);
  });

  it("every value keeps the same seven fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-29");
    const values = [ma29Contrasts.decline, ma29Contrasts.w2, ...ma29RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(8);
    }
  });

  it("Tab goes S0, S1, A0, L0, P, d, F, then 载入 MA-29, then ✦", async () => {
    await open();
    input("baseSales").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["fnf.incomplete"]);
  });

  it("Enter on 载入 MA-29 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("baseSales").value).toBe(ma29Inputs.baseSales);
    expect(forecast()).toEqual(sampleForecast);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = readFileSync(
      resolve(import.meta.dirname, "../src/funding-need-forecast/funding-need-forecast.css"),
      "utf8",
    );
    expect(css).toMatch(/\.fnf-table th,\s*\.fnf-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.fnf-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-29", [], en);
    expect(screen.getByRole("heading", { name: en["fnf.results"], level: 3 })).toBeTruthy();
    expect(forecast(en)[0]).toEqual(rowsOf(en, ["2,000,000.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["fnf.privacy"])).toBeTruthy();
  });

  it("names the same fnf.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("fnf."))).toBe(true);
  });
});
