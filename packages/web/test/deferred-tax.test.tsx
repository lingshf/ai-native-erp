// FAMA-28 (D1025): the income tax and deferred tax page (FA-11), calculated in the browser; only
// the AI interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type DeferredTaxField,
  deferredTaxAmountFields,
  deferredTaxFieldIssue,
  deferredTaxWholeFields,
} from "@erp/core/contracts/deferred-tax";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { deferredTaxEn as en } from "../src/income-tax/deferred-tax-labels-en.ts";
import { deferredTaxZh as zh } from "../src/income-tax/deferred-tax-labels.ts";
import { fa11Inputs } from "../src/income-tax/use-deferred-tax.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cell,
  differences,
  expectedDifferences,
  expectedLines,
  explain,
  fill,
  rows,
  summary,
  table,
  type Text,
  whole,
} from "./deferred-tax-support.ts";

beforeEach(() => at("?sample=FA-11"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const dta = (t: Text, amount: string) => t["deferredTax.dta"].replace("{amount}", amount);
const dtl = (t: Text, amount: string) => t["deferredTax.dtl"].replace("{amount}", amount);
/** The sample's movement cells, worked by hand (task book §FA-11). */
const sampleMovements = (t: Text) => [
  dta(t, "+7,500.00"),
  dtl(t, "+15,000.00"),
  dta(t, "+20,000.00"),
  dtl(t, "+10,000.00"),
];

/** Every table and the rate check, cell by cell, for a result that has a tax. */
async function expectPage(
  t: Text,
  language: "zh" | "en",
  { inputs, expected }: (typeof fa11Contrasts)["rate15"],
  movements: readonly string[],
  temporary: string,
) {
  expect(rows(await differences(t))).toEqual(
    expectedDifferences(t, language, inputs, expected, movements),
  );
  const lines = expectedLines(t, language, inputs, expected, temporary);
  expect(rows(table(t, "taxableTable"))).toEqual(lines.taxable);
  expect(rows(table(t, "expenseTable"))).toEqual(lines.expense);
  expect(rows(table(t, "journalTable"))).toEqual(lines.journal);
  expect(summary()).toEqual(lines.summary);
}

describe("deferred-tax page: results (FAMA-28)", () => {
  it("keeps the page's FA-11 sample equal to the textbook's", () => {
    expect(fa11Inputs).toEqual(fa11.inputs);
  });

  it("opens ?sample=FA-11 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "收入、所得税与坏账" });
    expect(
      within(group).getByRole("link", { name: "所得税费用与递延所得税" }).getAttribute("href"),
    ).toBe("#/deferred-tax");
    await expectPage(zh, "zh", fa11, sampleMovements(zh), "+10,000.00");
    for (const key of ["description", "noJournal", "differenceRule", "principlesKinds"] as const)
      expect(screen.getByText(zh[`deferredTax.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/deferred-tax"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await expectPage(en, "en", fa11, sampleMovements(en), "+10,000.00");
    expect(screen.queryByRole("heading", { name: en["deferredTax.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.deferredTax.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "deferredTax", inputs: fa11.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("deferred-tax page: the contrasts (FAMA-28)", () => {
  const same = (count: number) => Array.from({ length: count }, () => "0.00");
  it.each([
    ["noDifferences", same(fa11Contrasts.noDifferences.inputs.items.length), "0.00"],
    ["signFlip", [dta(zh, "−2,500.00") + dtl(zh, "+5,000.00")], "−30,000.00"],
    [
      "rate15",
      [dta(zh, "+4,500.00"), dtl(zh, "+9,000.00"), dta(zh, "+12,000.00"), dtl(zh, "+6,000.00")],
      "+10,000.00",
    ],
    ["rounding", [dta(zh, "+0.02")], "+0.06"],
    ["accountingLoss", same(1), "0.00"],
  ] as const)("shows the %s contrast cell by cell", async (name, movements, temporary) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    const contrast = fa11Contrasts[name];
    fill(zh, contrast.inputs);
    await expectPage(zh, "zh", contrast, movements, temporary);
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("flags a tax loss in words, with no tax tables and ✦ blocked", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    const { inputs, expected } = fa11Contrasts.taxLoss;
    fill(zh, inputs);
    expect(rows(await differences(zh))).toEqual(expectedDifferences(zh, "zh", inputs, expected));
    expect(rows(table(zh, "taxableTable")).at(-1)).toEqual([
      zh["deferredTax.line.taxableIncome"],
      "−40,000.00",
    ]);
    expect(screen.getByRole("status").textContent).toBe(
      `⚑ ${zh["deferredTax.taxLoss"].replace("{amount}", "−40,000.00")}`,
    );
    expect(table(zh, "expenseTable")).toBeNull();
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("deferred-tax-blocked")?.textContent).toBe(
      `${zh["deferredTax.explainTaxLoss"]} ${zh["deferredTax.explainBlocked"]}`,
    );
  });
});

describe("deferred-tax page: inputs and labels (FAMA-28)", () => {
  it("puts a repeated item's error on its own row and hides the results", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await differences(zh);
    const select = cell(zh, 2, "item");
    fireEvent.change(select, { target: { value: "receivable" } });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(zh["deferredTax.issue.duplicate_item"]);
    expect(select.getAttribute("aria-describedby")?.split(" ")).toContain(alert.id);
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.closest("tr")?.contains(alert)).toBe(true);
    expect(table(zh, "differencesTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.deferredTax.detail).toBeTruthy();
  });
});

describe("S75 ⑤ signed fields' keyboard (D1289)", () => {
  it("t1: fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["deferredTax.field.taxRate"]);
    const expected = (key: DeferredTaxField) =>
      deferredTaxFieldIssue(key, "-1") === undefined ? "text" : "decimal";
    for (const key of deferredTaxWholeFields)
      expect(whole(zh, key).getAttribute("inputmode"), key).toBe(expected(key));
    for (const [index] of fa11Inputs.items.entries())
      for (const key of deferredTaxAmountFields)
        expect(cell(zh, index + 1, key).getAttribute("inputmode"), key).toBe(expected(key));
  });
});
