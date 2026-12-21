// FAMA-50 (D1149): the borrowing costs page — FA-25's deep link with its figures, what the page
// discloses, the field rules (9′, 13–13‴) in red with no stale result, an empty field, and the
// English page. The claim notes are in -claims, the four row operations in -keys, the ✦ state
// table in -state and the async events in -races.
import { fa25FieldErrors as errors } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { borrowingCostsEn as en } from "../src/borrowing-costs/borrowing-costs-labels-en.ts";
import { borrowingCostsZh as zh } from "../src/borrowing-costs/borrowing-costs-labels.ts";
import {
  explain,
  field,
  figure,
  fill,
  issueOf,
  open,
  type Text,
  totalCapitalised,
  type,
} from "./borrowing-costs-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Field issues leave no result on the page and block a closed ✦. */
function expectNoResult() {
  expect(totalCapitalised()).toBeUndefined();
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(zh["bc.fixFields"]);
}

describe("FAMA-50 borrowing costs page", () => {
  it("opens FA-25 from ?sample=FA-25: May–August suspended, 124,416.67 / 331,833.33", async () => {
    await open("?sample=FA-25");
    expect(figure(zh["bc.figure.capitalisedMonths"])).toBe("8 个月");
    expect(figure(zh["bc.figure.suspendedMonths"])).toBe("5, 6, 7, 8 月");
    expect(figure(zh["bc.figure.idleIncome"])).toBe("3,750.00");
    expect(figure(zh["bc.figure.specificCapitalised"])).toBe("76,250.00");
    expect(figure(zh["bc.figure.rate"])).toBe("6.8000%");
    expect(figure(zh["bc.figure.weightedExcess"])).toBe("708,333.33");
    expect(figure(zh["bc.figure.generalCapitalised"])).toBe("48,166.67");
    expect(totalCapitalised()).toBe("124,416.67");
    expect(figure(zh["bc.figure.totalExpensed"])).toBe("331,833.33");
    await vi.waitFor(() => expect(window.location.hash).toBe("#/borrowing-costs"));
  });

  it("marks the suspended months in the accent colour", async () => {
    await open("?sample=FA-25");
    const cell = [...document.querySelectorAll(".bc-table td")].find(
      (td) => td.textContent === "5, 6, 7, 8 月",
    );
    expect(cell?.classList).toContain("bc-emphasis");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-25", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.borrowingCosts;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["bc.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["bc.privacy"])).toBeTruthy();
  });

  it("13: the end before the start is an order issue on the end, in red", async () => {
    await open();
    fill(errors.order);
    expect(issueOf("end")).toBe(zh["bc.issue.orderEnd"]);
    expect(field("end").closest(".bc-field")?.querySelector(".ui-error-text")).toBeTruthy();
    expectNoResult();
  });

  it("13′: an interruption with only its first month asks for the other", async () => {
    await open();
    fill(errors.interruptionEnd);
    expect(issueOf("interruption.to")).toBe(zh["bc.issue.required"]);
    expect(issueOf("interruption.from")).toBeUndefined();
    expectNoResult();
  });

  it("13″: ending in August puts the interruption and the third expenditure outside", async () => {
    await open();
    fill(errors.outside);
    expect(issueOf("interruption.to")).toBe(zh["bc.issue.outside"]);
    expect(issueOf("expenditures.2.month")).toBe(zh["bc.issue.outside"]);
    expectNoResult();
  });

  it("13‴: month 13 and a yield over 100% are out of range; 9′ exceeds the rate", async () => {
    await open("?sample=FA-25");
    fill(errors.outOfRange);
    expect(issueOf("expenditures.2.month")).toBe("须为 1 到 12 的整数。");
    expect(issueOf("specific.idleYield")).toBe("须在 0 到 100 之间。");
    expectNoResult();
    fill(errors.idleRate);
    expect(issueOf("specific.idleYield")).toBe(zh["bc.issue.idleRate"]);
    expectNoResult();
  });

  it("an invalid amount and one too large say so; an empty field shows no message", async () => {
    await open("?sample=FA-25");
    type(field("specific.principal"), "1.234");
    expect(issueOf("specific.principal")).toBe(zh["bc.issue.invalid"]);
    type(field("specific.principal"), "1000000000");
    expect(issueOf("specific.principal")).toBe("须在 0.00 到 999,999,999.99 之间。");
    type(field("specific.principal"), "");
    expect(field("specific.principal").getAttribute("aria-invalid")).toBeNull();
    expect(totalCapitalised()).toBeUndefined();
    expect(explain().title).toBe(zh["bc.incomplete"]);
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(totalCapitalised()).toBeUndefined();
    expect(screen.getByText(zh["bc.noGeneral"])).toBeTruthy();
    expect(explain().title).toBe(zh["bc.incomplete"]);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-25", [], en);
    expect(screen.getByRole("heading", { name: en["bc.results"], level: 3 })).toBeTruthy();
    expect(figure(en["bc.figure.totalCapitalised"])).toBe("124,416.67");
    expect(figure(en["bc.figure.generalCapitalised"])).toBe("48,166.67");
  });
});
