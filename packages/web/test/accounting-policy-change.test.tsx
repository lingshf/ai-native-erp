// FAMA-69 (D1271): the accounting-policy-change page — FA-36's deep link with the effect table,
// prospective rows shown as "不计算", what the page discloses, the field rules (n1–n3, 20/21
// characters) with no stale result, the Tab order, "载入教学样例 FA-36" by keyboard, the labels
// at 390 px, theme-only colours and the English page. The claims are in -claims, the ✦ state table
// in -state and the async events in -races and -loading.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type AccountingPolicyChangeField,
  accountingPolicyChangeFieldIssue,
  accountingPolicyChangeFields,
} from "@erp/core/contracts/accounting-policy-change";
import { fa36Contrasts, fa36FieldErrors, fa36Inputs, withFa36 } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  businessKey,
  emptyForm,
  fieldCodes,
} from "../src/accounting-policy-change/accounting-policy-change-form.ts";
import { accountingPolicyChangeEn as en } from "../src/accounting-policy-change/accounting-policy-change-labels-en.ts";
import { accountingPolicyChangeZh as zh } from "../src/accounting-policy-change/accounting-policy-change-labels.ts";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  amounts,
  blockedNote,
  claims,
  effect,
  emphasised,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  notComputed,
  open,
  press,
  rowsOf,
  sampleButton,
  tabStops,
  type Text,
  type,
} from "./accounting-policy-change-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
function expectNoResult(reason: string) {
  expect(effect()).toEqual([]);
  expect(claims()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ");
  if (code === "invalid") return zh["apc.issue.invalid"];
  const rate = field === "taxRate" || field === "reserveRate";
  const min = rate ? "0" : decimalText("-999999999.99", "zh");
  const max = decimalText(rate ? "100.00" : "999999999.99", "zh");
  return zh["apc.issue.range"].replace("{min}", min).replace("{max}", max);
}

const sampleEffect = rowsOf(zh, [
  "175,000.00",
  "525,000.00",
  "125,000.00",
  "375,000.00",
  "900,000.00",
  "90,000.00",
  "810,000.00",
  "50,000.00",
  "150,000.00",
]);
const source = (file: string) => readFileSync(resolve(import.meta.dirname, file), "utf8");
const pageCss = () =>
  source("../src/accounting-policy-change/accounting-policy-change.css").replace(
    /\/\*[\s\S]*?\*\//gu,
    "",
  );

describe("FAMA-69 accounting-policy-change page", () => {
  it("opens ?sample=FA-36: the nine rows, then drops the sample from the address", async () => {
    await open("?sample=FA-36");
    expect(effect()).toEqual(sampleEffect);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/accounting-policy-change"));
  });

  it("notes the sign in the table head and emphasises only negative amounts", async () => {
    await open("?sample=FA-36");
    const note = document.querySelector(".apc-table thead .apc-sign-note");
    expect(note?.textContent).toBe(zh["apc.signNote"]);
    expect(emphasised()).toEqual([]);
    fill(fa36Contrasts.cumulativeDecrease.inputs);
    expect(emphasised()).toEqual([
      "−225,000.00",
      "−675,000.00",
      "−600,000.00",
      "−60,000.00",
      "−540,000.00",
    ]);
  });

  it("c: prospective rows 1–5 say 不计算 in plain text; R and U are 0.00 (D1271 ⑨)", async () => {
    await open();
    fill(fa36Contrasts.prospective.inputs);
    expect(amounts()).toEqual([...notComputed(), "0.00", "0.00", "50,000.00", "150,000.00"]);
    expect(emphasised()).toEqual([]);
    fill(fa36Contrasts.prospectiveDecrease.inputs);
    expect(amounts().slice(0, 5)).toEqual(notComputed());
    expect(emphasised()).toEqual(["−50,000.00", "−150,000.00"]);
  });

  it("says three notes before the inputs and the scope note last, after the claims", async () => {
    await open("?sample=FA-36");
    const notes = [...document.querySelectorAll(".apc-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([zh["apc.assume.change"], zh["apc.assume.method"], zh["apc.assume.tax"]]);
    const result = [...(document.querySelector(".apc-results-body")?.children ?? [])];
    const last = result.at(-1);
    expect(last?.textContent).toBe(zh["apc.assume.scope"]);
    const sentences = result.filter((element) => element.classList.contains("apc-claim"));
    expect(sentences).toHaveLength(3);
    expect(
      sentences.every((claim) => result.indexOf(claim) < result.indexOf(last as Element)),
    ).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-36", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.accountingPolicyChange;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["apc.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["apc.privacy"])).toBeTruthy();
  });

  const caseNames = [
    "n1 (A0 empty)",
    "n1 (practicability unchosen)",
    "n2 (A0 above M)",
    "n2 (A0 below −M)",
    "n2 (r 100.01)",
    "n3",
  ];
  it.each(fa36FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [Parameters<typeof input>[0]];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      const [named] = (marked[0] ?? errors.issues[0] ?? "").split(" ") as [
        AccountingPolicyChangeField,
      ];
      expectNoResult(marked.length > 0 ? fixReason(named) : missingReason(named));
    },
  );

  it("an earlierDifference of exactly 20 characters is valid; 21 is invalid", async () => {
    await open();
    fill(withFa36({ earlierDifference: "00000000000700000.00" }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(effect()).toEqual(sampleEffect);
    fill(withFa36({ earlierDifference: "000000000000700000.00" }));
    expect(issueOf("earlierDifference")).toBe(zh["apc.issue.invalid"]);
    expectNoResult(fixReason("earlierDifference"));
  });

  it("practicability 不能 keeps A0 and A1 shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-36");
    fill(withFa36({ practicable: "no", priorDifference: "-1000000000" }));
    for (const name of Object.keys(fa36Inputs) as (keyof typeof fa36Inputs)[])
      expect(input(name)).toBeTruthy();
    expect(issueOf("priorDifference")).toBe(issueWords("priorDifference out_of_range"));
    expectNoResult(fixReason("priorDifference"));
  });

  it("Tab: practicability, A0, A1, A2, r, k, then 载入 FA-36; a native select", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("practicable"),
      input("earlierDifference"),
      input("priorDifference"),
      input("currentDifference"),
      input("taxRate"),
      input("reserveRate"),
      sampleButton(),
    ]);
    expect(input("practicable").tagName).toBe("SELECT");
    const options = [...(input("practicable") as HTMLSelectElement).options];
    expect(options.map(({ value, text }) => [value, text])).toEqual([
      ["", zh["apc.practicable.choose"]],
      ["yes", zh["apc.practicable.yes"]],
      ["no", zh["apc.practicable.no"]],
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(fa36Inputs) as (keyof typeof fa36Inputs)[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(missingReason("practicable"));
  });

  it("Enter on 载入 FA-36 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("earlierDifference").value).toBe(fa36Inputs.earlierDifference);
    expect(effect()).toEqual(sampleEffect);
  });

  // D1253 ①: real Chrome measures the words at 390 px (the FA walkthrough slow test).
  it("at 390 px wraps a row's label only between words and keeps every amount on one line", () => {
    const css = pageCss();
    expect(css).toMatch(/\.apc-table th,\s*\.apc-table td \{\s*white-space: nowrap;\s*\}/u);
    expect(css).toMatch(
      /\.apc-table tbody th \{\s*min-inline-size: 8rem;\s*white-space: normal;\s*overflow-wrap: normal;\s*\}/u,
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

  it("speaks English with the same figures and says Not computed", async () => {
    await open("?sample=FA-36", [], en);
    expect(screen.getByRole("heading", { name: en["apc.results"], level: 3 })).toBeTruthy();
    expect(effect(en)[0]).toEqual(rowsOf(en, ["175,000.00"])[0]);
    expect(explain(en)).toBeTruthy();
    expect(sampleButton(en)).toBeTruthy();
    expect(screen.getByText(en["apc.privacy"])).toBeTruthy();
    fill(fa36Contrasts.prospective.inputs);
    expect(amounts(en).slice(0, 5)).toEqual(notComputed(en));
  });
});

describe("S74 ③ input items (D1280)", () => {
  it("t1: fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    await open();
    const typed = accountingPolicyChangeFields.filter((field) => input(field).tagName === "INPUT");
    expect(typed.length).toBeGreaterThan(0);
    for (const field of typed) {
      const signed = accountingPolicyChangeFieldIssue(field, "-1") === undefined;
      expect(input(field).getAttribute("inputmode"), field).toBe(signed ? "text" : "decimal");
    }
  });

  it("t2: names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const field of accountingPolicyChangeFields) {
      expectNoResult(missingReason(field));
      type(input(field), fa36Inputs[field]);
    }
    expect(effect()).toEqual(sampleEffect);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["apc.privacy"]);
  });

  it.each([
    ["an empty field before it", { practicable: "", taxRate: "100.01" }, "taxRate"],
    [
      "a later marked field",
      { practicable: "", priorDifference: "1000000000", taxRate: "100.01" },
      "priorDifference",
    ],
  ] as const)("t3: names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withFa36(change));
    expectNoResult(fixReason(field));
  });

  it("t4: names the English label in English", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(missingReason("practicable", en));
    fill(withFa36({ practicable: "", taxRate: "100.01" }));
    expect(explain(en).title).toBe(fixReason("taxRate", en));
  });

  // The keys businessKey(company, input) gave at 87975f5, when it ran the field rules itself.
  it.each([
    [
      "the sample",
      fa36Inputs,
      [
        [true, "yes"],
        [true, "700000.00"],
        [true, "500000.00"],
        [true, "200000.00"],
        [true, "25.00"],
        [true, "10.00"],
      ],
    ],
    ["an empty form", emptyForm, accountingPolicyChangeFields.map(() => [false, ""])],
    [
      "a form with two marked fields",
      withFa36({ earlierDifference: "700000.001", taxRate: "100.01" }),
      [
        [true, "yes"],
        [false, "700000.001"],
        [true, "500000.00"],
        [true, "200000.00"],
        [false, "100.01"],
        [true, "10.00"],
      ],
    ],
  ] as const)("t6: %s keeps its businessKey given its codes", (_name, form, states) => {
    const key = businessKey("DEFAULT", form, fieldCodes(form));
    expect(key).toBe(`DEFAULT ${JSON.stringify(states)}`);
  });
});
