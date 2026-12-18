// FAMA-71 (D1285): the bond-valuation page — MA-30's deep link with the valuation table, what the
// page discloses, the field rules (n1–n3, 20/21 characters, whole years) with no stale result, the
// reason naming the first field (D1280 ②, as FA-36), the Tab order and input modes, "载入教学样例
// MA-30" by keyboard, the label column at 390 px, theme-only colours, the English page and its
// keys. The claims are in -claims, the ✦ state table in -state and the async events in -races and
// -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type BondValuationField,
  bondValuationFieldRange,
  bondValuationFields,
} from "@erp/core/contracts/bond-valuation";
import { ma30Contrasts, ma30FieldErrors, ma30Inputs, withMa30 } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { bondValuationEn as en } from "../src/bond-valuation/bond-valuation-labels-en.ts";
import { bondValuationZh as zh } from "../src/bond-valuation/bond-valuation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  blockedNote,
  claims,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  press,
  rowsOf,
  sampleAmounts,
  sampleButton,
  type Text,
  tab,
  type,
  valuation,
} from "./bond-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = bondValuationFields;

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
function expectNoResult(reason: string) {
  expect(valuation()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [BondValuationField, string];
  if (code === "invalid") return zh[field === "years" ? "bv.issue.years" : "bv.issue.invalid"];
  const [min, max] = bondValuationFieldRange(field);
  return zh["bv.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const sampleValuation = rowsOf(zh, sampleAmounts);
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".bv-inputs input, .bv-inputs button"),
];
const emphasised = () =>
  [...document.querySelectorAll(".bv-table td.bv-emphasis")].map((cell) => cell.textContent);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageCss = () =>
  source("../src/bond-valuation/bond-valuation.css").replace(/\/\*[\s\S]*?\*\//gu, "");

describe("FAMA-71 bond-valuation page", () => {
  it("opens MA-30 from ?sample=MA-30: the six rows, then drops the sample from the address", async () => {
    await open("?sample=MA-30");
    for (const name of fields) expect(input(name).value).toBe(ma30Inputs[name]);
    expect(valuation()).toEqual(sampleValuation);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/bond-valuation"));
  });

  it("groups M, c, r, n and P under the bond's terms and market", async () => {
    await open();
    const groups = [...document.querySelectorAll(".bv-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([[zh["bv.group.terms"], fields.map((field) => `bv-${field}`)]]);
  });

  it("notes the sign in the table head and emphasises only a negative D, with its minus sign", async () => {
    await open("?sample=MA-30");
    const note = document.querySelector(".bv-table thead .bv-sign-note");
    expect(note?.textContent).toBe(zh["bv.signNote"]);
    expect(emphasised()).toEqual([]);
    fill(ma30Contrasts.abovePar.inputs);
    expect(emphasised()).toEqual(["−275.82"]);
    fill(ma30Contrasts.w2.inputs);
    expect(emphasised()).toEqual(["−999,999,999.99"]);
  });

  it("says three notes before the inputs and the exact-discounting note last, after the claims", async () => {
    await open("?sample=MA-30");
    const notes = [...document.querySelectorAll(".bv-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["bv.assume.scope"], zh["bv.assume.value"], zh["bv.assume.excluded"]]);
    const result = [...(document.querySelector(".bv-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["bv.exact"]);
    const sentences = result.filter((element) => element.classList.contains("bv-claim"));
    expect(sentences).toHaveLength(2);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-30", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.bondValuation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["bv.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["bv.privacy"])).toBeTruthy();
  });

  const caseNames = [
    "n1 (M empty)",
    "n2 (M 0)",
    "n2 (M 1000000000)",
    "n2 (c 100.01)",
    "n2 (r −0.01)",
    "n2 (n 0)",
    "n2 (n 31)",
    "n2 (P 0)",
    "n3 (n 5.5)",
    "n3 (n 5.0)",
    "n3 (P 920.001)",
    "n3 (P 21 characters)",
  ];
  it.each(ma30FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [BondValuationField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      const first = errors.issues[0]?.split(" ")[0] as BondValuationField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("face value of exactly 20 characters is valid; 21 are invalid", async () => {
    await open();
    fill(withMa30({ faceValue: `${"0".repeat(13)}1000.00` }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa30({ faceValue: `${"0".repeat(14)}1000.00` }));
    expect(issueOf("faceValue")).toBe(zh["bv.issue.invalid"]);
    expectNoResult(fixReason("faceValue"));
  });

  it("n 05 is the sample's 5 years; r −0 reads as 0 (n2′)", async () => {
    await open();
    fill(withMa30({ years: "05" }));
    expect(valuation()).toEqual(sampleValuation);
    fill({ ...ma30Contrasts.noDiscount.inputs, discountRate: "-0" });
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()[3]?.[1]).toBe("1,400.00");
  });

  it("every value keeps the same five fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=MA-30");
    const values = [ma30Contrasts.abovePar, ma30Contrasts.w1, ma30Contrasts.w2, ...ma30FieldErrors];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(6);
    }
  });

  it("Tab goes M, c, r, n, P, then 载入 MA-30, then ✦", async () => {
    await open();
    input("faceValue").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it("the term takes the numeric keyboard; amounts and rates the decimal one", async () => {
    await open();
    for (const name of fields)
      expect(input(name).getAttribute("inputmode"), name).toBe(
        name === "years" ? "numeric" : "decimal",
      );
  });

  it("an empty page asks for every input, names 面值 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(missingReason("faceValue"));
    expect(explain().title).toBe("还缺“面值”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma30Inputs[name]);
    }
    expect(valuation()).toEqual(sampleValuation);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["bv.privacy"]);
  });

  it.each([
    ["an empty field before it", { faceValue: "", years: "5.5" }, "years"],
    ["a later marked field", { faceValue: "", couponRate: "100.01", years: "5.5" }, "couponRate"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa30(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CFace value\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa30({ years: "5.5" }));
    expect(explain(en).title).toBe("Fix \u201CTerm (years)\u201D first.");
  });

  it("Enter on 载入 MA-30 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("faceValue").value).toBe(ma30Inputs.faceValue);
    expect(valuation()).toEqual(sampleValuation);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the MA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = source("../src/bond-valuation/bond-valuation.css");
    expect(css).toMatch(/\.bv-table th,\s*\.bv-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.bv-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])color\s*:([^;]+);/gu)];
    expect(colours.length).toBeGreaterThan(0);
    for (const [, value] of colours) expect(value).toMatch(/^\s*var\(--color-[a-z-]+\)\s*$/u);
    for (const [, variable] of css.matchAll(/var\((--[a-z0-9-]+)\)/gu))
      expect(tokens, variable).toContain(`${variable}:`);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-30", [], en);
    expect(screen.getByRole("heading", { name: en["bv.title"], level: 3 })).toBeTruthy();
    expect(valuation(en)[0]).toEqual(rowsOf(en, ["80.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["bv.privacy"])).toBeTruthy();
  });

  it("names the same bv.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("bv."))).toBe(true);
  });
});
