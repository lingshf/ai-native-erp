// FAMA-89 (D1337): the managerial statement analysis page's disclosure text (S58 rule 2), the ten
// fields kept for every value (rules 24, 26) and "载入教学样例 MA-41" by keyboard. Split from
// managerial-statement-analysis.test.tsx to keep each file short.
import { managerialStatementAnalysisFields } from "@erp/core/contracts/managerial-statement-analysis";
import { ma41Contrasts, ma41FieldErrors, ma41Inputs, ma41RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { managerialStatementAnalysisEn as en } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import {
  fill,
  input,
  open,
  press,
  sampleButton,
  sampleSubstitution,
  substitution,
  type Text,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".msa-inputs input, .msa-inputs button"),
];
describe("FAMA-89 managerial statement analysis inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-41", [], t as Text);
    const { summary: said, detail } = interpretLabels[language].scopes.managerialStatementAnalysis;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["msa.privacy"]).toBe(language === "zh" ? `${said}。${last}。` : `${said}. ${last}`);
    expect(screen.getByText(t["msa.privacy"])).toBeTruthy();
  });

  it("every value keeps the same ten fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-41");
    const values = [...Object.values(ma41Contrasts), ...ma41FieldErrors, ...ma41RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of managerialStatementAnalysisFields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(11);
    }
  });

  it("Enter on 载入 MA-41 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("currentNetDebt").value).toBe(ma41Inputs.currentNetDebt);
    expect(substitution()).toEqual(sampleSubstitution);
  });
});
