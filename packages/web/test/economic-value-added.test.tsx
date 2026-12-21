// FAMA-57 (D1213): the economic value added page — MA-24's deep link with its figures table, what
// the page discloses, the field rules (case n) with no stale result, the ROIC beyond the display
// range (m2), the Tab order, "载入教学样例 MA-24" by keyboard and the English page. Rules 24 and 26 do
// not apply: the page has a fixed set of fields and no rows to add or remove. The claim notes are
// in -claims, the ✦ state table in -state and the async events in -races and -loading.
import {
  type EconomicValueAddedField,
  economicValueAddedFieldIssues,
  economicValueAddedPrinciple,
} from "@erp/core/contracts/economic-value-added";
import { ma24Contrasts, ma24FieldErrors, ma24Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { economicValueAddedEn as en } from "../src/economic-value-added/economic-value-added-labels-en.ts";
import { economicValueAddedZh as zh } from "../src/economic-value-added/economic-value-added-labels.ts";
import {
  explain,
  field,
  figureOf,
  figures,
  fill,
  issueOf,
  open,
  press,
  rangeIssue,
  shown,
  type Text,
  tab,
  type,
} from "./economic-value-added-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["eva.fixFields"]) {
  expect(figures()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

const AMOUNT_MAX = "99999999999.99";
/** What the page says for each of case n's codes; `required` is never marked, only incomplete. */
const issueWords: Record<string, string | undefined> = {
  "interest invalid": zh["eva.issue.invalid"],
  "equity out_of_range": rangeIssue("0.00", AMOUNT_MAX),
  "construction capital_not_positive": zh["eva.issue.capitalNotPositive"],
  "construction invalid": zh["eva.issue.invalid"],
};
const tabOrder = Object.keys(ma24Inputs) as EconomicValueAddedField[];
const sampleRows = [
  [zh["eva.adjustmentRow"], "4,500,000.00"],
  [zh["eva.nopatRow"], "12,500,000.00"],
  [zh["eva.capitalRow"], "90,000,000.00"],
  [zh["eva.chargeRow"], "4,950,000.00"],
  [zh["eva.evaRow"], "7,550,000.00"],
  [zh["eva.roicRow"], "13.89%"],
];

describe("FAMA-57 economic value added page", () => {
  it("opens MA-24 from ?sample=MA-24: NOPAT 12,500,000.00, charge 4,950,000.00, EVA 7,550,000.00", async () => {
    await open("?sample=MA-24");
    expect(figures()).toEqual(sampleRows);
    expect(document.querySelector(".eva-total th")?.textContent).toBe(zh["eva.evaRow"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/economic-value-added"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-24", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.economicValueAdded;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["eva.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["eva.privacy"])).toBeTruthy();
  });

  it.each(ma24FieldErrors.filter(({ issues }) => issueWords[issues[0] ?? ""]))(
    "n: $issues is marked under its field; no result",
    async ({ change, issues }) => {
      await open("?sample=MA-24");
      for (const [name, value] of Object.entries(change))
        type(field(name as EconomicValueAddedField), value);
      const [issue = ""] = issues;
      const name = issue.split(" ")[0] as EconomicValueAddedField;
      expect(issueOf(name)).toBe(issueWords[issue]);
      expect(field(name).getAttribute("aria-invalid")).toBe("true");
      expect(field(name).closest(".eva-field")?.querySelector("[role='alert']")).toBeTruthy();
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(1);
    },
  );

  it("n: every rule of the whole-input case is marked at once; no result", async () => {
    await open("?sample=MA-24");
    const [whole] = ma24FieldErrors;
    for (const [name, value] of Object.entries(whole?.change ?? {}))
      type(field(name as EconomicValueAddedField), value);
    expect(issueOf("taxRate")).toBe(rangeIssue("0.00", "50.00"));
    expect(issueOf("costRate")).toBe(rangeIssue("0.00", "30.00"));
    expect(issueOf("rdAdjust")).toBe(rangeIssue("0.00", AMOUNT_MAX));
    expect(issueOf("construction")).toBe(zh["eva.issue.capitalNotPositive"]);
    expect(issueOf("netProfit")).toBeUndefined();
    expectNoResult();
  });

  it("n: NI blank is not marked; it keeps the result hidden as an incomplete input", async () => {
    await open("?sample=MA-24");
    type(field("netProfit"), "  ");
    expect(issueOf("netProfit")).toBeUndefined();
    expectNoResult(zh["eva.incomplete"]);
  });

  it("n: the adjusted capital is not judged while an amount is empty", async () => {
    await open("?sample=MA-24");
    type(field("equity"), "");
    type(field("construction"), "100000000.00");
    expect(issueOf("construction")).toBeUndefined();
    expectNoResult(zh["eva.incomplete"]);
  });

  it("changing E or D re-judges the adjusted capital: C 100,000,000.00 is marked, then cleared", async () => {
    await open("?sample=MA-24");
    type(field("construction"), "100000000.00");
    type(field("debt"), "0");
    expect(issueOf("construction")).toBe(zh["eva.issue.capitalNotPositive"]);
    expectNoResult();
    type(field("equity"), "100000000.01");
    expect(issueOf("construction")).toBeUndefined();
    expect(figureOf(zh["eva.capitalRow"])).toBe("0.01");
    type(field("equity"), "60000000.00");
    expect(issueOf("construction")).toBe(zh["eva.issue.capitalNotPositive"]);
    type(field("debt"), "40000000.01");
    expect(issueOf("construction")).toBeUndefined();
    expect(figureOf(zh["eva.capitalRow"])).toBe("0.01");
  });

  it("m2: a ROIC beyond the display range is said in words, with the other figures", async () => {
    await open();
    fill(ma24Contrasts.roicTooHigh.inputs);
    expect(figureOf(zh["eva.roicRow"])).toBe(zh["eva.roicHidden"]);
    expect(document.querySelector(".eva-hidden")?.textContent).toBe(zh["eva.roicHidden"]);
    expect(figures()).toHaveLength(6);
  });

  it("Tab goes NI, I, R, T, E, D, C, W, then 载入教学样例 MA-24", async () => {
    await open("?sample=MA-24");
    field("netProfit").focus();
    for (const next of tabOrder.slice(1)) expect(tab()).toBe(field(next));
    expect(tab()).toBe(screen.getByRole("button", { name: zh["eva.sample"] }));
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(tabOrder.map((name) => field(name).value)).toEqual(tabOrder.map(() => ""));
    expect(tabOrder.map(issueOf)).toEqual(tabOrder.map(() => undefined));
    expectNoResult(zh["eva.incomplete"]);
  });

  it("t1: the fields the core lets go negative get the full keyboard, the rest decimal (D1303)", async () => {
    await open("?sample=MA-24");
    for (const name of tabOrder) {
      const issues = economicValueAddedFieldIssues({ ...ma24Inputs, [name]: "-1" });
      const signed = !issues.some(({ path: [issueField] }) => issueField === name);
      expect(field(name).getAttribute("inputmode"), name).toBe(signed ? "text" : "decimal");
    }
  });

  it("Enter on 载入教学样例 MA-24 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["eva.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(tabOrder.map((name) => field(name).value)).toEqual(
      tabOrder.map((name) => ma24Inputs[name]),
    );
    expect(figures()).toEqual(sampleRows);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-24", [], en);
    expect(screen.getByRole("heading", { name: en["eva.results"], level: 3 })).toBeTruthy();
    expect(figureOf(en["eva.evaRow"])).toBe("7,550,000.00");
    expect(figureOf(en["eva.roicRow"])).toBe("13.89%");
    expect(shown()).toContain(economicValueAddedPrinciple("en"));
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the economic value added");
  });
});
