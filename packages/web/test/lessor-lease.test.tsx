// FAMA-75 (D1309): the lessor-lease page — FA-38's deep link with the classification, investment
// and schedule tables, what the page discloses, the fixed notes, the Tab order and input modes,
// "载入教学样例 FA-38" by keyboard, the label column and the schedule at 390 px, theme-only
// colours, the shared calculator helpers, the English page and its keys, and w1 within 50 ms. The
// field rules are in -fields, the claims and the whole-set rule in -claims, the ✦ state table in
// -state and the async events in -races and -loading.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  calculateLessorLease,
  type LessorLeaseField,
  lessorLeaseFields,
} from "@erp/core/contracts/lessor-lease";
import { fa38Contrasts, fa38FieldErrors, fa38Inputs, fa38RuleBreaks } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { lessorLeaseEn as en } from "../src/lessor-lease/lessor-lease-labels-en.ts";
import { lessorLeaseZh as zh } from "../src/lessor-lease/lessor-lease-labels.ts";
import {
  classification,
  explain,
  fill,
  input,
  investment,
  open,
  press,
  sampleButton,
  sampleClassification,
  sampleInvestment,
  sampleSchedule,
  sampleTotal,
  schedule,
  scheduleTotal,
  type Text,
  tab,
} from "./lessor-lease-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = lessorLeaseFields;

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".ll-inputs input, .ll-inputs button"),
];
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageDir = "../src/lessor-lease";
const pageCss = () => source(`${pageDir}/lessor-lease.css`).replace(/\/\*[\s\S]*?\*\//gu, "");

/** The keyboard each field takes: periods numeric, the rest decimal (FA-14's rule). */
const inputModes: [LessorLeaseField, string][] = [
  ["rent", "decimal"],
  ["periods", "numeric"],
  ["ratePercent", "decimal"],
  ["unguaranteedResidual", "decimal"],
  ["usefulLife", "numeric"],
];

describe("FAMA-75 lessor-lease page", () => {
  it("opens FA-38 from ?sample=FA-38: the three tables, then drops the sample from the address", async () => {
    await open("?sample=FA-38");
    for (const name of fields) expect(input(name).value).toBe(fa38Inputs[name]);
    expect(classification()).toEqual(sampleClassification);
    expect(investment()).toEqual(sampleInvestment);
    expect(schedule()).toEqual(sampleSchedule);
    expect(scheduleTotal()).toEqual(sampleTotal);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/lessor-lease"));
  });

  it("groups P, n, r under the lease terms and U, L under the leased asset", async () => {
    await open();
    const groups = [...document.querySelectorAll(".ll-group")].map((group) => [
      group.querySelector("legend")?.textContent,
      [...group.querySelectorAll("input")].map((field) => field.id),
    ]);
    expect(groups).toEqual([
      [zh["ll.group.terms"], ["ll-rent", "ll-periods", "ll-ratePercent"]],
      [zh["ll.group.asset"], ["ll-unguaranteedResidual", "ll-usefulLife"]],
    ]);
  });

  it("w1's schedule has 60 rows whose finance income adds up to the unearned finance income", async () => {
    await open();
    fill(fa38Contrasts.w1.inputs);
    expect(schedule()).toHaveLength(60);
    expect(investment()[2]).toEqual([zh["ll.row.unearnedFinanceIncome"], "188,604,132.66"]);
    expect(scheduleTotal()).toEqual([
      zh["ll.total"],
      "",
      "188,604,132.66",
      "59,999,999,999.40",
      "",
    ]);
    expect(schedule().at(-1)?.[4]).toBe("999,999,999.99");
  });

  it("says four notes before the inputs and the lessee pointer last, after the claims", async () => {
    await open("?sample=FA-38");
    const notes = [...document.querySelectorAll(".ll-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([
      zh["ll.assume.scope"],
      zh["ll.assume.values"],
      zh["ll.assume.tests"],
      zh["ll.assume.measure"],
    ]);
    const result = [...(document.querySelector(".ll-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["ll.lessee"]);
    expect(last?.textContent).toContain("租赁负债（承租人）");
    expect(last?.textContent).toContain("/lease-liability");
    const sentences = result.filter((element) => element.classList.contains("ll-claim"));
    expect(sentences).toHaveLength(3);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it("computes w1, 60 periods at every limit, within 50 ms", () => {
    calculateLessorLease(fa38Contrasts.w1.inputs);
    const started = performance.now();
    const result = calculateLessorLease(fa38Contrasts.w1.inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "calculated" && result.schedule).toHaveLength(60);
  });
});

describe("FAMA-75 lessor-lease inputs and keyboard", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-38", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.lessorLease;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ll.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ll.privacy"])).toBeTruthy();
  });

  it("every value keeps the same five fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-38");
    const values = [
      fa38Contrasts.operating,
      fa38Contrasts.w1,
      fa38Contrasts.w3,
      ...fa38FieldErrors,
      ...fa38RuleBreaks,
    ];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(6);
    }
  });

  it("Tab goes P, n, r, U, L, then 载入 FA-38, then ✦", async () => {
    await open();
    input("rent").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(inputModes)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("Enter on 载入 FA-38 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("usefulLife").value).toBe(fa38Inputs.usefulLife);
    expect(classification()).toEqual(sampleClassification);
  });
});

describe("FAMA-75 lessor-lease layout, sources and English", () => {
  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words, keeps amounts on one line and holds the period column", () => {
    const css = source(`${pageDir}/lessor-lease.css`);
    expect(css).toMatch(/\.ll-schedule-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.ll-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
    );
    expect(css).toMatch(
      /@media \(max-width: 599px\) \{\s*\.ll-schedule-table tr > :first-child \{\s*position: sticky;\s*left: 0;/u,
    );
    expect(css).toMatch(/\.ll-schedule > \.ll-schedule-table \{\s*min-inline-size: 32rem;\s*\}/u);
  });

  it("colours only with the theme's variables (可读性 3)", () => {
    const css = pageCss();
    const tokens = source("../src/theme/tokens.css");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/iu);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/iu);
    const colours = [...css.matchAll(/(?:^|[;{\s])(?:color|background)\s*:([^;]+);/gu)];
    expect(colours.length).toBeGreaterThan(0);
    for (const [, value] of colours) expect(value).toMatch(/^\s*var\(--color-[a-z-]+\)\s*$/u);
    for (const [, variable] of css.matchAll(/var\((--[a-z0-9-]+)\)/gu))
      expect(tokens, variable).toContain(`${variable}:`);
  });

  it("takes the reason and the deep link only from the shared calculator page (代码可读性)", () => {
    const files = readdirSync(resolve(import.meta.dirname, pageDir));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = source(`${pageDir}/${file}`);
      expect(text, file).not.toContain("useSearchParams");
      expect(text, file).not.toMatch(/function firstFieldReason/u);
      expect(text, file).not.toContain("lessorLeaseClaims(");
    }
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-38", [], en);
    expect(screen.getByRole("heading", { name: en["ll.results"], level: 3 })).toBeTruthy();
    expect(classification(en)).toEqual([
      [en["ll.row.receiptsPresentValue"], "421,236.38"],
      [en["ll.row.fairValue"], "436,181.54"],
      [en["ll.row.term"], "Met"],
      [en["ll.row.presentValue"], "Met"],
      [en["ll.row.classification"], "Finance lease"],
    ]);
    expect(schedule(en)).toEqual(sampleSchedule);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the lessor lease");
    expect(sampleButton(en).textContent).toBe("Load teaching sample FA-38");
    expect(screen.getByText(en["ll.privacy"])).toBeTruthy();
  });

  it("names the same ll.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("ll."))).toBe(true);
  });
});
