// FAMA-36 (D1070 AC3): the three-stage expected credit loss page (FA-18), calculated in the
// browser; only the AI interpretation calls the API, with the inputs alone. Representative values
// and row counts only: every cell is asserted once, in core/test/application/expected-credit-loss.test.ts.
import { calculateExpectedCreditLoss } from "@erp/core/contracts/expected-credit-loss";
import {
  fa18Contrasts as cases,
  fa18ExpectedCreditLoss as fa18,
  fa18Limits,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { expectedCreditLossZh as zh } from "../src/financial-instruments/expected-credit-loss-labels.ts";
import { expectedCreditLossEn as en } from "../src/financial-instruments/expected-credit-loss-labels-en.ts";
import { fa18Inputs } from "../src/financial-instruments/use-expected-credit-loss.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  assessments,
  at,
  button,
  explain,
  fill,
  journalTable,
  rows,
  table,
  type Text,
  total,
} from "./expected-credit-loss-support.ts";

beforeEach(() => at("?sample=FA-18"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const scheduleRows = () => rows(table(zh, "scheduleTable"));

async function open(
  language: "zh" | "en" = "zh",
  teaching = false,
  theme: "red" | "green" = "red",
) {
  const fetcher = serve();
  prefer(language, teaching, theme);
  render(<App />);
  await journalTable(language === "zh" ? zh : en);
  return fetcher;
}

describe("Expected credit loss page: results (FAMA-36)", () => {
  it("keeps the page's FA-18 sample equal to the textbook's", () => {
    expect(fa18Inputs).toEqual(fa18.inputs);
  });

  it("opens ?sample=FA-18 with four rows, the basis in words and the journal, reading nothing", async () => {
    const fetcher = await open();
    const group = screen.getByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "债权投资减值（三阶段）" }).getAttribute("href"),
    ).toBe("#/expected-credit-loss");
    expect(screen.getByRole("columnheader", { name: "计息基础按上期末阶段" })).toBeTruthy();
    const shown = scheduleRows();
    expect(shown).toHaveLength(4);
    expect(shown[2]?.[2]).toBe("按账面余额");
    expect(shown[3]).toEqual([
      "4",
      "3",
      "按摊余成本",
      "935,548.91",
      "113,501.74",
      "93,511.09",
      "19,990.65",
      "230,000.00",
      "10,009.35",
      "1,190,050.65",
      "960,050.65",
    ]);
    expect(total(zh, "closingLossAllowance")).toBe("230,000.00");
    expect(screen.getByText(zh["expectedCreditLoss.totalsNote"])).toBeTruthy();
    expect(screen.getByText(zh["expectedCreditLoss.openingNote"])).toBeTruthy();
    expect(rows(table(zh, "journalTable")).length).toBeGreaterThan(0);
    expect(screen.getByText(zh["expectedCreditLoss.noJournal"])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/expected-credit-loss"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = await open("en", false, "green");
    expect(total(en, "closingLossAllowance")).toBe("230,000.00");
    expect(
      screen.queryByRole("heading", { name: en["expectedCreditLoss.principlesTitle"] }),
    ).toBeNull();
    expect(explain(en).textContent).toBe("✦ Explain this impairment");
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.expectedCreditLoss.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "expectedCreditLoss", inputs: fa18.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("explains why the basis follows the stage before in teaching mode", async () => {
    await open("zh", true);
    expect(
      screen.getByRole("heading", { name: zh["expectedCreditLoss.principlesTitle"] }),
    ).toBeTruthy();
    expect(screen.getByText(zh["expectedCreditLoss.principlesBasis"])).toBeTruthy();
    expect(screen.getByText(zh["expectedCreditLoss.principlesScope"])).toBeTruthy();
  });
});

describe("Expected credit loss page: assessments at the tail (FAMA-36)", () => {
  it("adds and removes the last period, keeping what is filled, and stops at n − 1", async () => {
    await open();
    expect(button(zh, "addPeriod").disabled).toBe(true);
    expect(screen.getByText("评估已到第 n − 1 = 4 期：最后一期到期，本页不评估。")).toBeTruthy();
    fireEvent.click(button(zh, "removePeriod"));
    expect(assessments()).toEqual([
      ["1", "8000.00"],
      ["2", "45000.00"],
      ["3", "200000.00"],
    ]);
    expect(scheduleRows()).toHaveLength(3);
    fireEvent.click(button(zh, "addPeriod"));
    expect(assessments()[3]).toEqual(["1", ""]);
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("says two periods are needed when there is one", async () => {
    await open();
    fill(zh, fa18Limits.onePeriod);
    expect(screen.getByText(zh["expectedCreditLoss.onePeriod"])).toBeTruthy();
    expect(table(zh, "scheduleTable")).toBeNull();
  });

  it("names the carrying amount beside an expected loss above it, read out as an alert", async () => {
    await open();
    fill(zh, fa18Limits.aboveCarrying.inputs);
    expect(screen.getByRole("alert").textContent).toBe("不能超过该期末账面余额 1,040,953.19。");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("refuses with FIN-1's reason and no table, while ✦ stays open", async () => {
    await open();
    fill(zh, fa18Limits.noRate.inputs);
    expect(screen.getByText(zh["expectedCreditLoss.refusal.rate_above_limit"])).toBeTruthy();
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });
});

describe("Expected credit loss page: the contrasts (FAMA-36)", () => {
  it("keeps earning on amortised cost the period after a return to stage 2 (case 1)", async () => {
    await open();
    fill(zh, cases.backToStageTwo.inputs);
    expect(scheduleRows()[3]?.slice(1, 4)).toEqual(["2", "按摊余成本", "935,548.91"]);
    expect(total(zh, "totalImpairment")).toBe("40,009.35");
  });

  it("computes every field at its limit within 50 ms", () => {
    const { inputs, expected } = fa18Limits.widest;
    calculateExpectedCreditLoss(inputs);
    const started = performance.now();
    const result = calculateExpectedCreditLoss(inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "ok" && result.rows[0]).toEqual(expected.firstRow);
  });
});

describe("Expected credit loss page: labels (FAMA-36)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    expect(zh["expectedCreditLoss.explain"]).toBe("解读这项减值");
    const text: Text = en;
    expect(text["expectedCreditLoss.title"]).toBe("Debt investment impairment: three stages");
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.expectedCreditLoss.detail).toBeTruthy();
  });
});
