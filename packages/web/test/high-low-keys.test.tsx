// FAMA-51 (D1166, S60 rules 24, 26): the three state-changing operations, each done by the
// keyboard, asserting the buttons' state, where the focus lands and what ✦ says: adding periods
// up to 12, removing them down to 2, and clearing x0.
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { highLowZh as zh } from "../src/high-low/high-low-labels.ts";
import {
  addButton,
  explain,
  field,
  figure,
  fixedCost,
  open,
  press,
  removeButton,
  rowCount,
  type,
} from "./high-low-support.tsx";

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
const activities = () =>
  [...Array(rowCount()).keys()].map((index) => field(`rows.${index}.activity`).value);
const usable = () => explain().getAttribute("aria-disabled") === null;

describe("FAMA-51 period and forecast operations by keyboard", () => {
  it("adding periods up to 12 focuses each new activity, then disables; ✦ waits", async () => {
    await open("?sample=MA-21");
    for (let rows = 7; rows <= 12; rows++) {
      enter(addButton());
      expect(rowCount()).toBe(rows);
      expect(document.activeElement).toBe(field(`rows.${rows - 1}.activity`));
    }
    expect(addButton().disabled).toBe(true);
    expect(removeButton(12).disabled).toBe(false);
    expect(fixedCost()).toBeUndefined();
    expect(explain().title).toBe(zh["hl.incomplete"]);
  });

  it("removing focuses the period before (the next for period 1); two periods stay", async () => {
    await open("?sample=MA-21");
    enter(removeButton(6));
    expect(document.activeElement).toBe(field("rows.4.activity"));
    enter(removeButton(1));
    expect(document.activeElement).toBe(field("rows.0.activity"));
    expect(activities()).toEqual(["5500", "3000", "7000", "6000"]);
    enter(removeButton(4));
    enter(removeButton(2));
    expect(activities()).toEqual(["5500", "7000"]);
    expect(removeButton(1).disabled).toBe(true);
    expect(removeButton(2).disabled).toBe(true);
    expect(addButton().disabled).toBe(false);
    expect(fixedCost()).toBeDefined();
    expect(usable()).toBe(true);
  });

  it("clearing x0 drops the forecast row, keeps the focus and leaves ✦ usable", async () => {
    await open("?sample=MA-21");
    field("forecast").focus();
    type(field("forecast"), "");
    expect(figure(zh["hl.figure.forecastCost"])).toBeUndefined();
    expect(document.activeElement).toBe(field("forecast"));
    expect(fixedCost()).toBe("6,300.00");
    expect(usable()).toBe(true);
  });
});
