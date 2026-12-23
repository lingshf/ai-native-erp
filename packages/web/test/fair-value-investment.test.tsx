// FAMA-35 (D1068 AC3): the FVTPL vs FVOCI equity page (FA-17), calculated in the browser; only the
// AI interpretation calls the API, with the inputs alone. Representative values and row counts only:
// every cell is asserted once, in core/test/application/fair-value-investment.test.ts.
import { calculateFairValueInvestment } from "@erp/core/contracts/fair-value-investment";
import {
  fa17Contrasts as cases,
  fa17FairValueInvestment as fa17,
  fa17Limits,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fairValueInvestmentZh as zh } from "../src/financial-instruments/fair-value-investment-labels.ts";
import { fairValueInvestmentEn as en } from "../src/financial-instruments/fair-value-investment-labels-en.ts";
import { fa17Inputs } from "../src/financial-instruments/use-fair-value-investment.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  button,
  explain,
  fairValues,
  fill,
  journalTable,
  rows,
  summary,
  table,
  type Text,
} from "./fair-value-investment-support.ts";

beforeEach(() => at("?sample=FA-17"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const fvtpl = (t: Text, key: string) =>
  summary(t["fairValueInvestment.fvtplTitle"], t[`fairValueInvestment.fvtpl.${key}` as keyof Text]);
const fvoci = (t: Text, key: string) =>
  summary(t["fairValueInvestment.fvociTitle"], t[`fairValueInvestment.fvoci.${key}` as keyof Text]);
const scheduleRows = () => rows(table(zh, "scheduleTable"));
/** The accounts of one column's sale entry. */
const disposalAccounts = (key: "fvtplJournal" | "fvociJournal") =>
  rows(table(zh, key))
    .filter(([step]) => step === zh["fairValueInvestment.step.disposal"])
    .map(([, account]) => account);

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

describe("FVTPL vs FVOCI equity page: results (FAMA-35)", () => {
  it("keeps the page's FA-17 sample equal to the textbook's", () => {
    expect(fa17Inputs).toEqual(fa17.inputs);
  });

  it("opens ?sample=FA-17 with both columns side by side, two rows and both journals, reading nothing", async () => {
    const fetcher = await open();
    const group = screen.getByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "交易性金融资产与 FVOCI 权益" }).getAttribute("href"),
    ).toBe("#/fair-value-investment");
    expect(fvtpl(zh, "initialAmount")).toBe("500,000.00");
    expect(fvoci(zh, "initialAmount")).toBe("502,000.00");
    expect(fvtpl(zh, "profitOrLoss")).toBe("70,000.00");
    expect(fvoci(zh, "profitOrLoss")).toBe("12,000.00");
    expect(zh["fairValueInvestment.fvoci.retainedEarnings"]).toBe("计入留存收益合计");
    expect(zh["fairValueInvestment.fvoci.ociTransferred"]).toBe("其他综合收益转入");
    expect(fvoci(zh, "retainedEarnings")).toBe("58,000.00");
    expect(fvoci(zh, "ociTransferred")).toBe("13,000.00");
    const difference = zh["fairValueInvestment.difference"];
    expect(summary(difference, difference)).toBe("58,000.00");
    expect(screen.getByText(zh["fairValueInvestment.differenceNote"])).toBeTruthy();
    expect(scheduleRows()).toEqual([
      ["1", "530,000.00", "30,000.00", "28,000.00", "28,000.00"],
      ["2", "515,000.00", "−15,000.00", "−15,000.00", "13,000.00"],
    ]);
    expect(rows(table(zh, "fvtplJournal"))).toHaveLength(11);
    expect(rows(table(zh, "fvociJournal"))).toHaveLength(12);
    expect(screen.getByText(zh["fairValueInvestment.noJournal"])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/fair-value-investment"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = await open("en", false, "green");
    expect(fvoci(en, "retainedEarnings")).toBe("58,000.00");
    expect(
      screen.queryByRole("heading", { name: en["fairValueInvestment.principlesTitle"] }),
    ).toBeNull();
    expect(explain(en).textContent).toBe("✦ Explain both treatments");
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.fairValueInvestment.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "fairValueInvestment", inputs: fa17.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("explains the accounting in teaching mode", async () => {
    await open("zh", true);
    expect(
      screen.getByRole("heading", { name: zh["fairValueInvestment.principlesTitle"] }),
    ).toBeTruthy();
    expect(screen.getByText(zh["fairValueInvestment.principlesDesignation"])).toBeTruthy();
    expect(screen.getByText(zh["fairValueInvestment.principlesDebtContrast"])).toBeTruthy();
  });
});

describe("FVTPL vs FVOCI equity page: periods at the tail (FAMA-35)", () => {
  it("adds and removes the last period, keeping what is filled", async () => {
    await open();
    fireEvent.click(button(zh, "addPeriod"));
    expect(fairValues()).toEqual(["530000.00", "515000.00", ""]);
    expect(table(zh, "fvociJournal")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button(zh, "removePeriod"));
    fireEvent.click(button(zh, "removePeriod"));
    expect(fairValues()).toEqual(["530000.00"]);
    expect(scheduleRows()).toHaveLength(1);
  });

  it("says the shares are sold in the period of purchase when no period is left", async () => {
    await open();
    fireEvent.click(button(zh, "removePeriod"));
    fireEvent.click(button(zh, "removePeriod"));
    expect(fairValues()).toEqual([]);
    expect(screen.getByText(zh["fairValueInvestment.noFairValues"])).toBeTruthy();
    expect(button(zh, "removePeriod").disabled).toBe(true);
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(fvtpl(zh, "disposalGain")).toBe("60,000.00");
  });

  it("stops adding at 59 periods", async () => {
    await open();
    for (let count = 2; count < 59; count += 1) fireEvent.click(button(zh, "addPeriod"));
    expect(fairValues()).toHaveLength(59);
    expect(button(zh, "addPeriod").disabled).toBe(true);
  });
});

describe("FVTPL vs FVOCI equity page: the contrasts (FAMA-35)", () => {
  it("books a fall as a loss in profit or loss and in retained earnings (case 1)", async () => {
    await open();
    fill(zh, cases.falling.inputs);
    expect(fvtpl(zh, "profitOrLoss")).toBe("−37,000.00");
    expect(fvoci(zh, "retainedEarnings")).toBe("−37,000.00");
    expect(fvoci(zh, "profitOrLoss")).toBe("0.00");
  });

  it("has no investment income or retained earnings line on a sale at the carrying amount (case 4)", async () => {
    await open();
    fill(zh, cases.atCarryingAmount.inputs);
    expect(disposalAccounts("fvtplJournal")).not.toContain(
      zh["fairValueInvestment.account.investmentIncome"],
    );
    expect(disposalAccounts("fvociJournal")).not.toContain(
      zh["fairValueInvestment.account.retainedEarnings"],
    );
    expect(disposalAccounts("fvociJournal")).toHaveLength(3);
    expect(fvoci(zh, "retainedEarnings")).toBe("13,000.00");
  });

  it("computes every field at its limit within 50 ms", () => {
    const { inputs, expected } = fa17Limits.widest;
    calculateFairValueInvestment(inputs);
    const started = performance.now();
    const result = calculateFairValueInvestment(inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(!("status" in result) && result.fvoci).toEqual(expected.fvoci);
  });
});

describe("FVTPL vs FVOCI equity page: labels (FAMA-35)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    expect(zh["fairValueInvestment.explain"]).toBe("解读这两种处理");
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.fairValueInvestment.detail).toBeTruthy();
  });
});
