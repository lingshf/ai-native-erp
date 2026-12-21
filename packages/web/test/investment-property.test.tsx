// FAMA-54 (D1183): the investment-property page — FA-27's deep link with its year table, what the
// page discloses, the field rules (cases 7–9) with no stale result, the three keyboard operations
// on m (rules 24, 26), "载入教学样例 FA-27" by keyboard and the English page. The claim notes are in
// -claims, the ✦ state table in -state and the async events in -races and -loading.
import { fa27Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { investmentPropertyEn as en } from "../src/investment-property/investment-property-labels-en.ts";
import { investmentPropertyZh as zh } from "../src/investment-property/investment-property-labels.ts";
import {
  explain,
  type Field,
  fairValue,
  fairValues,
  field,
  issueOf,
  open,
  press,
  rowOf,
  shown,
  type Text,
  tab,
  type,
  yearCount,
  yearOf,
} from "./investment-property-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦. */
function expectNoResult() {
  expect(yearCount()).toBe(0);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["ip.fixFields"]);
}

/** Typing into the focused field, as the keyboard does. */
const typeHere = (value: string) => type(document.activeElement as HTMLElement, value);
const YEARS = "须在 1 到 10 之间。";
const LIFE = "须在 1 到 50 之间。";

describe("FAMA-54 investment-property page", () => {
  it("opens FA-27 from ?sample=FA-27: 500,000.00 a year, 8,500,000.00, 2,700,000.00", async () => {
    await open("?sample=FA-27");
    expect(yearCount()).toBe(3);
    expect(yearOf(1)).toEqual([
      "500,000.00",
      "9,500,000.00",
      "10,600,000.00",
      "600,000.00",
      "1,100,000.00",
      "1,100,000.00",
    ]);
    expect(yearOf(2)?.slice(3)).toEqual(["−300,000.00", "200,000.00", "1,300,000.00"]);
    expect(yearOf(3)).toEqual([
      "500,000.00",
      "8,500,000.00",
      "11,200,000.00",
      "900,000.00",
      "1,400,000.00",
      "2,700,000.00",
    ]);
    expect(rowOf(zh["ip.total"])).toEqual([
      "1,500,000.00",
      "",
      "",
      "1,200,000.00",
      "2,700,000.00",
      "",
    ]);
    const accented = [...document.querySelectorAll("td.ip-emphasis")];
    expect(accented.map((cell) => cell.textContent)).toEqual(["−300,000.00"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/investment-property"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-27", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.investmentProperty;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ip.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ip.privacy"])).toBeTruthy();
  });

  it.each([
    ["7: m = 21", "years", "21", YEARS],
    ["7: n = 2, m = 3", "life", "2", zh["ip.issue.exceedsLife"], "years"],
    ["8: R = C", "residual", "10000000.00", zh["ip.issue.residual"]],
    ["8: FV_2 blank", "fairValues.1", "", zh["ip.issue.required"]],
    ["8: FV_1 = 1.234", "fairValues.0", "1.234", zh["ip.issue.amount"]],
    ["9: n = 0", "life", "0", LIFE],
    ["9: n = 51", "life", "51", LIFE],
    ["9: m = 0", "years", "0", YEARS],
    ["9: m = 11", "years", "11", YEARS],
    ["9: m = 2.5", "years", "2.5", zh["ip.issue.whole"]],
  ] as const)(
    "%s is marked in red under its field; no result",
    async (_name, name: Field, text, issue, marked: Field = name) => {
      await open("?sample=FA-27");
      type(field(name), text);
      expect(issueOf(marked)).toBe(issue);
      expect(field(marked).getAttribute("aria-invalid")).toBe("true");
      expect(field(marked).closest(".ip-field")?.querySelector(".ui-error-text")).toBeTruthy();
      expectNoResult();
    },
  );

  it("a wrong n leaves m unmarked: years_exceed_life waits for both to be valid", async () => {
    await open("?sample=FA-27");
    type(field("years"), "10");
    type(field("life"), "51");
    expect(issueOf("life")).toBe(LIFE);
    expect(field("years").getAttribute("aria-invalid")).toBeNull();
    type(field("life"), "9");
    expect(issueOf("years")).toBe(zh["ip.issue.exceedsLife"]);
  });

  it("a wrong m keeps the fair value cells of the last legal m", async () => {
    await open("?sample=FA-27");
    type(field("years"), "21");
    expect(fairValues()).toEqual(fa27Inputs.fairValues);
    type(field("life"), "2");
    type(field("years"), "2");
    const kept = fa27Inputs.fairValues.slice(0, 2);
    expect(fairValues()).toEqual(kept);
    type(field("years"), "3");
    expect(issueOf("years")).toBe(zh["ip.issue.exceedsLife"]);
    expect(fairValues()).toEqual(kept);
    expectNoResult();
    type(field("life"), "3");
    expect(fairValues()).toEqual([...kept, ""]);
    expect(issueOf("fairValues.2")).toBe(zh["ip.issue.required"]);
  });

  it("① m 3 → 5 by keyboard: two empty cells marked required, the first three kept, focus on m", async () => {
    await open("?sample=FA-27");
    field("life").focus();
    expect(tab()).toBe(field("years"));
    typeHere("5");
    expect(fairValues()).toEqual([...fa27Inputs.fairValues, "", ""]);
    expect(issueOf("fairValues.3")).toBe(zh["ip.issue.required"]);
    expect(issueOf("fairValues.4")).toBe(zh["ip.issue.required"]);
    expect(document.activeElement).toBe(field("years"));
    expectNoResult();
  });

  it("② m 5 → 2 by keyboard: cells 3–5 go, the first two are kept", async () => {
    await open("?sample=FA-27");
    field("years").focus();
    typeHere("5");
    typeHere("2");
    expect(fairValues()).toEqual(fa27Inputs.fairValues.slice(0, 2));
    expect(fairValue(3)).toBeNull();
    expect(document.activeElement).toBe(field("years"));
    expect(yearCount()).toBe(2);
  });

  it("③ Tab goes C, R, n, m, FV_1..FV_m, then 载入教学样例 FA-27", async () => {
    await open("?sample=FA-27");
    field("years").focus();
    typeHere("4");
    field("cost").focus();
    const order = [field("residual"), field("life"), field("years")];
    const cells = [1, 2, 3, 4].map(fairValue);
    for (const next of [...order, ...cells]) expect(tab()).toBe(next);
    expect(tab()).toBe(screen.getByRole("button", { name: zh["ip.sample"] }));
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(yearCount()).toBe(0);
    expect(fairValues()).toEqual([]);
    expect(explain().title).toBe(zh["ip.incomplete"]);
  });

  it("Enter on 载入教学样例 FA-27 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["ip.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    const names = ["cost", "residual", "life"] as const;
    expect(names.map((name) => field(name).value)).toEqual(names.map((name) => fa27Inputs[name]));
    expect(field("years").value).toBe("3");
    expect(fairValues()).toEqual(fa27Inputs.fairValues);
    expect(yearCount()).toBe(3);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-27", [], en);
    expect(screen.getByRole("heading", { name: en["ip.results"], level: 3 })).toBeTruthy();
    expect(yearOf(1, en)?.[0]).toBe("500,000.00");
    expect(shown()).toContain(en["ip.cumulative"]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the investment property");
  });
});
