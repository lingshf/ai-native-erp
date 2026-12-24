// FAMA-97 (D1362): the unequal-life projects page's disclosure text (S58 rule 2), the seven
// fields kept for every value (rules 24, 26) and "载入教学样例 MA-45" by keyboard. Split from
// unequal-life-projects.test.tsx to keep each file short. As FAMA-95's
// gradual-supply-inputs.test.tsx.
import { unequalLifeProjectsFields } from "@erp/core/contracts/unequal-life-projects";
import { ma45Contrasts, ma45FieldErrors, ma45Inputs, ma45RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import { unequalLifeProjectsEn as en } from "../src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import {
  fill,
  input,
  open,
  press,
  resultTable,
  sampleButton,
  sampleRows,
  type Text,
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".ulp-inputs input, .ulp-inputs button"),
];
describe("FAMA-97 unequal-life projects inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-45", [], t as Text);
    const { summary: said, detail } = interpretLabels[language].scopes.unequalLifeProjects;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ulp.privacy"]).toBe(language === "zh" ? `${said}。${last}。` : `${said}. ${last}`);
    expect(screen.getByText(t["ulp.privacy"])).toBeTruthy();
  });

  it("every value keeps the same seven fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-45");
    const values = [...Object.values(ma45Contrasts), ...ma45FieldErrors, ...ma45RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of unequalLifeProjectsFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(unequalLifeProjectsFields.length + 1);
    }
  });

  it("Enter on 载入 MA-45 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("discountRate").value).toBe(ma45Inputs.discountRate);
    expect(resultTable()).toEqual(sampleRows);
  });
});
