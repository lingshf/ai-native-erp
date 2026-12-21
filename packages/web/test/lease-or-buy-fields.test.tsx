// FAMA-77 (D1311): the lease-or-buy page's field rules and keyboard — n1–n3 and the other field
// cases marked under their fields with no stale result, L at 20/21 characters, t 25.0 and 025 and
// T 08 read as the sample's (a′), the reason naming the first empty or marked field in Tab order
// (D1280 ②, as FA-36) in Chinese and English, the Tab order, each field's keyboard and
// "载入教学样例 MA-34" by keyboard.
import {
  type LeaseOrBuyField,
  leaseOrBuyFieldRange,
  leaseOrBuyFields,
  leaseOrBuyFieldWhole,
} from "@erp/core/contracts/lease-or-buy";
import { ma34FieldErrors, ma34Inputs, ma34RuleBreaks, withMa34 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { leaseOrBuyEn as en } from "../src/lease-or-buy/lease-or-buy-labels-en.ts";
import { leaseOrBuyZh as zh } from "../src/lease-or-buy/lease-or-buy-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  blockedNote,
  expectNoResult,
  explain,
  figures,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  press,
  sampleButton,
  sampleFigures,
  tab,
  type,
} from "./lease-or-buy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = leaseOrBuyFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".lb-inputs input, .lb-inputs button"),
];

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [LeaseOrBuyField, string];
  if (code === "invalid")
    return zh[leaseOrBuyFieldWhole(field) ? "lb.issue.invalidWhole" : "lb.issue.invalid"];
  const [min, max] = leaseOrBuyFieldRange(field);
  return zh["lb.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "P empty",
  "rp empty",
  "P 0",
  "T 0",
  "n 51",
  "L 10000000",
  "rd 100.01",
  "n1 (T 8.0)",
  "n2 (t 100)",
  "n3 (rd 8%)",
  "R −0",
  "t 25.001",
  "L 21 characters",
  "x′ (n 9, L empty)",
];

/** The keyboard each field takes: the two lives a numeric keypad, the rest decimal. */
const inputModes: [LeaseOrBuyField, string][] = [
  ["purchaseCost", "decimal"],
  ["taxLife", "numeric"],
  ["leaseTerm", "numeric"],
  ["annualRent", "decimal"],
  ["residualProceeds", "decimal"],
  ["taxRate", "decimal"],
  ["borrowingRate", "decimal"],
  ["residualRate", "decimal"],
];

describe("FAMA-77 lease-or-buy field rules", () => {
  it("names every field case", () => {
    expect(caseNames).toHaveLength(ma34FieldErrors.length);
  });

  it.each(ma34FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [LeaseOrBuyField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      expect(document.querySelectorAll(".lb-rules li")).toHaveLength(0);
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as LeaseOrBuyField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("L of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa34({ annualRent: "230000.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(figures()).toEqual(sampleFigures);
    fill(withMa34({ annualRent: `  ${"230000.00".padStart(20, "0")}  ` }));
    expect(figures()).toEqual(sampleFigures);
    fill(withMa34({ annualRent: "230000.00".padStart(21, "0") }));
    expect(issueOf("annualRent")).toBe(zh["lb.issue.invalid"]);
    expectNoResult(fixReason("annualRent"));
  });

  it.each([
    ["t 25.0", { taxRate: "25.0" }],
    ["t 025", { taxRate: "025" }],
    ["T 08", { taxLife: "08" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa34(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(figures()).toEqual(sampleFigures);
  });

  it("T 8.0 asks for a whole number", async () => {
    await open();
    fill(withMa34({ taxLife: "8.0" }));
    expect(issueOf("taxLife")).toBe("请输入整数，最多 20 个字符。");
  });
});

describe("FAMA-77 lease-or-buy field reasons", () => {
  it("an empty page asks for every input, names 设备购置成本 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("purchaseCost"));
    expect(explain().title).toBe("还缺“设备购置成本”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma34Inputs[name]);
    }
    expect(figures()).toEqual(sampleFigures);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["lb.privacy"]);
  });

  it("names the first marked field despite an empty field before it", async () => {
    await open();
    fill(withMa34({ purchaseCost: "", borrowingRate: "8%" }));
    expectNoResult(fixReason("borrowingRate"));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["lb.purchaseCost"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa34({ borrowingRate: "8%" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["lb.borrowingRate"]}\u201D first.`);
  });
});

describe("FAMA-77 lease-or-buy keyboard", () => {
  it("every value keeps the same eight fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-34");
    for (const { inputs } of [...ma34FieldErrors, ...ma34RuleBreaks]) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(9);
    }
  });

  it("Tab goes P, T, n, L, R, t, rd, rp, then 载入 MA-34, then ✦", async () => {
    await open();
    input("purchaseCost").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(inputModes)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 MA-34 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("residualRate").value).toBe(ma34Inputs.residualRate);
    expect(figures()).toEqual(sampleFigures);
  });
});
