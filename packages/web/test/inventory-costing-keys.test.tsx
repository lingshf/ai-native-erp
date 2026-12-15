// FAMA-20 (D958 AC): the inventory costing page by keyboard alone, and every kind of field's bound
// N passing and N+1 refused on the page — the same table the HTTP and unit tests hold at theirs.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InventoryCostingField } from "@erp/core/contracts/inventory-costing";
import { fa8InventoryCosting as fa8 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { inventoryCostingZh as zh } from "../src/inventory/inventory-costing-labels.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cell,
  comparison,
  explain,
  field,
  fill,
  noComparison,
} from "./inventory-costing-support.ts";

beforeEach(() => at("?sample=FA-8"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("inventory costing by keyboard (FAMA-20)", () => {
  it("Tabs to a field, adds and removes a row, opens ✦ with Enter and closes it with Esc", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    const revenue = tabTo(zh["costing.salesRevenue"]);
    expect(document.activeElement).toBe(revenue);
    type("60000.00");
    // FIFO: 60,000.00 − 39,350.00.
    expect((await comparison(zh)).textContent).toContain("20,650.00");
    tabTo(zh["costing.addRow"]);
    press("Enter");
    expect(document.activeElement).toBe(cell(zh, 5, "label"));
    tabTo("删除第 5 笔");
    press("Enter");
    expect(document.activeElement?.textContent).toBe(zh["costing.addRow"]);
    tabTo(`✦ ${zh["costing.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.inventoryCosting.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });
});

/** [field, the bound N, N+1, the message N+1 gets] for each kind of field (compared as text). */
const bounds: readonly (readonly [InventoryCostingField, string, string, string])[] = [
  ["openingQuantity", "1000000000", "1000000001", "超出上限（不超过 1,000,000,000）。"],
  ["openingQuantity", "0", "-1", "请输入不小于 0 的整数。"],
  ["openingQuantity", "12", "12.5", "请输入不小于 0 的整数。"],
  [
    "openingUnitCost",
    "1000000000000.00",
    "1000000000000.01",
    "超出上限（不超过 1,000,000,000,000）。",
  ],
  ["openingUnitCost", "0", "-0.01", "请输入不小于 0、最多 2 位小数的数字。"],
  ["openingUnitCost", "50.25", "50.255", "请输入不小于 0、最多 2 位小数的数字。"],
  ["salesRevenue", "1000000000000", "1000000000000.01", "超出上限（不超过 1,000,000,000,000）。"],
  ["salesRevenue", "0.01", "0.001", "请输入不小于 0、最多 2 位小数的数字。"],
  ["quantity", "1000000000", "1000000001", "超出上限（不超过 1,000,000,000）。"],
  ["quantity", "1", "0", "请输入不小于 1 的整数。"],
  ["unitCost", "1000000000000.00", "1000000000000.01", "超出上限（不超过 1,000,000,000,000）。"],
  ["unitCost", "0", "-0.01", "请输入不小于 0、最多 2 位小数的数字。"],
  // 19 code points but 21 UTF-16 units: only a count of units refuses it.
  ["label", `${"天".repeat(18)}😀`, `${"天".repeat(19)}😀`, "摘要填 1–20 个字，不能全是空格。"],
];

const isMovementField = (key: InventoryCostingField): key is "label" | "quantity" | "unitCost" =>
  ["label", "quantity", "unitCost"].includes(key);

describe("inventory costing field bounds (FAMA-20)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await comparison(zh);
    // FA-8's opening and first purchase only, so no bound can run the stock short.
    fill(zh, { ...fa8.inputs, movements: fa8.inputs.movements.slice(0, 1) });
    (isMovementField(key) ? cell(zh, 1, key) : field(zh, key as "salesRevenue")).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await comparison(zh)).toBeTruthy();
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noComparison(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});
