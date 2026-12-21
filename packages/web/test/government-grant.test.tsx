// FAMA-52 (D1173): the government-grant page — FA-26's deep link with its year table, what the page
// discloses, the field rules (cases 7–9, a cost of three places) with no stale result, the
// "载入教学样例 FA-26" button by keyboard and the English page. The claim notes are in -claims, the ✦
// state table in -state and the async events in -races and -loading.
import { fa26FieldErrors, fa26Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { governmentGrantEn as en } from "../src/government-grant/government-grant-labels-en.ts";
import { governmentGrantZh as zh } from "../src/government-grant/government-grant-labels.ts";
import {
  explain,
  field,
  fill,
  issueOf,
  open,
  press,
  rowOf,
  shown,
  type Text,
  type,
  yearCount,
  yearOf,
} from "./government-grant-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦. */
function expectNoResult() {
  expect(yearCount()).toBe(0);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["gg.fixFields"]);
}

describe("FAMA-52 government-grant page", () => {
  it("opens FA-26 from ?sample=FA-26: 120,000.00 − 60,000.00 = 60,000.00 every year", async () => {
    await open("?sample=FA-26");
    expect(yearCount()).toBe(10);
    const year = ["120,000.00", "60,000.00", "60,000.00", "60,000.00", "0.00"];
    expect(yearOf(1)).toEqual(year);
    expect(yearOf(10)).toEqual(year);
    expect(rowOf(zh["gg.total"])).toEqual([
      "1,200,000.00",
      "600,000.00",
      "600,000.00",
      "600,000.00",
      "0.00",
    ]);
    expect(document.querySelector(".gg-emphasis")).toBeNull();
    await vi.waitFor(() => expect(window.location.hash).toBe("#/government-grants"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-26", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.governmentGrant;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["gg.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["gg.privacy"])).toBeTruthy();
  });

  it.each([
    ["7: G > C − R", fa26FieldErrors.grantExceeds, "grant", zh["gg.issue.exceeds"]],
    ["8: R = C", fa26FieldErrors.residualNotBelowCost, "residual", zh["gg.issue.residual"]],
    ["9: n = 0", fa26FieldErrors.noLife, "life", "须在 1 到 50 之间。"],
    ["9: n = 51", fa26FieldErrors.longLife, "life", "须在 1 到 50 之间。"],
    ["n = 2.5", fa26FieldErrors.fractionOfAYear, "life", zh["gg.issue.whole"]],
    ["C = 1.234", fa26FieldErrors.threePlaces, "cost", zh["gg.issue.amount"]],
  ] as const)(
    "%s is marked in red under its field; no result",
    async (_name, input, name, issue) => {
      await open("?sample=FA-26");
      fill(input);
      expect(issueOf(name)).toBe(issue);
      expect(field(name).getAttribute("aria-invalid")).toBe("true");
      expect(field(name).closest(".gg-field")?.querySelector(".ui-error-text")).toBeTruthy();
      expectNoResult();
    },
  );

  it("a cost and a grant too large say their bounds; a blank is not marked", async () => {
    await open("?sample=FA-26");
    type(field("cost"), "1000000000");
    expect(issueOf("cost")).toBe("须在 0.01 到 999,999,999.99 之间。");
    type(field("grant"), "0");
    expect(issueOf("grant")).toBe("须在 0.01 到 999,999,999.99 之间。");
    type(field("residual"), "");
    expect(field("residual").getAttribute("aria-invalid")).toBeNull();
    expectNoResult();
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(yearCount()).toBe(0);
    expect(explain().title).toBe(zh["gg.incomplete"]);
  });

  it("Enter on 载入教学样例 FA-26 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["gg.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    const names = ["cost", "residual", "life", "grant"] as const;
    expect(names.map((name) => field(name).value)).toEqual(names.map((name) => fa26Inputs[name]));
    expect(yearCount()).toBe(10);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-26", [], en);
    expect(screen.getByRole("heading", { name: en["gg.results"], level: 3 })).toBeTruthy();
    expect(yearOf(1, en)?.[0]).toBe("120,000.00");
    expect(shown()).toContain(en["gg.grossNet"]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the government grant");
  });
});
