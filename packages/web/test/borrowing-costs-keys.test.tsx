// FAMA-50 (D1149, S60 rules 24, 26): the four state-changing row operations, each done by the
// keyboard (Enter on the focused button), asserting the buttons' state, where the focus lands and
// what ✦ says.
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { borrowingCostsZh as zh } from "../src/borrowing-costs/borrowing-costs-labels.ts";
import {
  addButton,
  explain,
  field,
  figure,
  open,
  press,
  type RowList,
  removeButton,
  rowCount,
  totalCapitalised,
} from "./borrowing-costs-support.tsx";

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
const addRow = (list: RowList) => enter(addButton(list));
const removeRow = (list: RowList, n: number) => enter(removeButton(list, n));
const values = (list: RowList, name: string) =>
  [...Array(rowCount(list)).keys()].map((index) => field(`${list}.${index}.${name}`).value);

function expectUsable() {
  expect(explain().getAttribute("aria-disabled")).toBeNull();
}
function expectIncomplete() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["bc.incomplete"]);
}

describe("FAMA-50 row operations by keyboard", () => {
  it("1: Add expenditure to five rows focuses each new month, then disables; ✦ waits", async () => {
    await open("?sample=FA-25");
    for (const rows of [4, 5]) {
      addRow("expenditures");
      expect(rowCount("expenditures")).toBe(rows);
      expect(document.activeElement).toBe(field(`expenditures.${rows - 1}.month`));
    }
    expect(addButton("expenditures").disabled).toBe(true);
    expect(removeButton("expenditures", 5).disabled).toBe(false);
    expect(totalCapitalised()).toBeUndefined();
    expectIncomplete();
  });

  it("2: Remove expenditure focuses the row before (the next for row 1); the last stays", async () => {
    await open("?sample=FA-25");
    removeRow("expenditures", 3);
    expect(document.activeElement).toBe(field("expenditures.1.month"));
    expect(values("expenditures", "month")).toEqual(["1", "4"]);
    removeRow("expenditures", 1);
    expect(document.activeElement).toBe(field("expenditures.0.month"));
    expect(values("expenditures", "month")).toEqual(["4"]);
    expect(removeButton("expenditures", 1).disabled).toBe(true);
    expect(addButton("expenditures").disabled).toBe(false);
    expect(totalCapitalised()).toBeDefined();
    expectUsable();
  });

  it("3: Add general borrowing to three rows focuses the new principal, then disables", async () => {
    await open("?sample=FA-25");
    addRow("general");
    expect(rowCount("general")).toBe(3);
    expect(document.activeElement).toBe(field("general.2.principal"));
    expect(addButton("general").disabled).toBe(true);
    expect(removeButton("general", 3).disabled).toBe(false);
    expectIncomplete();
  });

  it("4: Remove general borrowing down to none focuses Add; the general result is n/a", async () => {
    await open("?sample=FA-25");
    removeRow("general", 2);
    expect(document.activeElement).toBe(field("general.0.principal"));
    expect(values("general", "principal")).toEqual(["3000000.00"]);
    removeRow("general", 1);
    expect(rowCount("general")).toBe(0);
    expect(document.activeElement).toBe(addButton("general"));
    expect(addButton("general").disabled).toBe(false);
    expect(figure(zh["bc.figure.generalCapitalised"])).toBe(zh["bc.notApplicable"]);
    expect(figure(zh["bc.figure.rate"])).toBe(zh["bc.notApplicable"]);
    expect(totalCapitalised()).toBe("76,250.00");
    expectUsable();
  });
});
