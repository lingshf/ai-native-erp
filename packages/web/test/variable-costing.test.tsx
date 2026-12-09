// FAMA-39 (D1090 AC4): the variable and absorption costing page (MA-16), calculated in the browser;
// only the AI interpretation calls the API, with the inputs alone. Representative values only:
// every amount is asserted once, in core/test/application/variable-costing.test.ts. One test per
// row of the task's state-transition table (S56 rule 5).
import { calculateVariableCosting } from "@erp/core/contracts/variable-costing";
import { ma16Contrasts as cases, ma16VariableCosting as ma16 } from "@erp/core/textbook";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { variableCostingZh as zh } from "../src/management/variable-costing-labels.ts";
import { variableCostingEn as en } from "../src/management/variable-costing-labels-en.ts";
import { ma16Inputs } from "../src/management/use-variable-costing.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  direction,
  explain,
  fill,
  rows,
  staleNotice,
  summary,
  table,
  variableTable,
} from "./variable-costing-support.ts";

beforeEach(() => at("?sample=MA-16"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
const sendButton = () =>
  screen.findByRole("button", {
    name: `✦ ${interpretLabels.zh.demoSend}`,
  }) as Promise<HTMLButtonElement>;

async function open(language: "zh" | "en" = "zh", teaching = false, theme = "red") {
  const fetcher = serve();
  prefer(language, teaching, theme as "red" | "green");
  render(<App />);
  await variableTable(language === "zh" ? zh : en);
  return fetcher;
}

async function showAnswer() {
  fireEvent.click(explain(zh));
  fireEvent.click(await sendButton());
  await vi.waitFor(() => expect(panel()?.textContent).toContain("演示解读：MA-1"));
}

/** Opens the page and sends ✦ with the answer held back; resolves once the panel is busy. */
async function sendHeld() {
  const fetcher = await open();
  const answered = fetcher.getMockImplementation() as typeof fetch;
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  fetcher.mockImplementation((path, init) =>
    String(path) === "/api/v1/ai/interpret"
      ? held.then(() => answered(path, init))
      : answered(path, init),
  );
  fireEvent.click(explain(zh));
  fireEvent.click(await sendButton());
  await vi.waitFor(() => expect(explain(zh).getAttribute("aria-disabled")).toBe("true"));
  return async () => release();
}

describe("variable costing page: results (FAMA-39)", () => {
  it("keeps the page's MA-16 sample equal to the textbook's", () => {
    expect(ma16Inputs).toEqual(ma16.inputs);
  });

  it("opens ?sample=MA-16 with both statements and the reconciliation, reading nothing", async () => {
    const fetcher = await open("zh", true, "red");
    const group = screen.getByRole("group", { name: "管理会计" });
    expect(
      within(group).getByRole("link", { name: "变动成本法与完全成本法" }).getAttribute("href"),
    ).toBe("#/management/variable-costing");
    expect(summary(zh["variableCosting.measure.variableProfit"])).toBe("56,000.00");
    expect(summary(zh["variableCosting.measure.absorptionProfit"])).toBe("80,000.00");
    expect(summary(zh["variableCosting.measure.difference"])).toBe("24,000.00");
    expect(direction()).toBe("完全成本法利润高 24,000.00。");
    expect(rows(table(zh, "variableTable")).at(-1)).toEqual(["营业利润", "56,000.00"]);
    expect(rows(table(zh, "absorptionTable"))).toEqual([
      ["销售收入", "400,000.00"],
      ["销货成本", "256,000.00"],
      ["毛利", "144,000.00"],
      ["变动销售及管理费用", "24,000.00"],
      ["固定销售及管理费用", "40,000.00"],
      ["营业利润", "80,000.00"],
    ]);
    expect(rows(table(zh, "reconciliationTable")).map(([, amount]) => amount)).toEqual([
      "24,000.00",
      "24,000.00",
      "0.00",
      "24,000.00",
      "0.00",
    ]);
    expect(
      screen.getByText("期末存货 2,000 件（来自期初 0 件，来自本期 2,000 件）。"),
    ).toBeTruthy();
    expect(screen.getByText("本期单位固定制造费用 12.0000（仅显示，不参与计算）。")).toBeTruthy();
    for (const key of ["description", "noJournal", "teachingSummary", "teachingFormulas"] as const)
      expect(screen.getByText(zh[`variableCosting.${key}`])).toBeTruthy();
    for (const key of ["fifo", "beginningCost"] as const)
      expect(screen.getByText(zh[`variableCosting.assumption.${key}`])).toBeTruthy();
    expect(window.location.hash).toBe("#/management/variable-costing");
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("states the same privacy on the page as the panel discloses, and sends only the inputs", async () => {
    const fetcher = await open("en", false, "green");
    expect(
      screen.queryByRole("heading", { name: en["variableCosting.principlesTitle"] }),
    ).toBeNull();
    const page = screen.getByText(en["variableCosting.privacy"]).textContent ?? "";
    fireEvent.click(explain(en));
    const { summary: told, detail } = interpretLabels.en.scopes.variableCosting;
    const send = await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` });
    expect(screen.getByText(told)).toBeTruthy();
    expect(screen.getByText(`${detail} ${interpretLabels.en.demoScope}`)).toBeTruthy();
    for (const shared of [
      "the nine inputs you typed",
      "No company name, ledger balances, journals, register data or sample id",
    ]) {
      expect(page).toContain(shared);
      expect(`${told} ${detail}`).toContain(shared);
    }
    fireEvent.click(send);
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "variableCosting", inputs: ma16.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("decides the direction by the difference's sign alone (cases 7 and 8, S56 rule 7)", async () => {
    await open();
    fill(zh, cases.noBeginningFixed.inputs);
    expect(direction()).toBe("本例两法利润相同：差额为 0.00。");
    fill(zh, cases.releasedOutweighs.inputs);
    expect(summary(zh["variableCosting.measure.difference"])).toBe("−155,000.00");
    expect(direction()).toBe("变动成本法利润高 155,000.00。");
    expect(document.body.textContent).not.toMatch(/利润相同/u);
  });

  it("shows F / P to four places for display and rounds the kept overhead once (case 3)", async () => {
    await open();
    fill(zh, cases.rounding.inputs);
    expect(screen.getByText("本期单位固定制造费用 3.3333（仅显示，不参与计算）。")).toBeTruthy();
    expect(summary(zh["variableCosting.measure.difference"])).toBe("33,333.33");
  });

  it("computes every field at its limit within 50 ms", () => {
    const widest = {
      ...ma16.inputs,
      beginningUnits: "999999999",
      beginningFixedOverheadPerUnit: "999999999.99",
      productionUnits: "999999999",
      salesUnits: "999999999",
    };
    calculateVariableCosting(widest);
    const started = performance.now();
    const result = calculateVariableCosting(widest);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status).toBe("ok");
  });
});

describe("variable costing page: state transitions (FAMA-39)", () => {
  it("valid: both statements shown and ✦ enabled", async () => {
    await open();
    expect(table(zh, "absorptionTable")).toBeTruthy();
    expect(explain(zh).disabled).toBe(false);
    expect(staleNotice()?.textContent).toBe("");
  });

  it("field issue: sales above what is available — results hidden, ✦ disabled, 'fix the inputs first'", async () => {
    await open();
    fill(zh, { salesUnits: "10001" });
    expect(screen.getByRole("alert").textContent).toBe("不能超过期初存货量与本期产量之和。");
    expect(table(zh, "variableTable")).toBeNull();
    expect(explain(zh).disabled).toBe(true);
    expect(document.getElementById("variable-costing-blocked")?.textContent).toBe(
      `${zh["variableCosting.fixFields"]} ${zh["variableCosting.explainBlocked"]}`,
    );
  });

  it("interpreting: the page's ✦ and the send button are disabled until the answer arrives", async () => {
    const answer = await sendHeld();
    const send = await sendButton();
    expect(send.disabled).toBe(true);
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(explain(zh));
    expect(panel()).not.toBeNull();
    await answer();
    await vi.waitFor(() => expect(panel()?.getAttribute("aria-busy")).toBeNull());
    await vi.waitFor(() => expect(explain(zh).getAttribute("aria-disabled")).toBeNull());
  });

  it("interpreting, then Escape: the panel closes and focus returns to the enabled ✦", async () => {
    await sendHeld();
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
    await vi.waitFor(() => expect(explain(zh).getAttribute("aria-disabled")).toBeNull());
  });

  it("input changed after ✦: the old answer is cleared and the page asks to explain again", async () => {
    await open();
    await showAnswer();
    expect(staleNotice()?.textContent).toBe("");
    fill(zh, { salesUnits: "9000" });
    expect(panel()).toBeNull();
    expect(staleNotice()?.getAttribute("role")).toBe("status");
    expect(staleNotice()?.textContent).toBe(zh["variableCosting.stale"]);
    expect(explain(zh).disabled).toBe(false);
    fireEvent.click(explain(zh));
    expect(staleNotice()?.textContent).toBe("");
  });
});

describe("variable costing page: labels (FAMA-39)", () => {
  it("has the same keys in both languages and teaching text within 120 characters", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    expect([...zh["variableCosting.teachingSummary"]].length).toBeLessThanOrEqual(120);
    const { summary: told, detail } = interpretLabels.zh.scopes.variableCosting;
    for (const shared of ["你填的九项输入", "不发公司名称、科目余额、凭证、台账数据与样例编号"]) {
      expect(zh["variableCosting.privacy"]).toContain(shared);
      expect(`${told}${detail}`).toContain(shared);
    }
    for (const labels of [zh, en])
      for (const key of ["description", "teachingSummary", "teachingFormulas"] as const)
        expect(labels[`variableCosting.${key}`]).not.toMatch(
          /产大于销|销大于产|产量大于|销量大于|more than (it )?sells|sells more/iu,
        );
  });
});
