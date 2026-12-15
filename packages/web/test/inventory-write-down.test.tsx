// FAMA-22 (D979): the inventory write-down page (FA-9), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fa9AllowanceAboveCost,
  fa9Contrasts,
  fa9InventoryWriteDown as fa9,
} from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  inventoryWriteDownEn as en,
  inventoryWriteDownZh as zh,
} from "../src/inventory/inventory-write-down-labels.ts";
import { fa9Inputs } from "../src/inventory/use-inventory-write-down.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cell,
  expectedRows,
  explain,
  fill,
  inputRows,
  itemTable,
  noItemTable,
  rows,
  totalFigure,
} from "./inventory-write-down-support.ts";

beforeEach(() => at("?sample=FA-9"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const journal = (name: string) => screen.getByRole("region", { name }).textContent;

describe("inventory write-down page: results (FAMA-22)", () => {
  it("keeps the page's FA-9 sample equal to the textbook's", () => {
    expect(fa9Inputs).toEqual(fa9.inputs);
  });

  it("opens ?sample=FA-9 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "资产" });
    expect(within(group).getByRole("link", { name: "存货跌价准备" }).getAttribute("href")).toBe(
      "#/inventory-write-down",
    );
    expect(rows(await itemTable(zh))).toEqual(expectedRows(zh, "zh", fa9.expected));
    expect(totalFigure()).toBe("▲ 计提 2,836.45");
    expect(screen.getByText("应有准备 7,836.45 − 已有准备 5,000.00")).toBeTruthy();
    expect(screen.getByText("期末账面价值 101,163.55")).toBeTruthy();
    expect(screen.getByText("按总额比较：差额 0.00；逐项比较：应有准备 7,836.45")).toBeTruthy();
    expect(journal("分录预览")).toContain(
      "借：资产减值损失5,836.45贷：存货跌价准备5,836.45借：存货跌价准备3,000.00贷：资产减值损失3,000.00",
    );
    for (const key of [
      "noJournal",
      "assumptions",
      "previewOnly",
      "usGaap",
      "principlesItem",
    ] as const)
      expect(screen.getByText(zh[`writeDown.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/inventory-write-down"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(rows(await itemTable(en))).toEqual(expectedRows(en, "en", fa9.expected));
    expect(totalFigure()).toBe("▲ Provision 2,836.45");
    expect(screen.queryByRole("heading", { name: en["writeDown.principlesTitle"] })).toBeNull();
    expect(journal("Journal preview")).toContain(
      "Dr Impairment loss5,836.45Cr Allowance for inventory write-down5,836.45",
    );
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.inventoryWriteDown.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "inventoryWriteDown", inputs: fa9.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("inventory write-down page: contrasts (FAMA-22)", () => {
  it.each([
    ["fullReversal", "▼ 转回 5,000.00", "借：存货跌价准备2,000.00贷：资产减值损失2,000.00"],
    ["nrvBelowZero", "▲ 计提 7,836.45", "借：资产减值损失5,000.00贷：存货跌价准备5,000.00"],
    ["noAdjustment", "— 无需调整", "分录预览本期无需调整，没有分录。"],
  ] as const)(
    "shows the %s contrast in words, icons and as an entry",
    async (name, figure, entry) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await itemTable(zh);
      fill(zh, fa9Contrasts[name].inputs);
      expect(rows(await itemTable(zh))).toEqual(
        expectedRows(zh, "zh", fa9Contrasts[name].expected),
      );
      expect(totalFigure()).toBe(figure);
      expect(journal("分录预览")).toContain(entry);
      expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
    },
  );

  it("notes the negative net realizable value on its row and contrasts the total", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await itemTable(zh);
    fill(zh, fa9Contrasts.nrvBelowZero.inputs);
    const note = within(await itemTable(zh)).getByText("可变现净值为负，减记以成本为限");
    expect(note.closest("tr")?.querySelector("th")?.textContent).toBe("残损样品");
    expect(
      screen.getByText("按总额比较：差额 3,136.45；逐项比较：应有准备 12,836.45"),
    ).toBeTruthy();
  });
});

describe("inventory write-down page: inputs and errors (FAMA-22)", () => {
  it.each([
    ["existingAllowance", "36000.01", "已有准备不能超过该项成本。"],
    ["cost", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
    ["label", "   ", "名称填 1–40 个字，不能全是空格。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await itemTable(zh);
      const input = cell(zh, 2, key);
      fireEvent.change(input, { target: { value } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(text);
      expect(input.getAttribute("aria-describedby")).toBe(alert.id);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(noItemTable(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      const reason = `${zh["writeDown.incomplete"]} ${zh["writeDown.explainBlocked"]}`;
      const name = `✦ ${zh["writeDown.explain"]}`;
      expect(screen.getByRole("button", { name, description: reason })).toBe(explain(zh));
    },
  );

  it("checks the row rule on the textbook's one-cent-over case", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await itemTable(zh);
    fill(zh, fa9AllowanceAboveCost.inputs);
    expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
      "已有准备不能超过该项成本。",
    ]);
    expect(cell(zh, 2, "existingAllowance").getAttribute("aria-invalid")).toBe("true");
  });

  it("adds up to eight items, then disables Add and says why; removing all says 1–8", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await itemTable(zh);
    const add = screen.getByRole("button", { name: "加一项" }) as HTMLButtonElement;
    for (let row = 4; row <= 8; row += 1) fireEvent.click(add);
    expect(add.disabled).toBe(true);
    expect(screen.getByText("最多 8 个存货项目。")).toBeTruthy();
    for (let row = 8; row >= 1; row -= 1)
      fireEvent.click(screen.getByRole("button", { name: `删除第 ${row} 项` }));
    expect(screen.getByRole("alert").textContent).toBe("请填 1–8 个存货项目。");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("starts with one empty item and no errors, and fills FA-9 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["writeDown.sample"] });
    expect(inputRows()).toHaveLength(1);
    expect(noItemTable(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await itemTable(zh))).toEqual(expectedRows(zh, "zh", fa9.expected));
  });
});

describe("inventory write-down page: labels (FAMA-22)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.inventoryWriteDown.detail).toBeTruthy();
  });
});
