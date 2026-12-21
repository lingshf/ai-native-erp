// FAMA-64 (D1256): the held-for-sale page — FA-33's deep link with the measurement table, what the
// page discloses, the field rules (n1–n3, n3′) and the whole-set rules (rb, rall) with no stale
// result, the Tab order, "载入教学样例 FA-33" by keyboard, the label column at 390 px and the
// English page. The claims are in -claims, the ✦ state table in -state and the async events in
// -races and -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fa33Contrasts, fa33FieldErrors, fa33Inputs, fa33RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { heldForSaleEn as en } from "../src/held-for-sale/held-for-sale-labels-en.ts";
import { heldForSaleZh as zh } from "../src/held-for-sale/held-for-sale-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  breakBookValue,
  explain,
  fill,
  input,
  issueOf,
  measurement,
  open,
  press,
  ruleNotes,
  sampleButton,
  type Text,
} from "./held-for-sale-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["hfs.fixFields"]) {
  expect(measurement()).toEqual([]);
  expect(document.querySelectorAll(".hfs-claim")).toHaveLength(0);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const range = (min: string) =>
  zh["hfs.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText("999999999.99", "zh"));
/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ");
  if (code === "invalid") return zh["hfs.issue.invalid"];
  return range(field === "cost" ? "0.01" : "0");
}

const sampleMeasurement = [
  [zh["hfs.row.bookValue"], "550,000.00"],
  [zh["hfs.row.classificationNet"], "500,000.00"],
  [zh["hfs.row.classificationImpairment"], "50,000.00"],
  [zh["hfs.row.carryingAmountAfterClassification"], "500,000.00"],
  [zh["hfs.row.closingNet"], "525,000.00"],
  [zh["hfs.row.closingImpairment"], "0.00"],
  [zh["hfs.row.reversal"], "25,000.00"],
  [zh["hfs.row.unrecognisedIncrease"], "0.00"],
  [zh["hfs.row.closingCarryingAmount"], "525,000.00"],
  [zh["hfs.row.impairmentAllowance"], "25,000.00"],
];
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".hfs-inputs input, .hfs-inputs button"),
];
const ruleWords = (codes: readonly string[]) =>
  codes.map((code) => zh[`hfs.rule.${code}` as keyof typeof zh]);

describe("FAMA-64 held-for-sale page", () => {
  it("opens FA-33 from ?sample=FA-33: the ten rows, then drops the sample from the address", async () => {
    await open("?sample=FA-33");
    expect(measurement()).toEqual(sampleMeasurement);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/held-for-sale"));
  });

  it("emphasises only a nonzero write-down; the amounts stay plain otherwise", async () => {
    await open("?sample=FA-33");
    const emphasised = [...document.querySelectorAll(".hfs-table td.hfs-emphasis")];
    expect(emphasised.map((cell) => cell.textContent)).toEqual(["50,000.00"]);
  });

  it("says two notes before the inputs and the scope note last, after the two claims", async () => {
    await open("?sample=FA-33");
    const notes = [...document.querySelectorAll(".hfs-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["hfs.assume.depreciation"], zh["hfs.assume.prior"]]);
    const result = [...(document.querySelector(".hfs-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["hfs.assume.scope"]);
    const claims = result.filter((element) => element.classList.contains("hfs-claim"));
    expect(claims).toHaveLength(2);
    expect(claims.every((claim) => result.indexOf(claim) < result.indexOf(last as Element))).toBe(
      true,
    );
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-33", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.heldForSale;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["hfs.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["hfs.privacy"])).toBeTruthy();
  });

  it.each(fa33FieldErrors.map((errors, at) => [`n${at + 1}`, errors] as const))(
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
      expect(ruleNotes()).toEqual([]);
      expectNoResult();
    },
  );

  it("n3′: a cost of exactly 20 characters is valid and gives the sample's table", async () => {
    await open();
    fill(fa33Contrasts.twentyCharacters.inputs);
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(measurement()).toEqual(sampleMeasurement);
  });

  it("rb: I0 600,000.01 shows only the rule's explanation and blocks ✦ as out of scope", async () => {
    await open("?sample=FA-33");
    breakBookValue();
    expect(ruleNotes()).toEqual([zh["hfs.rule.book_value_negative"]]);
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["hfs.outOfScope"]);
  });

  it.each(fa33RuleBreaks.map((rules) => [rules.issues.join(", "), rules] as const))(
    "%s: the rules are explained in their fixed order",
    async (_codes, rules) => {
      await open();
      fill(rules.inputs);
      expect(ruleNotes()).toEqual(ruleWords(rules.issues));
      expectNoResult(zh["hfs.outOfScope"]);
    },
  );

  it("a field error is reported instead of a broken rule", async () => {
    await open();
    fill({ ...fa33Inputs, priorImpairment: "600000.01", closingCostsToSell: "1.001" });
    expect(ruleNotes()).toEqual([]);
    expectNoResult(zh["hfs.fixFields"]);
  });

  it("Tab goes C, AD, I0, FV0, CS0, FV1, CS1, then 载入 FA-33", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("cost"),
      input("accumulatedDepreciation"),
      input("priorImpairment"),
      input("classificationFairValue"),
      input("classificationCostsToSell"),
      input("closingFairValue"),
      input("closingCostsToSell"),
      sampleButton(),
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(fa33Inputs) as (keyof typeof fa33Inputs)[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["hfs.incomplete"]);
  });

  it("Enter on 载入 FA-33 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("closingFairValue").value).toBe(fa33Inputs.closingFairValue);
    expect(measurement()).toEqual(sampleMeasurement);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = readFileSync(
      resolve(import.meta.dirname, "../src/held-for-sale/held-for-sale.css"),
      "utf8",
    );
    expect(css).toMatch(/\.hfs-table th,\s*\.hfs-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.hfs-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-33", [], en);
    expect(screen.getByRole("heading", { name: en["hfs.results"], level: 3 })).toBeTruthy();
    expect(measurement(en)[0]).toEqual([en["hfs.row.bookValue"], "550,000.00"]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["hfs.privacy"])).toBeTruthy();
  });
});
