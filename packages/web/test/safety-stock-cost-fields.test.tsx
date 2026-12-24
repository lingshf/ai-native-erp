// FAMA-93 (D1348): the safety stock page's orders and costs fields — n1, n2, n5, n7 and n10
// marked under their fields with no result, n1's cleared orders naming 年订货次数, the bounds
// stated from the core's range, the 21-character N and a trimmed 20-character one, N 12.00 and
// 012 read as the sample's (a′), the Tab order through all thirteen fields, the decimal keyboard,
// the reason naming the first empty or marked field in Tab order (D1280 ②, as FA-36) and the same
// ss.* keys in both languages. The distribution's fields are in -level-fields. As FAMA-91's
// working-capital-financing-fields.test.tsx.
import { safetyStockCostFields, safetyStockFields } from "@erp/core/contracts/safety-stock";
import { ma43FieldErrors, ma43Inputs, withMa43 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import { safetyStockEn as en } from "../src/safety-stock/safety-stock-labels-en.ts";
import { expectFieldErrors, fieldErrorCases, fieldErrorNames } from "./safety-stock-field-cases.ts";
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
  missingReason,
  open,
  optionsTable,
  sampleButton,
  sampleLowest,
  sampleOptions,
  type Text,
  tab,
  type,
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
const padded = (width: number) => ma43Inputs.ordersPerYear.padStart(width, "0");

describe("FAMA-93 safety stock orders and costs field rules", () => {
  it("names every field-error case, split between the two groups", () => {
    expect(fieldErrorNames).toBe(ma43FieldErrors.length);
    const split = fieldErrorCases("costs").length + fieldErrorCases("levels").length;
    expect(split).toBe(ma43FieldErrors.length);
  });

  it.each(fieldErrorCases("costs"))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await expectFieldErrors(errors);
    },
  );

  it("n1: cleared orders name 年订货次数 in ✦'s title and the page's note", async () => {
    await open();
    fill(withMa43({ ordersPerYear: "" }));
    expect(issueOf("ordersPerYear")).toBeUndefined();
    expect(explain().title).toBe("还缺“年订货次数”，填完全部输入即显示结果。");
    expect(blockedNote()).toBe(explain().title);
  });

  it("n7 and n10 state the core's bounds, digits grouped", async () => {
    await open();
    fill(withMa43({ ordersPerYear: "0" }));
    expect(issueOf("ordersPerYear")).toBe("须在 0.01 到 9,999.99 之间。");
    fill(withMa43({ stockoutCostPerUnit: "1000000" }));
    expect(issueOf("stockoutCostPerUnit")).toBe("须在 0.00 到 999,999.99 之间。");
  });

  it("N of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa43({ ordersPerYear: padded(20) }));
    expectSample();
    fill(withMa43({ ordersPerYear: `  ${padded(20)}  ` }));
    expectSample();
    fill(withMa43({ ordersPerYear: padded(21) }));
    expect(issueOf("ordersPerYear")).toBe(zh["ss.issue.invalid"]);
    expectNoResult(fixReason("ordersPerYear"));
  });

  it.each([
    ["N 12.00", { ordersPerYear: "12.00" }],
    ["N 012", { ordersPerYear: "012" }],
    ["Kc 3.0", { carryingCostPerUnit: "3.0" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa43(change));
    expectSample();
  });

  it.each([
    ["Ku -4", "stockoutCostPerUnit", "-4"],
    ["Kc 3.001", "carryingCostPerUnit", "3.001"],
    ["N 1,2", "ordersPerYear", "1,2"],
  ] as const)("%s is invalid (a′)", async (_case, name, value) => {
    await open();
    fill(withMa43({ [name]: value }));
    expect(issueOf(name)).toBe(zh["ss.issue.invalid"]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-93 safety stock Tab order, keyboards and keys", () => {
  it("Tab goes N, Ku, Kc, each demand and its probability, then 载入 MA-43, then ✦", async () => {
    await open();
    input("ordersPerYear").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < safetyStockFields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...safetyStockFields.map(input), sampleButton(), explain()]);
    expect(safetyStockFields).toEqual([
      "ordersPerYear",
      "stockoutCostPerUnit",
      "carryingCostPerUnit",
      "demand1",
      "probability1",
      "demand2",
      "probability2",
      "demand3",
      "probability3",
      "demand4",
      "probability4",
      "demand5",
      "probability5",
    ]);
  });

  it.each(safetyStockCostFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("names the same ss.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("ss."))).toBe(true);
  });
});

describe("FAMA-93 safety stock field reasons", () => {
  it("an empty page asks for every input, names 年订货次数 and shows no result", async () => {
    await open();
    for (const name of safetyStockFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("ordersPerYear"));
    expect(explain().title).toBe("还缺“年订货次数”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of safetyStockFields) {
      expectNoResult(missingReason(name));
      type(input(name), ma43Inputs[name]);
    }
    expect(optionsTable()).toEqual(sampleOptions);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ss.privacy"]);
  });

  it.each([
    ["an empty field before it", { ordersPerYear: "", probability5: "5.001" }, "probability5"],
    [
      "a later marked field",
      { ordersPerYear: "", carryingCostPerUnit: "-1", demand2: "1e3" },
      "carryingCostPerUnit",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa43(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["ss.ordersPerYear"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa43({ carryingCostPerUnit: "1.234" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["ss.carryingCostPerUnit"]}\u201D first.`);
  });
});
