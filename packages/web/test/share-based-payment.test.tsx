// FAMA-58 (D1217): the share-based payment page — FA-29's deep link with its year table, what the
// page discloses, the field rules (cases n1–n4) with no stale result, the year rows that follow n
// (rule 24: the focus stays on n and removed rows never reach ✦), the Tab order for n = 3 and
// n = 1, "载入教学样例 FA-29" by keyboard and the English page. The claim notes and the entry
// preview are in -claims, the ✦ state table in -state and the async events in -races and -loading.
import { fa29FieldErrors, fa29Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { shareBasedPaymentEn as en } from "../src/share-based-payment/share-based-payment-labels-en.ts";
import { shareBasedPaymentZh as zh } from "../src/share-based-payment/share-based-payment-labels.ts";
import {
  explain,
  field,
  fill,
  input,
  issueOf,
  open,
  openAndSend,
  press,
  rangeIssue,
  sentBodies,
  tab,
  type Text,
  tooManyYears,
  type,
  yearKeys,
  years,
} from "./share-based-payment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["sbp.fixFields"]) {
  expect(years()).toEqual([]);
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** What the page says for each of n1–n4's issues; `required` is never marked, only incomplete. */
const issueWords: Record<string, string | undefined> = {
  "optionsPerPerson invalid": zh["sbp.issue.invalidCount"],
  "grantees out_of_range": rangeIssue("1", "10000"),
  "vestingYears out_of_range": rangeIssue("1", "5"),
  "exercisePrice invalid": zh["sbp.issue.invalidAmount"],
  "parValue out_of_range": rangeIssue("0.01", "100.00"),
  "parValue premium_negative": zh["sbp.issue.premiumNegative"],
  "exercisedPersons exercised_over_vested": zh["sbp.issue.exercisedOverVested"],
  above_grantees: zh["sbp.issue.aboveGrantees"],
  left_decreasing: zh["sbp.issue.leftDecreasing"],
  expected_below_left: zh["sbp.issue.expectedBelowLeft"],
};
const wordsOf = (issue: string) => issueWords[issue] ?? issueWords[issue.split(" ")[1] ?? ""];

/** Types a case's changes; a changed row list is typed element by element. */
function change(fields: (typeof fa29FieldErrors)[number]["change"]) {
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value === "string") type(input(name), value);
    else
      value?.forEach((text, at) => {
        type(input(`${name}.${at}`), text);
      });
  }
}

const sampleRows = [
  ["第 1 年", "125", "100,000.00", "100,000.00"],
  ["第 2 年", "128", "204,800.00", "104,800.00"],
  ["第 3 年", "126", "302,400.00", "97,600.00"],
  [zh["sbp.total"], "—", "—", "302,400.00"],
];
const sampleKeys = ["left.0", "expected.0", "left.1", "expected.1", "left.2"];
const tabOrder = (rows: string[]) => [
  "fairValue",
  "optionsPerPerson",
  "grantees",
  "vestingYears",
  ...rows,
  "exercisePrice",
  "parValue",
  "exercisedPersons",
];

describe("FAMA-58 share-based payment page", () => {
  it("opens FA-29 from ?sample=FA-29: expenses 100,000.00, 104,800.00, 97,600.00", async () => {
    await open("?sample=FA-29");
    expect(years()).toEqual(sampleRows);
    expect(document.querySelector(".sbp-total th")?.textContent).toBe(zh["sbp.total"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/share-based-payment"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-29", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.shareBasedPayment;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["sbp.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["sbp.privacy"])).toBeTruthy();
  });

  it.each(fa29FieldErrors.map((error, at) => [`n${at + 1}`, error] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_name, error) => {
      await open("?sample=FA-29");
      change(error.change);
      const marked = error.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const key = issue.split(" ")[0] ?? "";
        expect(issueOf(key), issue).toBe(wordsOf(issue));
        expect(input(key).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      expect(issueOf("fairValue")).toBeUndefined();
      expectNoResult();
    },
  );

  it("n1: n 6 is out of range and the year rows disappear; n 3 brings them back as they were", async () => {
    await open("?sample=FA-29");
    tooManyYears();
    expect(issueOf("vestingYears")).toBe(rangeIssue("1", "5"));
    expect(yearKeys()).toEqual([]);
    expectNoResult();
    type(input("vestingYears"), "3");
    expect(yearKeys()).toEqual(sampleKeys);
    expect(input("left.2").value).toBe("24");
    expect(years()).toEqual(sampleRows);
  });

  it("rule 24: n 3 → 2 keeps the focus on n and the removed row never reaches ✦", async () => {
    const fetcher = await open("?sample=FA-29");
    input("vestingYears").focus();
    type(input("vestingYears"), "2");
    expect(document.activeElement).toBe(input("vestingYears"));
    expect(yearKeys()).toEqual(["left.0", "expected.0", "left.1"]);
    expect(field("expected.1")).toBeNull();
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toEqual({
      kind: "shareBasedPayment",
      input: { ...fa29Inputs, vestingYears: "2", left: ["10", "18"], expected: ["25"] },
    });
  });

  it("rule 24: n 3 → 5 adds two empty rows after the kept ones; the focus stays on n", async () => {
    await open("?sample=FA-29");
    input("vestingYears").focus();
    type(input("vestingYears"), "5");
    expect(document.activeElement).toBe(input("vestingYears"));
    expect(yearKeys()).toEqual([...sampleKeys, "expected.2", "left.3", "expected.3", "left.4"]);
    expect(input("left.2").value).toBe("24");
    expect(["expected.2", "left.3", "expected.3", "left.4"].map((key) => input(key).value)).toEqual(
      ["", "", "", ""],
    );
    expectNoResult(zh["sbp.incomplete"]);
  });

  it.each([
    ["3", sampleKeys],
    ["1", ["left.0"]],
  ])("Tab goes FV, Q, G, n, n = %s rows, X, par, M, then 载入教学样例 FA-29", async (n, rows) => {
    await open("?sample=FA-29");
    type(input("vestingYears"), n);
    input("fairValue").focus();
    for (const next of tabOrder(rows).slice(1)) expect(tab()).toBe(input(next));
    expect(tab()).toBe(screen.getByRole("button", { name: zh["sbp.sample"] }));
  });

  it("an empty page shows no rows, asks for every input and shows no result", async () => {
    await open();
    expect(yearKeys()).toEqual([]);
    expect(tabOrder([]).map((key) => input(key).value)).toEqual(tabOrder([]).map(() => ""));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(zh["sbp.incomplete"]);
  });

  it("Enter on 载入教学样例 FA-29 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["sbp.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("fairValue").value).toBe("12.00");
    expect(sampleKeys.map((key) => input(key).value)).toEqual(["10", "25", "18", "22", "24"]);
    expect(years()).toEqual(sampleRows);
  });

  it("a typed sample shows the same table as the deep link", async () => {
    await open();
    fill(fa29Inputs);
    expect(years()).toEqual(sampleRows);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-29", [], en);
    expect(screen.getByRole("heading", { name: en["sbp.results"], level: 3 })).toBeTruthy();
    expect(years().at(-1)).toEqual([en["sbp.total"], "—", "—", "302,400.00"]);
    expect(years()[0]?.[0]).toBe("Year 1");
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the share-based payment");
  });
});
