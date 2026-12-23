// FAMA-91 (D1341): the working capital financing page's disclosure text (S58 rule 2), the six
// fields kept for every value (rules 24, 26) and "载入教学样例 MA-42" by keyboard. Split from
// working-capital-financing.test.tsx to keep each file short. As FAMA-89's
// managerial-statement-analysis-inputs.test.tsx.
import { workingCapitalFinancingFields } from "@erp/core/contracts/working-capital-financing";
import { ma42Contrasts, ma42FieldErrors, ma42Inputs, ma42RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import { workingCapitalFinancingEn as en } from "../src/working-capital-financing/working-capital-financing-labels-en.ts";
import {
  fill,
  input,
  open,
  press,
  pointsTable,
  sampleButton,
  samplePoints,
  type Text,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".wcf-inputs input, .wcf-inputs button"),
];
describe("FAMA-91 working capital financing inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-42", [], t as Text);
    const { summary: said, detail } = interpretLabels[language].scopes.workingCapitalFinancing;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["wcf.privacy"]).toBe(language === "zh" ? `${said}。${last}。` : `${said}. ${last}`);
    expect(screen.getByText(t["wcf.privacy"])).toBeTruthy();
  });

  it("every value keeps the same six fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-42");
    const values = [...Object.values(ma42Contrasts), ...ma42FieldErrors, ...ma42RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of workingCapitalFinancingFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(7);
    }
  });

  it("Enter on 载入 MA-42 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("operatingCurrentLiabilities").value).toBe(ma42Inputs.operatingCurrentLiabilities);
    expect(pointsTable()).toEqual(samplePoints);
  });
});
