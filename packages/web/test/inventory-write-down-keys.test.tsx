// FAMA-22 (D979 AC): the inventory write-down page by keyboard alone, and every kind of field's
// bound N passing and N+1 refused on the page — the same rule the HTTP and unit tests hold.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InventoryWriteDownField } from "@erp/core/contracts/inventory-write-down";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { inventoryWriteDownZh as zh } from "../src/inventory/inventory-write-down-labels.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cell,
  explain,
  itemTable,
  noItemTable,
  totalFigure,
} from "./inventory-write-down-support.ts";

beforeEach(() => at("?sample=FA-9"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("inventory write-down by keyboard (FAMA-22)", () => {
  it("Tabs to a field, types, adds and removes a row, and opens ✦ with Enter", async () => {
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await itemTable(zh);
    tabTo("第 2 项：估计售价");
    type("40000.00");
    expect(totalFigure()).toBe("▼ 转回 5,000.00");
    tabTo(zh["writeDown.addRow"]);
    press("Enter");
    expect(document.activeElement).toBe(cell(zh, 4, "label"));
    tabTo("删除第 4 项");
    press("Enter");
    expect(document.activeElement?.textContent).toBe(zh["writeDown.addRow"]);
    tabTo(`✦ ${zh["writeDown.explain"]}`);
    press("Enter");
    expect(
      await screen.findByText(interpretLabels.zh.scopes.inventoryWriteDown.summary),
    ).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
  });
});

const tooLarge = "超出上限（不超过 1,000,000,000,000）。";
const notDecimal = "请输入不小于 0、最多 2 位小数的数字。";
/** [field, the bound N, N+1, the message N+1 gets] for each kind of field (compared as text). */
const bounds: readonly (readonly [InventoryWriteDownField, string, string, string])[] = [
  ["sellingPrice", "1000000000000.00", "1000000000000.01", tooLarge],
  ["costToComplete", "0", "-0.01", notDecimal],
  ["sellingCosts", "12.25", "12.255", notDecimal],
  // Row 3's cost is 25,000.00: its allowance may equal the cost, not exceed it by a cent.
  ["existingAllowance", "25000.00", "25000.01", "已有准备不能超过该项成本。"],
  // 41 UTF-16 units in 40 code points: the bound counts units.
  ["label", `${"货".repeat(38)}😀`, `${"货".repeat(39)}😀`, "名称填 1–40 个字，不能全是空格。"],
];

describe("inventory write-down field bounds (FAMA-22)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await itemTable(zh);
    cell(zh, 3, key).focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await itemTable(zh)).toBeTruthy();
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
    type(over);
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(noItemTable(zh)).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});
