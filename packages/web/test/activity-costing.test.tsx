// FAMA-15 (D923, D933): the activity-based costing page (MA-7), calculated in the browser; only the
// AI interpretation calls the API, with the two input tables alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActivityCostingIssueCode } from "@erp/core/contracts/activity-costing";
import { ma7ActivityCosting } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { activityCostingEn, activityCostingZh } from "../src/management/activity-costing-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { ma7Inputs } from "../src/management/use-activity-costing.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

const zh = activityCostingZh;
const en = activityCostingEn;
type Text = typeof zh | typeof en;
const at = (path: string) => window.history.replaceState(null, "", `/#/management/${path}`);
beforeEach(() => at("activity-costing?sample=MA-7"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const prefer = (language: "zh" | "en", teaching: boolean, theme: "red" | "green") =>
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
const table = (t: Text, key: "ratesTable" | "compareTable" | "productsTable" | "activitiesTable") =>
  screen.findByRole("table", { name: t[`activityCosting.${key}`] });
const bodyRows = (element: HTMLElement) =>
  within(element)
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);
const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const explain = (t: Text) =>
  screen.getByRole("button", { name: `✦ ${t["activityCosting.explain"]}` }) as HTMLButtonElement;
const { expected } = ma7ActivityCosting;

/** A comparison row as the page should show it, built from the interpret scope's JSON (AC4). */
function expectedRow(product: (typeof expected.products)[number], t: Text, language: "zh" | "en") {
  const amount = (value: string) => decimalText(value, language);
  const traditional = product.traditional;
  if (traditional.status !== "value") throw new Error("MA-7 has labor hours");
  return [
    product.name,
    ...[product.abcOverhead, product.abcUnitOverhead, product.abcUnitCost].map(amount),
    ...[traditional.overhead, traditional.unitOverhead, traditional.unitCost].map(amount),
    amount(traditional.difference),
    t[`activityCosting.verdict.${traditional.verdict}`],
  ].join("");
}

describe("activity-based costing page (FAMA-15)", () => {
  it("keeps the page's MA-7 sample equal to the textbook's", () => {
    expect(ma7Inputs).toEqual(ma7ActivityCosting.inputs);
  });

  it("opens ?sample=MA-7 with every cell equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(within(group).getByRole("link", { name: "作业成本法" }).getAttribute("href")).toBe(
      "#/management/activity-costing",
    );
    expect(bodyRows(await table(zh, "ratesTable"))).toEqual([
      "生产准备1,000.00",
      "质量检验200.00",
      "机器运行10.00",
      `${zh["activityCosting.traditionalRate"]}20.00`,
    ]);
    expect(bodyRows(await table(zh, "compareTable"))).toEqual(
      expected.products.map((product) => expectedRow(product, zh, "zh")),
    );
    expect(bodyRows(await table(zh, "compareTable"))[0]).toBe(
      "A（标准款）58,000.0058.00128.0080,000.0080.00150.00−22.00传统法高估",
    );
    for (const key of ["method", "rounding", "noJournal", "principles"] as const)
      expect(screen.getByText(zh[`activityCosting.${key}`])).toBeTruthy();
    expect(screen.getByRole("heading", { name: "会计原理" })).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/activity-costing"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(paths.filter((path) => path.startsWith("/api/v1/ma"))).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(bodyRows(await table(en, "compareTable"))).toEqual(
      expected.products.map((product) => expectedRow(product, en, "en")),
    );
    expect(screen.getByText("Undercosted")).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: en["activityCosting.principlesTitle"] }),
    ).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.activityCosting.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "activityCosting", inputs: ma7ActivityCosting.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("shows N/A without a verdict in every traditional cell when there are no labor hours", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh, "compareTable");
    for (const product of ["A（标准款）", "B（定制款）"])
      fireEvent.change(input(`${product}：直接人工工时`), { target: { value: "0" } });
    const na = zh["activityCosting.notApplicable"];
    expect(bodyRows(await table(zh, "ratesTable")).at(-1)).toBe(
      `${zh["activityCosting.traditionalRate"]}${na}`,
    );
    expect(bodyRows(await table(zh, "compareTable"))).toEqual([
      `A（标准款）58,000.0058.00128.00${na.repeat(5)}`,
      `B（定制款）42,000.00210.00360.00${na.repeat(5)}`,
    ]);
    for (const verdict of ["传统法低估", "传统法高估", "持平"])
      expect(screen.queryByText(verdict)).toBeNull();
  });

  it("names the activity whose drivers add up to 0, with no result and ✦ disabled", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh, "compareTable");
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    for (const product of ["A（标准款）", "B（定制款）"])
      fireEvent.change(input(`生产准备：${product}动因量`), { target: { value: "0" } });
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(zh["activityCosting.issue.zero_driver_total"]);
    expect(input("生产准备：作业").getAttribute("aria-describedby")).toBe(alert.id);
    expect(screen.queryByRole("table", { name: zh["activityCosting.compareTable"] })).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByText(new RegExp(zh["activityCosting.explainBlocked"], "u"))).toBeTruthy();
  });

  it("adds products and activities up to 10 each, never an 11th, keeping drivers aligned", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await table(zh, "compareTable");
    const addProduct = screen.getByRole("button", { name: zh["activityCosting.addProduct"] });
    const addActivity = screen.getByRole("button", { name: zh["activityCosting.addActivity"] });
    for (let row = 3; row <= 11; row += 1) fireEvent.click(addProduct);
    for (let row = 4; row <= 11; row += 1) fireEvent.click(addActivity);
    expect(within(await table(zh, "productsTable")).getAllByRole("row")).toHaveLength(1 + 10);
    expect(within(await table(zh, "activitiesTable")).getAllByRole("row")).toHaveLength(1 + 10);
    expect((addProduct as HTMLButtonElement).disabled).toBe(true);
    expect((addActivity as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(zh["activityCosting.maxRows"])).toBeTruthy();
    expect(screen.queryByLabelText("产品 11：产品")).toBeNull();
    expect(input("作业 10：产品 10动因量").value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "删除A（标准款）" }));
    expect((addProduct as HTMLButtonElement).disabled).toBe(false);
    expect(input("生产准备：B（定制款）动因量").value).toBe("20");
    expect(screen.queryByLabelText("生产准备：A（标准款）动因量")).toBeNull();
  });

  it("starts empty without errors and fills MA-7 from the button; every control takes focus", async () => {
    at("activity-costing");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["activityCosting.sample"] });
    expect(screen.queryByRole("table", { name: zh["activityCosting.compareTable"] })).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    for (const control of [input("产品 1：单位直接成本"), input("作业 1：产品 1动因量")]) {
      control.focus();
      expect(document.activeElement).toBe(control);
      expect(control.tabIndex).toBe(0);
    }
    sample.focus();
    fireEvent.click(document.activeElement as HTMLElement);
    expect(await table(zh, "compareTable")).toBeTruthy();
    explain(zh).focus();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("has a label for every issue, column and verdict in both languages", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const codes: ActivityCostingIssueCode[] = [
      ...["invalid_name", "invalid_decimal", "too_large", "not_positive"],
      ...["duplicate_name", "usage_mismatch", "zero_driver_total"],
      ...["products_out_of_range", "activities_out_of_range"],
    ] as ActivityCostingIssueCode[];
    const keys = [
      ...codes.map((code) => `issue.${code}`),
      ...["abcOverhead", "abcUnitOverhead", "abcUnitCost", "overhead", "unitOverhead", "unitCost"],
      ...[
        "difference",
        "verdict.undercosted",
        "verdict.overcosted",
        "verdict.even",
        "notApplicable",
      ],
    ].map((key) => `activityCosting.${key}`);
    for (const labels of [zh, en] as Record<string, string>[])
      for (const key of keys) expect(labels[key], key).toBeTruthy();
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.activityCosting.detail).toBeTruthy();
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["activityCosting.explain"],
  reasonId: "activity-costing-blocked",
  reason: `${t["activityCosting.incomplete"]} ${t["activityCosting.explainBlocked"]}`,
});
const unitsOfA = (t: Text) =>
  input(
    t["activityCosting.fieldOf"]
      .replace("{row}", "A（标准款）")
      .replace("{field}", t["activityCosting.units"]),
  );

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("activity costing's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("activity-costing");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["activityCosting.sample"] });
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("gives the same reason when a field is out of range", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await table(t, "compareTable");
    fireEvent.change(unitsOfA(t), { target: { value: "0" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expectBlockedAndDescribed(blockedExplain(language, t));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await table(t, "compareTable");
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(unitsOfA(t), { target: { value: "" } }),
    );
  });
});
