// FAMA-63 (D1251): the foreign-currency statement translation page — FA-32's deep link with the
// translated balance sheet, what the page discloses, the field rules (n1–n3) with no stale result,
// the Tab order, "载入教学样例 FA-32" by keyboard and the English page. The claims are in -claims,
// the ✦ state table in -state and the async events in -races and -loading.
import {
  type FxStatementTranslationField,
  fxStatementTranslationFieldIssue,
  fxStatementTranslationFields,
} from "@erp/core/contracts/fx-statement-translation";
import { fa32FieldErrors, fa32Inputs, withFa32 } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  businessKey,
  emptyForm,
  fieldCodes,
} from "../src/fx-statement-translation/fx-statement-translation-form.ts";
import { fxStatementTranslationEn as en } from "../src/fx-statement-translation/fx-statement-translation-labels-en.ts";
import { fxStatementTranslationZh as zh } from "../src/fx-statement-translation/fx-statement-translation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  blockedNote,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  press,
  statement,
  type Text,
  type,
} from "./fx-statement-translation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result and block a closed ✦ with `reason`, which the page also says. */
function expectNoResult(reason: string) {
  expect(statement()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  expect(blockedNote()).toBe(reason);
}

const AMOUNT = "999999999.99";
const range = (min: string, max: string) =>
  zh["fst.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
const isRate = (field: string) => field.endsWith("Rate");
const isSigned = (field: string) => field === "netProfit" || field.startsWith("opening");
/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field = "", code] = issue.split(" ");
  if (code === "invalid")
    return zh[isRate(field) ? "fst.issue.invalidRate" : "fst.issue.invalidAmount"];
  if (isRate(field)) return range("0.0001", "99.9999");
  return isSigned(field) ? range(`-${AMOUNT}`, AMOUNT) : range("0.01", AMOUNT);
}

const sampleStatement = [
  [zh["fst.row.assets"], "2,000,000.00", "7.1000", "14,200,000.00"],
  [zh["fst.row.liabilities"], "800,000.00", "7.1000", "5,680,000.00"],
  [zh["fst.row.paidInCapital"], "1,000,000.00", "6.8000", "6,800,000.00"],
  [zh["fst.row.retainedEarnings"], "200,000.00", "—", "1,402,500.00"],
  [zh["fst.row.translationDifference"], "—", "—", "317,500.00"],
  [zh["fst.row.equity"], "1,200,000.00", "—", "8,520,000.00"],
  [zh["fst.row.total"], "2,000,000.00", "—", "14,200,000.00"],
];
/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".fst-inputs input, .fst-inputs button"),
];

describe("FAMA-63 foreign-currency statement translation page", () => {
  it("opens FA-32 from ?sample=FA-32: the translated sheet, NP′ 1,057,500.00 and Δ 165,000.00", async () => {
    await open("?sample=FA-32");
    expect(statement()).toEqual(sampleStatement);
    expect(screen.getByText("净利润 150,000.00 × 平均汇率 7.0500 = 1,057,500.00")).toBeTruthy();
    expect(
      screen.getByText("本年外币报表折算差额 = 期末 317,500.00 − 期初 152,500.00 = 165,000.00"),
    ).toBeTruthy();
    await vi.waitFor(() => expect(window.location.hash).toBe("#/fx-statement-translation"));
  });

  it("shows the foreign and rate columns in the muted colour, the yuan column plain", async () => {
    await open("?sample=FA-32");
    const muted = document.querySelectorAll(".fst-table tbody td.fst-muted");
    expect(muted).toHaveLength(14);
    expect(document.querySelectorAll(".fst-table tbody td:not(.fst-muted)")).toHaveLength(7);
  });

  it("says the three fixed notes before the inputs", async () => {
    await open();
    const notes = [...document.querySelectorAll(".fst-assumptions li")].map((li) => li.textContent);
    expect(notes).toEqual([
      zh["fst.assume.scope"],
      zh["fst.assume.tieOut"],
      zh["fst.assume.revaluation"],
    ]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-32", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.fxStatementTranslation;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["fst.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["fst.privacy"])).toBeTruthy();
  });

  it.each(fa32FieldErrors.map((errors, at) => [`n${at + 1}`, errors] as const))(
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
        FxStatementTranslationField,
      ];
      expectNoResult(marked.length > 0 ? fixReason(named) : missingReason(named));
    },
  );

  it("Tab goes A, L, K, NP, RE0, OCI0, rC, rK, rAvg, then 载入 FA-32", async () => {
    await open();
    expect(tabStops()).toEqual([
      input("totalAssets"),
      input("totalLiabilities"),
      input("paidInCapital"),
      input("netProfit"),
      input("openingRetainedEarnings"),
      input("openingTranslationDifference"),
      input("closingRate"),
      input("capitalRate"),
      input("averageRate"),
      screen.getByRole("button", { name: zh["fst.sample"] }),
    ]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    for (const name of Object.keys(fa32Inputs) as (keyof typeof fa32Inputs)[])
      expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(missingReason("totalAssets"));
  });

  it("Enter on 载入 FA-32 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["fst.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("closingRate").value).toBe(fa32Inputs.closingRate);
    expect(statement()).toEqual(sampleStatement);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-32", [], en);
    expect(screen.getByRole("heading", { name: en["fst.results"], level: 3 })).toBeTruthy();
    expect(statement(en)[0]).toEqual([
      en["fst.row.assets"],
      "2,000,000.00",
      "7.1000",
      "14,200,000.00",
    ]);
    expect(explain(en)).toBeTruthy();
    expect(screen.getByText(en["fst.privacy"])).toBeTruthy();
  });
});

describe("S74 ③ input items (D1280)", () => {
  it("t1: fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    await open();
    for (const field of fxStatementTranslationFields) {
      const signed = fxStatementTranslationFieldIssue(field, "-1") === undefined;
      expect(input(field).getAttribute("inputmode"), field).toBe(signed ? "text" : "decimal");
    }
  });

  it("t2: names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const field of fxStatementTranslationFields) {
      expectNoResult(missingReason(field));
      type(input(field), fa32Inputs[field]);
    }
    expect(statement()).toEqual(sampleStatement);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["fst.privacy"]);
  });

  it.each([
    ["an empty field before it", { totalAssets: "", closingRate: "7.10000" }, "closingRate"],
    [
      "a later marked field",
      { totalAssets: "", netProfit: "-1000000000.00", closingRate: "7.10000" },
      "netProfit",
    ],
  ] as const)("t3: names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withFa32(change));
    expectNoResult(fixReason(field));
  });

  it("t4: names the English label in English", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(missingReason("totalAssets", en));
    fill(withFa32({ totalAssets: "", closingRate: "7.10000" }));
    expect(explain(en).title).toBe(fixReason("closingRate", en));
  });

  // The keys businessKey(company, input) gave at 87975f5, when it ran the field rules itself.
  it.each([
    [
      "the sample",
      fa32Inputs,
      [
        [true, "200000000"],
        [true, "80000000"],
        [true, "100000000"],
        [true, "15000000"],
        [true, "34500000"],
        [true, "15250000"],
        [true, "71000"],
        [true, "68000"],
        [true, "70500"],
      ],
    ],
    ["an empty form", emptyForm, fxStatementTranslationFields.map(() => [false, ""])],
    [
      "a form with two marked fields",
      withFa32({ netProfit: "-1000000000.00", closingRate: "7.10000" }),
      [
        [true, "200000000"],
        [true, "80000000"],
        [true, "100000000"],
        [false, "-100000000000"],
        [true, "34500000"],
        [true, "15250000"],
        [false, "7.10000"],
        [true, "68000"],
        [true, "70500"],
      ],
    ],
  ] as const)("t6: %s keeps its businessKey given its codes", (_name, form, states) => {
    const key = businessKey("DEFAULT", form, fieldCodes(form));
    expect(key).toBe(`DEFAULT ${JSON.stringify(states)}`);
  });
});
