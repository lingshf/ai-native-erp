// FAMA-37 (D1077 AC3): the convertible bond page (FA-19), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone. Representative values only: every cell is
// asserted once, in core/test/application/bond-payable.test.ts. One test per row of the task's
// state-transition table.
import { calculateBondPayable } from "@erp/core/contracts/bond-payable";
import {
  fa19BondPayable as fa19,
  fa19Contrasts as cases,
  fa19Limits,
  fa19Refusals,
  fa19Smallest,
} from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { bondPayableZh as zh } from "../src/financial-instruments/bond-payable-labels.ts";
import { bondPayableEn as en } from "../src/financial-instruments/bond-payable-labels-en.ts";
import { fa19Inputs } from "../src/financial-instruments/use-bond-payable.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { at, explain, fill, journalTable, rows, summary, table } from "./bond-payable-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-19"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const steps = async () => rows(await journalTable(zh)).map(([step]) => step);
type MeasureKey = keyof typeof zh & `bondPayable.measure.${string}`;
const measure = (key: MeasureKey extends `bondPayable.measure.${infer K}` ? K : never) =>
  summary(zh[`bondPayable.measure.${key}`]);
const alertText = () => screen.getByRole("alert").textContent;

async function open(language: "zh" | "en" = "zh", teaching = false, theme = "red") {
  const fetcher = serve();
  prefer(language, teaching, theme as "red" | "green");
  render(<App />);
  await journalTable(language === "zh" ? zh : en);
  return fetcher;
}

describe("bond-payable page: results (FAMA-37)", () => {
  it("keeps the page's FA-19 sample equal to the textbook's", () => {
    expect(fa19Inputs).toEqual(fa19.inputs);
  });

  it("opens ?sample=FA-19 split → amortisation → conversion, reading nothing", async () => {
    const fetcher = await open("zh", true, "red");
    const group = screen.getByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "可转换公司债券（发行方）" }).getAttribute("href"),
    ).toBe("#/bond-payable");
    const headings = screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent);
    expect(headings.slice(0, 3)).toEqual([
      zh["bondPayable.section.split"],
      zh["bondPayable.section.amortisation"],
      zh["bondPayable.section.conversion"],
    ]);
    expect(measure("liabilityComponent")).toBe("87,011.57");
    expect(measure("equityComponent")).toBe("12,988.43");
    expect(measure("interestAdjustment")).toBe("借方 12,988.43");
    expect(measure("carryingAtConversion")).toBe("91,830.26");
    expect(measure("capitalReserve")).toBe("94,818.69");
    const schedule = rows(table(zh, "scheduleTable"));
    expect(schedule).toHaveLength(2);
    expect(schedule[0]?.[2]).toBe("4,350.58");
    expect(await steps()).toContain(zh["bondPayable.step.firstInterest"]);
    for (const key of ["description", "noJournal", "scheduleNote", "otherPeriods"] as const)
      expect(screen.getByText(zh[`bondPayable.${key}`], { exact: false })).toBeTruthy();
    expect(screen.getByText(zh["bondPayable.principlesMirror"])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/bond-payable"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = await open("en", false, "green");
    expect(summary(en["bondPayable.measure.liabilityComponent"])).toBe("87,011.57");
    expect(screen.queryByRole("heading", { name: en["bondPayable.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.bondPayable.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "bondPayable", inputs: fa19.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("bond-payable page: contrasts and limits (FAMA-37)", () => {
  it("marks a premium's adjustment as a credit in words (case 4)", async () => {
    await open();
    fill(zh, cases.premium.inputs);
    expect(measure("interestAdjustment")).toBe("贷方 4,329.48");
    expect(measure("interestAdjustmentAtConversion")).toBe("贷方 2,723.25");
  });

  it.each([
    ["zh", zh, "显示的利息费用 = 舍入后的期末 − 期初 + 票面利息"],
    ["en", en, "the shown expense = rounded closing − opening + coupon"],
  ] as const)(
    "shows case 8's period 1 as 0.08 → 0.09, expense 0.01, and why (%s)",
    async (language, labels, rule) => {
      await open(language);
      fill(labels, fa19Limits.cents.inputs);
      expect(rows(table(labels, "scheduleTable"))[0]?.slice(1)).toEqual([
        "0.08",
        "0.01",
        "0.00",
        "0.01",
        "0.09",
      ]);
      expect(screen.getByText(rule, { exact: false })).toBeTruthy();
    },
  );

  it("puts a note, not empty entries, where period 1's would be (case 12)", async () => {
    await open();
    fill(zh, fa19Smallest.inputs);
    const shown = rows(await journalTable(zh));
    expect(shown.map(([step]) => step)).not.toContain(zh["bondPayable.step.firstInterest"]);
    expect(shown.map(([step]) => step)).not.toContain(zh["bondPayable.step.firstCoupon"]);
    expect(shown.findIndex(([text]) => text === zh["bondPayable.noInterestEntry"])).toBe(3);
    expect(screen.queryByText(zh["bondPayable.otherPeriods"], { exact: false })).toBeNull();
  });

  it("says why the share capital is refused (case 6)", async () => {
    await open();
    fill(zh, fa19Refusals.shareCapitalExceeds.inputs);
    expect(alertText()).toBe(
      zh["bondPayable.refusal.shareCapitalExceeds"]
        .replace("{carrying}", "91,830.26")
        .replace("{equity}", "12,988.43"),
    );
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("computes every field at its limit within 50 ms", () => {
    const { inputs } = fa19Limits.widest;
    calculateBondPayable(inputs);
    const started = performance.now();
    const result = calculateBondPayable(inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "ok" && result.schedule).toHaveLength(60);
  });
});

describe("bond-payable page: state transitions (FAMA-37)", () => {
  const noEquity = zh["bondPayable.refusal.noEquity"];
  const splitFails = zh["bondPayable.refusal.splitFails"];

  it("ok → proceeds 87,011.57: no equity, read as an ordinary bond; ✦ enabled", async () => {
    await open();
    fill(zh, { proceeds: fa19Refusals.noEquity.inputs.proceeds });
    expect(alertText()).toBe(noEquity);
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("E = 0 → proceeds 80,000.00: the split fails, no ordinary bond mentioned", async () => {
    await open();
    fill(zh, { proceeds: "87011.57" });
    fill(zh, { proceeds: "80000.00" });
    expect(alertText()).toBe(splitFails);
    expect(alertText()).not.toContain("普通债券");
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("invalid → proceeds 100,000.00: ok, no refusal", async () => {
    await open();
    fill(zh, { proceeds: "80000.00" });
    fill(zh, { proceeds: "100000.00" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(measure("equityComponent")).toBe("12,988.43");
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("ok → conversion period 6: the cap 5 beside the field, ✦ blocked with a reason", async () => {
    await open();
    fill(zh, { conversionPeriod: "6" });
    expect(alertText()).toBe("不能超过 5。");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("bond-payable-blocked")?.textContent).toBe(
      `${zh["bondPayable.fixFields"]} ${zh["bondPayable.explainBlocked"]}`,
    );
  });

  it("field issue → periods 6: ok again", async () => {
    await open();
    fill(zh, { conversionPeriod: "6" });
    fill(zh, { periods: "6" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(measure("carryingAtConversion")).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("answer shown → any input changed: the old answer is cleared", async () => {
    await open();
    fireEvent.click(explain(zh));
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` }),
    );
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()?.textContent).toContain("演示解读：MA-1"));
    fill(zh, { shareCapital: "20000.00" });
    expect(panel()).toBeNull();
    expect(screen.queryByText("演示解读：MA-1")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });
});

describe("bond-payable page: labels (FAMA-37)", () => {
  it("has the same keys in both languages and a disclosure naming what is sent", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const { summary: told, detail } = interpretLabels.zh.scopes.bondPayable;
    expect(told).toContain(
      "发送你填的七项输入、拆分与转股结果、逐期表第 1、2 行与转股期一行、转股分录",
    );
    expect(detail).toContain("不发送完整逐期表和其他分录");
    expect(`${told}${detail}`).not.toMatch(/不发送?面值|不发送?(发行)?价款/u);
    expect(interpretLabels.en.scopes.bondPayable.detail).toBeTruthy();
  });
});
