// FAMA-33 (D1055 AC3): the debt-investment page (FA-15), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone. Representative values only: every cell is
// asserted once, in core/test/application/debt-investment.test.ts.
import { calculateDebtInvestment } from "@erp/core/contracts/debt-investment";
import {
  fa15Contrasts as cases,
  fa15DebtInvestment as fa15,
  fa15Refusals,
  fa15Widest,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { debtInvestmentZh as zh } from "../src/financial-instruments/debt-investment-labels.ts";
import { debtInvestmentEn as en } from "../src/financial-instruments/debt-investment-labels-en.ts";
import { fa15Inputs } from "../src/financial-instruments/use-debt-investment.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  explain,
  fill,
  journalTable,
  rows,
  summary,
  table,
} from "./debt-investment-support.ts";

beforeEach(() => at("?sample=FA-15"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const steps = async () => rows(await journalTable(zh)).map(([step]) => step);
const scheduleRows = () => rows(table(zh, "scheduleTable"));

describe("debt-investment page: results (FAMA-33)", () => {
  it("keeps the page's FA-15 sample equal to the textbook's", () => {
    expect(fa15Inputs).toEqual(fa15.inputs);
  });

  it("opens ?sample=FA-15 with the sample's figures, five rows and three entries, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "债权投资（摊余成本）" }).getAttribute("href"),
    ).toBe("#/debt-investment");
    expect(new Set(await steps())).toEqual(
      new Set([
        zh["debtInvestment.step.initialRecognition"],
        zh["debtInvestment.step.firstInterest"],
        zh["debtInvestment.step.firstCoupon"],
      ]),
    );
    expect(summary(zh["debtInvestment.measure.initialAmount"])).toBe("1,000,000.00");
    expect(summary(zh["debtInvestment.measure.interestAdjustment"])).toBe("−250,000.00");
    expect(summary(zh["debtInvestment.measure.effectiveRatePercent"])).toBe("9.9953 %");
    expect(summary(zh["debtInvestment.totalInterestIncome"])).toBe("545,000.00");
    const schedule = scheduleRows();
    expect(schedule).toHaveLength(5);
    expect(schedule[0]?.at(-1)).toBe("1,040,953.19");
    expect(schedule[4]?.at(-1)).toBe("1,250,000.00");
    for (const key of ["description", "noJournal", "previewOnly", "principlesAnchor"] as const)
      expect(screen.getByText(zh[`debtInvestment.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/debt-investment"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await screen.findByRole("table", { name: en["debtInvestment.journalTable"] });
    expect(summary(en["debtInvestment.measure.initialAmount"])).toBe("1,000,000.00");
    expect(
      screen.queryByRole("heading", { name: en["debtInvestment.principlesTitle"] }),
    ).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.debtInvestment.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "debtInvestment", inputs: fa15.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("debt-investment page: the contrasts (FAMA-33)", () => {
  async function open(inputs: typeof fa15.inputs) {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    fill(zh, inputs);
  }

  it("shows five rows for the premium (case 1)", async () => {
    await open(cases.premium.inputs);
    expect(scheduleRows()).toHaveLength(5);
    expect(summary(zh["debtInvestment.measure.effectiveRatePercent"])).toBe("5.0742 %");
  });

  it("has no coupon-collection entry for a zero-coupon bond (case 3)", async () => {
    await open(cases.zeroCoupon.inputs);
    expect(await steps()).not.toContain(zh["debtInvestment.step.firstCoupon"]);
    expect(await steps()).toContain(zh["debtInvestment.step.firstInterest"]);
  });

  it("lists all 60 rows for the small long bond (case 8)", async () => {
    await open(cases.smallLong.inputs);
    expect(scheduleRows()).toHaveLength(60);
  });

  it.each([
    ["case 6", "belowZero", "rate_below_zero"],
    ["case 7", "aboveLimit", "rate_above_limit"],
  ] as const)(
    "%s says why there is no rate, with no schedule or journal",
    async (_, name, reason) => {
      await open(fa15Refusals[name].inputs);
      const { initialAmount, undiscountedCashFlows } = fa15Refusals[name].expected;
      const n = (value: string) => Number(value).toLocaleString("zh", { minimumFractionDigits: 2 });
      expect(screen.getByRole("status").textContent).toBe(
        zh[`debtInvestment.refusal.${reason}`]
          .replace("{initialAmount}", n(initialAmount))
          .replace("{undiscounted}", n(undiscountedCashFlows)),
      );
      expect(table(zh, "scheduleTable")).toBeNull();
      expect(table(zh, "journalTable")).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    },
  );

  it("computes every field at its limit within 50 ms", () => {
    calculateDebtInvestment(fa15Widest.inputs);
    const started = performance.now();
    const result = calculateDebtInvestment(fa15Widest.inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "ok" && result.schedule.at(-1)).toEqual(fa15Widest.expected.lastRow);
  });
});

describe("debt-investment page: labels (FAMA-33)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.debtInvestment.detail).toBeTruthy();
  });
});
