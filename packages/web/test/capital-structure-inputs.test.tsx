// FAMA-99 (D1365): the capital structure page's disclosure text (S58 rule 2), the thirteen fields
// in four groups kept for every value (rules 24, 26) and "载入教学样例 MA-46" by keyboard. Split
// from capital-structure.test.tsx to keep each file short. As FAMA-97's
// unequal-life-projects-inputs.test.tsx.
import { capitalStructureFields } from "@erp/core/contracts/capital-structure";
import { ma46Contrasts, ma46FieldErrors, ma46Inputs, ma46RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { capitalStructureEn as en } from "../src/capital-structure/capital-structure-labels-en.ts";
import {
  fill,
  input,
  open,
  planTables,
  press,
  sampleButton,
  sampleRows,
  type Text,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".csd-inputs input, .csd-inputs button"),
];
describe("FAMA-99 capital structure inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-46", [], t as Text);
    const { summary: said, detail } = interpretLabels[language].scopes.capitalStructure;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["csd.privacy"]).toBe(language === "zh" ? `${said}。${last}。` : `${said}. ${last}`);
    expect(screen.getByText(t["csd.privacy"])).toBeTruthy();
  });

  it("every value keeps the same thirteen fields in four groups (rules 24, 26)", async () => {
    await open("?sample=MA-46");
    const values = [...Object.values(ma46Contrasts), ...ma46FieldErrors, ...ma46RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of capitalStructureFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(capitalStructureFields.length + 1);
      expect(document.querySelectorAll(".csd-group")).toHaveLength(4);
    }
  });

  it("Enter on 载入 MA-46 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    for (const name of capitalStructureFields) expect(input(name).value).toBe(ma46Inputs[name]);
    expect(planTables()).toEqual(sampleRows);
  });
});
