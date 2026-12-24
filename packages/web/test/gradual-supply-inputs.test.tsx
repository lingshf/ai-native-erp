// FAMA-95 (D1353): the gradual supply page's disclosure text (S58 rule 2), the eight fields kept
// for every value (rules 24, 26) and "载入教学样例 MA-44" by keyboard. Split from
// gradual-supply.test.tsx to keep each file short. As FAMA-93's safety-stock-inputs.test.tsx.
import { gradualSupplyFields } from "@erp/core/contracts/gradual-supply";
import { ma44Contrasts, ma44FieldErrors, ma44Inputs, ma44RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import { gradualSupplyEn as en } from "../src/gradual-supply/gradual-supply-labels-en.ts";
import {
  fill,
  input,
  open,
  press,
  resultTable,
  sampleButton,
  sampleRows,
  type Text,
} from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".gs-inputs input, .gs-inputs button"),
];
describe("FAMA-95 gradual supply inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-44", [], t as Text);
    const { summary: said, detail } = interpretLabels[language].scopes.gradualSupply;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["gs.privacy"]).toBe(language === "zh" ? `${said}。${last}。` : `${said}. ${last}`);
    expect(screen.getByText(t["gs.privacy"])).toBeTruthy();
  });

  it("every value keeps the same eight fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-44");
    const values = [...Object.values(ma44Contrasts), ...ma44FieldErrors, ...ma44RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of gradualSupplyFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(gradualSupplyFields.length + 1);
    }
  });

  it("Enter on 载入 MA-44 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("buyUnitPrice").value).toBe(ma44Inputs.buyUnitPrice);
    expect(resultTable()).toEqual(sampleRows);
  });
});
