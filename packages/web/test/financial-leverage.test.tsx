// FAMA-65 (D1258): the financial-leverage page — MA-27's deep link with its three tables, what the
// page discloses, the field rules (n1–n3, n3′) and the whole-set rule (ri, ri+) with no stale
// result, the Tab order, "载入教学样例 MA-27" by keyboard, the label column at 390 px, the emphasis
// of a negative EPS and the English page. The claims are in -claims, the ✦ state table in -state
// and the async events in -races and -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { FinancialLeverageField } from "@erp/core/contracts/financial-leverage";
import { ma27Edges, ma27FieldErrors, ma27Inputs, ma27RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { financialLeverageEn as en } from "../src/financial-leverage/financial-leverage-labels-en.ts";
import { financialLeverageZh as zh } from "../src/financial-leverage/financial-leverage-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  breakEbit,
  explain,
  facts,
  fill,
  indifference,
  input,
  issueOf,
  open,
  plans,
  press,
  ruleNotes,
  sampleButton,
  type Text,
} from "./financial-leverage-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["flv.fixFields"]) {
  expect(plans()).toEqual([]);
  expect(facts()).toEqual([]);
  expect(document.querySelectorAll(".flv-claim")).toHaveLength(0);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const SHARES = new Set(["existingShares", "newShares"]);
const ranges: Record<string, readonly [string, string]> = {
  contributionMargin: ["0.01", "999999999.99"],
  newInterest: ["0.01", "999999999.99"],
  taxRate: ["0", "99.99"],
  existingShares: ["1", "9999999999"],
  newShares: ["1", "9999999999"],
};
const range = (field: string) => {
  const [min, max] = ranges[field] ?? ["0", "999999999.99"];
  return zh["flv.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
};
/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field = "", code] = issue.split(" ");
  if (code === "invalid") return zh[SHARES.has(field) ? "flv.issue.shares" : "flv.issue.invalid"];
  return range(field);
}

const sampleFacts = [
  [zh["flv.fact.ebit"], "1,600,000.00"],
  [zh["flv.fact.operatingLeverage"], "1.88"],
];
const samplePlans = [
  [zh["flv.row.interest"], "200,000.00", "400,000.00"],
  [zh["flv.row.shares"], "1,200,000", "1,000,000"],
  [zh["flv.row.eps"], "0.8125", "0.8250"],
  [zh["flv.row.financialLeverage"], "1.23", "1.45"],
  [zh["flv.row.totalLeverage"], "2.31", "2.73"],
];
const sampleIndifference = [
  [zh["flv.indifference.ebit"], "1,500,000.00"],
  [zh["flv.indifference.eps"], "0.7500"],
];
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".flv-inputs input, .flv-inputs button"),
];
const emphasised = () =>
  [...document.querySelectorAll(".flv-table td.flv-emphasis")].map((cell) => cell.textContent);

describe("FAMA-65 financial-leverage page", () => {
  it("opens MA-27 from ?sample=MA-27: the three tables, then drops the sample from the address", async () => {
    await open("?sample=MA-27");
    expect(facts()).toEqual(sampleFacts);
    expect(plans()).toEqual(samplePlans);
    expect(indifference()).toEqual(sampleIndifference);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/financial-leverage"));
  });

  it("emphasises nothing in the sample; a negative EPS keeps its minus sign and is emphasised", async () => {
    await open("?sample=MA-27");
    expect(emphasised()).toEqual([]);
    fill(ma27Edges.lowestEps.inputs);
    const eps = plans()[2]?.slice(1) ?? [];
    const negative = eps.filter((cell) => cell?.startsWith("\u2212"));
    expect(negative.length).toBeGreaterThan(0);
    for (const cell of negative) expect(emphasised()).toContain(cell);
  });

  it("says two notes before the inputs and the scope note last, after the two claims", async () => {
    await open("?sample=MA-27");
    const notes = [...document.querySelectorAll(".flv-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["flv.assume.plans"], zh["flv.assume.preferred"]]);
    const result = [...(document.querySelector(".flv-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["flv.assume.scope"]);
    const claims = result.filter((element) => element.classList.contains("flv-claim"));
    expect(claims).toHaveLength(2);
    expect(claims.every((claim) => result.indexOf(claim) < result.indexOf(last as Element))).toBe(
      true,
    );
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-27", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.financialLeverage;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["flv.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["flv.privacy"])).toBeTruthy();
  });

  it.each(ma27FieldErrors.map((errors, at) => [`case ${at + 1}`, errors] as const))(
    "%s of n1–n3: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [FinancialLeverageField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expect(ruleNotes()).toEqual([]);
      expectNoResult();
    },
  );

  it("n3′: a margin of exactly 20 characters is valid and gives the sample's tables", async () => {
    await open();
    fill(ma27Edges.twentyCharacters.inputs);
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(plans()).toEqual(samplePlans);
  });

  it("ri: F 3,000,000 shows only the rule's explanation and blocks ✦ as out of scope", async () => {
    await open("?sample=MA-27");
    breakEbit();
    expect(ruleNotes()).toEqual([zh["flv.rule.ebit_not_positive"]]);
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["flv.outOfScope"]);
  });

  it.each(ma27RuleBreaks.map((rules) => [rules.inputs.fixedOperatingCost, rules] as const))(
    "F %s: the rule is explained",
    async (_cost, rules) => {
      await open();
      fill(rules.inputs);
      expect(ruleNotes()).toEqual(
        rules.issues.map((code) => zh[`flv.rule.${code}` as keyof typeof zh]),
      );
      expectNoResult(zh["flv.outOfScope"]);
    },
  );

  it("a field error is reported instead of a broken rule", async () => {
    await open();
    fill({ ...ma27Inputs, fixedOperatingCost: "3000000.00", newInterest: "1.001" });
    expect(ruleNotes()).toEqual([]);
    expectNoResult(zh["flv.fixFields"]);
  });

  it("Tab goes M, F, I, PD, T, N, ΔN, ΔI, then 载入 MA-27", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("contributionMargin"),
      input("fixedOperatingCost"),
      input("existingInterest"),
      input("preferredDividend"),
      input("taxRate"),
      input("existingShares"),
      input("newShares"),
      input("newInterest"),
      sampleButton(),
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(ma27Inputs) as FinancialLeverageField[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["flv.incomplete"]);
  });

  it("Enter on 载入 MA-27 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("newInterest").value).toBe(ma27Inputs.newInterest);
    expect(plans()).toEqual(samplePlans);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every figure on one line", () => {
    const css = readFileSync(
      resolve(import.meta.dirname, "../src/financial-leverage/financial-leverage.css"),
      "utf8",
    );
    expect(css).toMatch(/\.flv-table th,\s*\.flv-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.flv-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-27", [], en);
    expect(screen.getByRole("heading", { name: en["flv.results"], level: 3 })).toBeTruthy();
    expect(plans(en)[2]).toEqual([en["flv.row.eps"], "0.8125", "0.8250"]);
    expect(indifference(en)[0]).toEqual([en["flv.indifference.ebit"], "1,500,000.00"]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["flv.privacy"])).toBeTruthy();
  });
});
