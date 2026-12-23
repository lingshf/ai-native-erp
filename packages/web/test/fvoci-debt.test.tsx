// FAMA-34 (D1059 AC3): the FVOCI debt page (FA-16), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone. Representative values only: every cell is
// asserted once, in core/test/application/fvoci-debt.test.ts.
import { calculateFvociDebt } from "@erp/core/contracts/fvoci-debt";
import {
  fa16Contrasts as cases,
  fa16FvociDebt as fa16,
  fa16OtherBonds as otherBonds,
  fa16Refusals,
  fa16Widest,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fvociDebtZh as zh } from "../src/financial-instruments/fvoci-debt-labels.ts";
import { fvociDebtEn as en } from "../src/financial-instruments/fvoci-debt-labels-en.ts";
import { fa16Inputs } from "../src/financial-instruments/use-fvoci-debt.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  explain,
  fairValueInputs,
  field,
  fill,
  journalTable,
  rows,
  summary,
  table,
} from "./fvoci-debt-support.ts";

beforeEach(() => at("?sample=FA-16"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const steps = async () => rows(await journalTable(zh)).map(([step]) => step);
const scheduleRows = () => rows(table(zh, "scheduleTable"));
const gain = () => summary(zh["fvociDebt.disposal.totalGain"]);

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

describe("FVOCI debt page: results (FAMA-34)", () => {
  it("keeps the page's FA-16 sample equal to the textbook's", () => {
    expect(fa16Inputs).toEqual(fa16.inputs);
  });

  it("opens ?sample=FA-16 with the sample's figures, three rows and seven entries, reading nothing", async () => {
    const fetcher = await open();
    const group = screen.getByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "其他债权投资（FVOCI）" }).getAttribute("href"),
    ).toBe("#/fvoci-debt");
    expect(summary(zh["fvociDebt.measure.initialAmount"])).toBe("1,000,000.00");
    expect(summary(zh["fvociDebt.measure.effectiveRatePercent"])).toBe("9.9953 %");
    expect(summary(zh["fvociDebt.totalInterestIncome"])).toBe("312,548.91");
    expect(summary(zh["fvociDebt.disposal.carryingAmount"])).toBe("1,150,000.00");
    expect(gain()).toBe("14,451.09");
    const schedule = scheduleRows();
    expect(schedule).toHaveLength(3);
    expect(schedule[2]?.slice(-3)).toEqual(["1,150,000.00", "450.86", "14,451.09"]);
    expect(new Set(await steps())).toEqual(
      new Set(fa16.expected.entries.map(({ step }) => zh[`fvociDebt.step.${step}`])),
    );
    expect(fa16.expected.entries).toHaveLength(7);
    for (const key of ["noJournal", "disposalNote", "scheduleNote"] as const)
      expect(screen.getByText(zh[`fvociDebt.${key}`])).toBeTruthy();
    expect(
      screen.getByText(`${zh["fvociDebt.previewOnly"]} ${zh["fvociDebt.otherPeriods"]}`),
    ).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/fvoci-debt"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = await open("en", false, "green");
    expect(summary(en["fvociDebt.disposal.totalGain"])).toBe("14,451.09");
    expect(screen.queryByRole("heading", { name: en["fvociDebt.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.fvociDebt.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "fvociDebt", inputs: fa16.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("explains the accounting in teaching mode", async () => {
    await open("zh", true);
    expect(screen.getByRole("heading", { name: zh["fvociDebt.principlesTitle"] })).toBeTruthy();
    expect(screen.getByText(zh["fvociDebt.principlesEquity"])).toBeTruthy();
  });
});

describe("FVOCI debt page: the disposal period sizes the fair values (FAMA-34)", () => {
  const values = () => fairValueInputs().map((input) => input.value);
  const setD = (value: string) =>
    fireEvent.change(field(zh, "disposalPeriod"), { target: { value } });

  it("appends blank rows when d rises and cuts the tail when it falls, keeping what is filled", async () => {
    await open();
    expect(values()).toEqual(["1050000.00", "1100000.00"]);
    setD("5");
    expect(values()).toEqual(["1050000.00", "1100000.00", "", ""]);
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    setD("2");
    expect(values()).toEqual(["1050000.00"]);
    expect(scheduleRows()).toHaveLength(2);
    setD("6");
    expect(values()).toEqual(["1050000.00"]);
    expect(screen.getByRole("alert").textContent).toBe("不能超过 5。");
  });

  it("says there is no closing fair value when d is 1", async () => {
    await open();
    setD("1");
    expect(values()).toEqual([]);
    expect(screen.getByText(zh["fvociDebt.noFairValues"])).toBeTruthy();
    expect(scheduleRows()).toHaveLength(1);
  });
});

describe("FVOCI debt page: the contrasts (FAMA-34)", () => {
  async function openWith(inputs: typeof fa16.inputs) {
    await open();
    fill(zh, inputs);
  }

  it("keeps the total gain when the accumulated OCI turns negative midway (case 1)", async () => {
    await openWith(cases.negativeMidway.inputs);
    expect(scheduleRows()[1]?.at(-1)).toBe("−5,999.77");
    expect(gain()).toBe("14,451.09");
  });

  it("has no fair-value or reclassification entry when fair value equals amortised cost (case 4)", async () => {
    await openWith(cases.atAmortisedCost.inputs);
    expect(await steps()).not.toContain(zh["fvociDebt.step.ociReclassification"]);
    expect(await steps()).not.toContain(zh["fvociDebt.step.firstFairValueChange"]);
    expect(await steps()).toContain(zh["fvociDebt.step.disposal"]);
  });

  it("never shows a negative carrying amount after a zero fair value on a premium bond (case 10)", async () => {
    await openWith(otherBonds.premiumZeroFairValue.inputs);
    const [first, second] = scheduleRows();
    expect(first?.slice(-3)).toEqual(["0.00", "−103,277.17", "−103,277.17"]);
    expect(second?.slice(-2)).toEqual(["102,259.50", "−1,017.67"]);
    expect(summary(zh["fvociDebt.disposal.carryingAmount"])).toBe("101,500.00");
    expect(gain()).toBe("−1,017.67");
    expect(await steps()).toContain(zh["fvociDebt.step.ociReclassification"]);
  });

  it("says why there is no rate, with no table or journal (case 8)", async () => {
    await openWith(fa16Refusals.belowZero.inputs);
    expect(screen.getByRole("status").textContent).toBe(
      zh["fvociDebt.refusal.rate_below_zero"]
        .replace("{initialAmount}", "120,000.01")
        .replace("{undiscounted}", "120,000.00"),
    );
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("computes every field at its limit within 50 ms", () => {
    calculateFvociDebt(fa16Widest.inputs);
    const started = performance.now();
    const result = calculateFvociDebt(fa16Widest.inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "ok" && result.schedule.at(-1)).toEqual(fa16Widest.expected.lastRow);
  });
});

describe("FVOCI debt page: labels (FAMA-34)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.fvociDebt.detail).toBeTruthy();
  });
});
