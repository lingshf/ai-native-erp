// FAMA-93 (D1348): the safety stock page's disclosure text (S58 rule 2), the thirteen fields kept
// for every value (rules 24, 26) and "载入教学样例 MA-43" by keyboard. Split from
// safety-stock.test.tsx to keep each file short. As FAMA-91's
// working-capital-financing-inputs.test.tsx.
import { safetyStockFields } from "@erp/core/contracts/safety-stock";
import { ma43Contrasts, ma43FieldErrors, ma43Inputs, ma43RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import { safetyStockEn as en } from "../src/safety-stock/safety-stock-labels-en.ts";
import {
  fill,
  input,
  lowestTable,
  open,
  press,
  sampleButton,
  sampleLowest,
  type Text,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".ss-inputs input, .ss-inputs button"),
];
describe("FAMA-93 safety stock inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-43", [], t as Text);
    const { summary: said, detail } = interpretLabels[language].scopes.safetyStock;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ss.privacy"]).toBe(language === "zh" ? `${said}。${last}。` : `${said}. ${last}`);
    expect(screen.getByText(t["ss.privacy"])).toBeTruthy();
  });

  it("every value keeps the same thirteen fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-43");
    const values = [...Object.values(ma43Contrasts), ...ma43FieldErrors, ...ma43RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of safetyStockFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(safetyStockFields.length + 1);
    }
  });

  it("Enter on 载入 MA-43 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("probability5").value).toBe(ma43Inputs.probability5);
    expect(lowestTable()).toEqual(sampleLowest);
  });
});
