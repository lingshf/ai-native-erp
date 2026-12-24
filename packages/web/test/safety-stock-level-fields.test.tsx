// FAMA-93 (D1348): the safety stock page's demand distribution fields — n3, n4, n6, n8 and n9
// marked under their fields with no result, n3's demand 1 80.5 naming 需求量 1, the whole-number
// message for a demand level, the bounds stated from the core's range, the 21-character demand
// and a 20-character one, demand 080 and probability 5.00 read as the sample's (a′), each demand
// level beside its probability, and the numeric keyboard for the five demands but the decimal
// one for the five probabilities. The orders and costs, the Tab order and the keys are in
// -cost-fields. As FAMA-91's working-capital-financing-fields.test.tsx.
import { safetyStockLevels } from "@erp/core/contracts/safety-stock";
import { ma43Inputs, withMa43 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import { expectFieldErrors, fieldErrorCases } from "./safety-stock-field-cases.ts";
import {
  blockedNote,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  invalidMarks,
  issueOf,
  lowestTable,
  open,
  optionsTable,
  sampleLowest,
  sampleOptions,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The sample's two tables, as a value that reads as MA-43 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(optionsTable()).toEqual(sampleOptions);
  expect(lowestTable()).toEqual(sampleLowest);
};
const padded = (width: number) => ma43Inputs.demand1.padStart(width, "0");
const demands = safetyStockLevels.map(({ demand }) => demand);
const probabilities = safetyStockLevels.map(({ probability }) => probability);

describe("FAMA-93 safety stock demand distribution field rules", () => {
  it.each(fieldErrorCases("levels"))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await expectFieldErrors(errors);
    },
  );

  it("n3: demand 1 80.5 asks for a whole number and names 需求量 1", async () => {
    await open();
    fill(withMa43({ demand1: "80.5" }));
    expect(issueOf("demand1")).toBe("请输入整数，最多 20 个字符。");
    expect(explain().title).toBe("先修正“需求量 1”。");
    expect(blockedNote()).toBe(explain().title);
  });

  it("n8 and n9 state the core's bounds: a percentage to 100.00, a whole demand level", async () => {
    await open();
    fill(withMa43({ probability3: "100.01" }));
    expect(issueOf("probability3")).toBe("须在 0.00 到 100.00 之间。");
    fill(withMa43({ demand5: "10000000" }));
    expect(issueOf("demand5")).toBe("须在 0 到 9,999,999 之间。");
  });

  it("demand 1 of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa43({ demand1: padded(20) }));
    expectSample();
    fill(withMa43({ demand1: `  ${padded(20)}  ` }));
    expectSample();
    fill(withMa43({ demand1: padded(21) }));
    expect(issueOf("demand1")).toBe(zh["ss.issue.whole"]);
    expectNoResult(fixReason("demand1"));
  });

  it.each([
    ["demand 1 080", { demand1: "080" }],
    ["probability 1 5.00", { probability1: "5.00" }],
    ["probability 3 050", { probability3: "050" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa43(change));
    expectSample();
  });

  it.each([
    ["demand 1 80.0", "demand1", "80.0", "ss.issue.whole"],
    ["demand 2 -90", "demand2", "-90", "ss.issue.whole"],
    ["probability 1 5%", "probability1", "5%", "ss.issue.invalid"],
    ["probability 4 20.001", "probability4", "20.001", "ss.issue.invalid"],
  ] as const)("%s is invalid (a′)", async (_case, name, value, words) => {
    await open();
    fill(withMa43({ [name]: value }));
    expect(issueOf(name)).toBe(zh[words]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-93 safety stock distribution layout and keyboards", () => {
  it("lists each demand level beside its probability, row by row, under its heading", async () => {
    await open();
    const group = document.querySelectorAll(".ss-group")[1];
    expect(group?.querySelector("legend")?.textContent).toBe(zh["ss.levels"]);
    const ids = [...(group?.querySelectorAll(".ss-levels input") ?? [])].map((field) => field.id);
    const rows = safetyStockLevels.flatMap(({ demand, probability }) => [demand, probability]);
    expect(ids).toEqual(rows.map((field) => input(field).id));
  });

  it.each(demands)("%s takes the numeric keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("numeric");
  });

  it.each(probabilities)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });
});
