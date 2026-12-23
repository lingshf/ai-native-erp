// FAMA-20 (D958): the inventory costing page (FA-8), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fa8InventoryCosting as fa8, fa8Contrasts, fa8OverIssue } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  inventoryCostingEn as en,
  inventoryCostingZh as zh,
} from "../src/inventory/inventory-costing-labels.ts";
import { fa8Inputs } from "../src/inventory/use-inventory-costing.ts";
import { decimalText } from "../src/management/page-text.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cell,
  comparison,
  expectedComparison,
  explain,
  fill,
  movementRows,
  noComparison,
  rows,
} from "./inventory-costing-support.ts";

beforeEach(() => at("?sample=FA-8"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const journal = (name: string) => screen.getByRole("region", { name }).textContent;

describe("inventory costing page: results (FAMA-20)", () => {
  it("keeps the page's FA-8 sample equal to the textbook's", () => {
    expect(fa8Inputs).toEqual(fa8.inputs);
  });

  it("opens ?sample=FA-8 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "资产" });
    expect(within(group).getByRole("link", { name: "存货计价方法对照" }).getAttribute("href")).toBe(
      "#/inventory-costing",
    );
    const ranks = { fifo: "最低", weightedAverage: "最高", movingAverage: "" };
    expect(rows(await comparison(zh))).toEqual(expectedComparison(zh, "zh", fa8.expected, ranks));
    const entries = journal("分录预览");
    for (const cost of ["39,350.00", "39,795.92", "39,500.69"])
      expect(entries).toContain(`借：主营业务成本${cost}贷：库存商品${cost}`);
    expect(entries).toContain("仅预览，不记账。");
    for (const key of [
      "noJournal",
      "rounding",
      "principlesPrices",
      "principlesConsistency",
    ] as const)
      expect(screen.getByText(zh[`costing.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/inventory-costing"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows each issue's cost, FIFO open and the moving average folded", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    const [fifo, moving] = document.querySelectorAll("details");
    expect([fifo?.open, moving?.open]).toEqual([true, false]);
    const n = (value: string) => decimalText(value, "zh");
    expect(rows(within(fifo as HTMLElement).getByRole("table"))).toEqual(
      fa8.expected.fifo.issues.map((issue) => [issue.label, n(issue.cost)]),
    );
    expect(rows(within(moving as HTMLElement).getByRole("table"))).toEqual(
      fa8.expected.movingAverage.issues.map((issue) => [
        issue.label,
        n(issue.unitCost),
        n(issue.cost),
      ]),
    );
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    const ranks = { fifo: "lowest", weightedAverage: "highest", movingAverage: "" };
    expect(rows(await comparison(en))).toEqual(expectedComparison(en, "en", fa8.expected, ranks));
    expect(screen.queryByRole("heading", { name: en["costing.principlesTitle"] })).toBeNull();
    expect(journal("Journal preview")).toContain(
      "Dr Cost of goods sold39,350.00Cr Inventory39,350.00",
    );
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.inventoryCosting.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "inventoryCosting", inputs: fa8.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("reverses the ranks when prices fall", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    fill(zh, fa8Contrasts.fallingPrices.inputs);
    const ranks = { fifo: "最高", weightedAverage: "最低", movingAverage: "" };
    expect(rows(await comparison(zh))).toEqual(
      expectedComparison(zh, "zh", fa8Contrasts.fallingPrices.expected, ranks),
    );
  });
});

describe("inventory costing page: inputs and errors (FAMA-20)", () => {
  it.each([
    ["quantity", "0", "请输入不小于 1 的整数。"],
    ["unitCost", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
    ["label", "   ", "摘要填 1–20 个字，不能全是空格。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (column, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await comparison(zh);
      const input = cell(zh, 3, column);
      fireEvent.change(input, { target: { value } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(text);
      expect(input.getAttribute("aria-describedby")).toBe(alert.id);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(noComparison(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      const reason = `${zh["costing.incomplete"]} ${zh["costing.explainBlocked"]}`;
      const name = `✦ ${zh["costing.explain"]}`;
      expect(screen.getByRole("button", { name, description: reason })).toBe(explain(zh));
    },
  );

  it("refuses an issue beyond the stock under that row's quantity", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    fill(zh, fa8OverIssue);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("这笔发出超过了当时的结存数量。");
    expect(cell(zh, 2, "quantity").getAttribute("aria-describedby")).toBe(alert.id);
    expect(noComparison(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("disables and clears the unit cost when a row becomes an issue", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    expect(cell(zh, 1, "unitCost").value).not.toBe("");
    fireEvent.change(cell(zh, 1, "kind"), { target: { value: "issue" } });
    expect(cell(zh, 1, "unitCost").disabled).toBe(true);
    expect(cell(zh, 1, "unitCost").value).toBe("");
  });

  it("adds up to twenty rows, then disables Add and says why; removing all says 1–20", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    const add = screen.getByRole("button", { name: zh["costing.addRow"] }) as HTMLButtonElement;
    while (movementRows().length < 20) fireEvent.click(add);
    expect(add.disabled).toBe(true);
    expect(screen.getByText(zh["costing.maxRows"])).toBeTruthy();
    for (let row = 20; row >= 1; row -= 1)
      fireEvent.click(screen.getByRole("button", { name: `删除第 ${row} 笔` }));
    expect(screen.getByRole("alert").textContent).toBe("请填 1–20 笔收发。");
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });

  it("starts empty with no errors, and fills FA-8 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["costing.sample"] });
    expect(movementRows()).toHaveLength(1);
    expect(noComparison(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    const ranks = { fifo: "最低", weightedAverage: "最高", movingAverage: "" };
    expect(rows(await comparison(zh))).toEqual(expectedComparison(zh, "zh", fa8.expected, ranks));
  });
});

describe("inventory costing page: labels (FAMA-20)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.inventoryCosting.detail).toBeTruthy();
  });
});
