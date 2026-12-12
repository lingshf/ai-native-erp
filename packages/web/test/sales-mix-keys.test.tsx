// FAMA-53 (D1174, S64 rules 24, 26): the three state-changing operations, each done by the
// keyboard, asserting the buttons' state, where the focus lands and what ✦ says: adding products
// up to 6, removing them down to 2, and clearing the target profit.
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { salesMixZh as zh } from "../src/sales-mix/sales-mix-labels.ts";
import {
  addButton,
  breakEvenRevenue,
  column,
  explain,
  field,
  figure,
  open,
  press,
  removeButton,
  rowCount,
  shown,
  type,
  usable,
} from "./sales-mix-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Focuses a button and presses Enter on it. */
function enter(button: HTMLButtonElement) {
  button.focus();
  press("Enter");
}
const prices = () =>
  [...Array(rowCount()).keys()].map((index) => field(`products.${index}.price`).value);

describe("FAMA-53 product and target operations by keyboard", () => {
  it("adding products up to 6 focuses each new price, then disables; ✦ waits", async () => {
    await open("?sample=MA-22");
    for (let rows = 4; rows <= 6; rows++) {
      enter(addButton());
      expect(rowCount()).toBe(rows);
      expect(document.activeElement).toBe(field(`products.${rows - 1}.price`));
    }
    expect(addButton().disabled).toBe(true);
    expect(removeButton(6).disabled).toBe(false);
    expect(breakEvenRevenue()).toBeUndefined();
    expect(explain().title).toBe(zh["sm.incomplete"]);
  });

  it("removing focuses the product before (the next for product 1); two products stay", async () => {
    await open("?sample=MA-22");
    enter(addButton());
    enter(removeButton(4));
    expect(document.activeElement).toBe(field("products.2.price"));
    enter(removeButton(1));
    expect(document.activeElement).toBe(field("products.0.price"));
    expect(prices()).toEqual(["80.00", "50.00"]);
    expect(removeButton(1).disabled).toBe(true);
    expect(removeButton(2).disabled).toBe(true);
    expect(addButton().disabled).toBe(false);
    expect(figure(zh["sm.figure.compositeMargin"])).toBe("165.00");
    expect(usable()).toBe(true);
  });

  it("clearing the target drops its figures and note, keeps the focus and leaves ✦ usable", async () => {
    await open("?sample=MA-22");
    field("targetProfit").focus();
    type(field("targetProfit"), "");
    expect(figure(zh["sm.figure.targetRevenue"])).toBeUndefined();
    expect(column(zh["sm.figure.targetUnits"])).toBeUndefined();
    expect(shown()).not.toContain("实现目标利润");
    expect(document.activeElement).toBe(field("targetProfit"));
    expect(breakEvenRevenue()).toBe("414,000.00");
    expect(usable()).toBe(true);
  });
});
