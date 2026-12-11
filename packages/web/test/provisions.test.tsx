// FAMA-48 (D1141): the provisions page — FA-24's deep link with its tier and figures, what the
// page discloses, the tiers' wording and "not applicable", a tie and the field rules in red, and
// the three state changes (rules 24, 26: rows, focus, ✦). The ✦ state table is in the -state
// file, the async events in -races and the panel's first load in -loading.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { provisionsEn as en } from "../src/provisions/provisions-labels-en.ts";
import { provisionsZh as zh } from "../src/provisions/provisions-labels.ts";
import {
  breakSum,
  carrying,
  disclose,
  explain,
  figure,
  input,
  open,
  outcome,
  rowCount,
  type Text,
  tier,
  type,
} from "./provisions-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const shown = () => document.querySelector(".prov")?.textContent ?? "";
const amounts = () => [0, 1, 2, 3, 4].map((k) => outcome(k, "amount")?.value).filter(Boolean);
/** The note's text before its first figure, to show it is absent. */
const noEffectStem = (t: Text) => t["prov.note.discountNoEffect"].split("{")[0] ?? "";

describe("FAMA-48 provisions page", () => {
  it("opens FA-24 from ?sample=FA-24: recognised, E 105,000.00, C 100,000.00, A 30,000.00", async () => {
    await open("?sample=FA-24");
    expect(tier()).toContain("prov-tier-recognise");
    expect(figure(zh["prov.basis"])).toBe(zh["prov.basis.expectedValue"]);
    expect(figure(zh["prov.figure.bestEstimate"])).toBe("105,000.00");
    expect(carrying()).toBe("100,000.00");
    expect(figure(zh["prov.figure.firstYearInterest"])).toBe("5,000.00");
    expect(figure(zh["prov.figure.reimbursementAsset"])).toBe("30,000.00");
    expect(shown()).toContain("单独确认资产 30,000.00");
    await vi.waitFor(() => expect(window.location.hash).toBe("#/provisions"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-24", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.provisions;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["prov.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["prov.privacy"])).toBeTruthy();
  });

  it("a disclosed liability shows its financial effect; C, interest and A are not applicable", async () => {
    await open("?sample=FA-24");
    disclose();
    expect(tier()).toContain("prov-tier-disclose");
    expect(figure(zh["prov.figure.disclosed"])).toBe("105,000.00");
    expect(carrying()).toBe(zh["prov.notApplicable"]);
    expect(figure(zh["prov.figure.reimbursementAsset"])).toBe(zh["prov.notApplicable"]);
    expect(shown()).not.toContain("单独确认资产");
    type(input("likelihood"), "5");
    expect(tier()).toContain("prov-tier-none");
    expect(figure(zh["prov.figure.none"])).toBe("105,000.00");
  });

  it("paid now: no discounting and no interest, said once", async () => {
    await open("?sample=FA-24");
    type(input("years"), "0");
    expect(carrying()).toBe("105,000.00");
    expect(figure(zh["prov.figure.firstYearInterest"])).toBe(zh["prov.undiscounted"]);
    expect(screen.getByText(zh["prov.note.undiscounted"])).toBeTruthy();
    expect(shown()).not.toContain("折现后金额按分舍入仍等于");
  });

  // AUDIT-12 (D1161) FA24-4: C = E at cent precision with n > 0 gets its own note.
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("C = E with n > 0 notes that discounting has no effect (%s)", async (_l, t) => {
    await open("?sample=FA-24", [], t as Text);
    expect(shown()).not.toContain(noEffectStem(t));
    type(input("rate"), "0");
    const zeroRate = t["prov.note.discountNoEffect"]
      .replace("{carrying}", "105,000.00")
      .replace("{interest}", "0.00");
    expect(screen.getByText(zeroRate)).toBeTruthy();
    fireEvent.click(button(t["prov.remove"].replace("{n}", "3")));
    fireEvent.click(button(t["prov.remove"].replace("{n}", "2")));
    type(outcome(0, "amount"), "0.50");
    type(outcome(0, "probability"), "100");
    type(input("years"), "1");
    type(input("rate"), "1");
    const half = t["prov.note.discountNoEffect"]
      .replace("{carrying}", "0.50")
      .replace("{interest}", "0.01");
    expect(screen.getByText(half)).toBeTruthy();
  });

  // AUDIT-12 (D1161) observation: equal range ends show the amount is certain, in either spelling.
  it.each([
    ["zh", zh, "100000.00"],
    ["en", en, "100000"],
  ] as const)("equal range ends show the degenerate basis (%s, %s)", async (_l, t, low) => {
    await open("?sample=FA-24", [], t as Text);
    fireEvent.change(input("mode"), { target: { value: "range" } });
    type(input("low"), low);
    type(input("high"), "100000.00");
    expect(figure(t["prov.basis"])).toBe(t["prov.basis.degenerate"]);
    type(input("low"), "300000.01");
    type(input("high"), "500000.00");
    expect(figure(t["prov.basis"])).toBe(t["prov.basis.midpoint"]);
  });

  it("a tie of the most likely outcome shows only its error, in red, and blocks ✦", async () => {
    await open("?sample=FA-24");
    fireEvent.change(input("mode"), { target: { value: "single" } });
    type(outcome(0, "probability"), "40");
    type(outcome(1, "probability"), "40");
    type(outcome(2, "probability"), "20");
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(zh["prov.tie"]);
    expect(alert.classList).toContain("ui-error-text");
    expect(carrying()).toBeUndefined();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["prov.fixFields"]);
  });

  it("field rules (cases 13, 13′): sum, years, likelihood, order, invalid, too large", async () => {
    await open("?sample=FA-24");
    breakSum();
    expect(screen.getByRole("alert").textContent).toBe(zh["prov.issue.sum"]);
    type(input("years"), "31");
    expect(issueOf(input("years"))).toBe("须为 0 到 30 的整数。");
    type(input("likelihood"), "100.5");
    expect(issueOf(input("likelihood"))).toBe("须在 0 到 100 之间。");
    type(outcome(0, "amount"), "1.234");
    expect(issueOf(outcome(0, "amount"))).toBe(zh["prov.issue.invalid"]);
    type(input("reimbursement"), "1000000000");
    expect(issueOf(input("reimbursement"))).toBe("须在 0.00 到 999,999,999.99 之间。");
    expect(
      input("reimbursement").closest(".prov-field")?.querySelector(".ui-error-text"),
    ).toBeTruthy();
    expect(carrying()).toBeUndefined();
    fireEvent.change(input("mode"), { target: { value: "range" } });
    type(input("low"), "200");
    type(input("high"), "100");
    expect(issueOf(input("high"))).toBe(zh["prov.issue.order"]);
  });

  it("an empty field is required but shows no message", async () => {
    await open("?sample=FA-24");
    type(input("rate"), "");
    expect(input("rate").getAttribute("aria-invalid")).toBeNull();
    expect(carrying()).toBeUndefined();
    expect(screen.getByText(zh["prov.incomplete"])).toBeTruthy();
  });

  it("state change 1: Add to five rows focuses each new amount, then disables; ✦ waits", async () => {
    await open("?sample=FA-24");
    const add = button(zh["prov.add"]);
    for (const rows of [4, 5]) {
      fireEvent.click(add);
      expect(rowCount()).toBe(rows);
      expect(document.activeElement).toBe(outcome(rows - 1, "amount"));
    }
    expect(add.disabled).toBe(true);
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["prov.incomplete"]);
  });

  it("state change 2: Remove focuses the row before (the next for row 1); the last row stays", async () => {
    await open("?sample=FA-24");
    fireEvent.click(button("删除结果 3"));
    expect(document.activeElement).toBe(outcome(1, "amount"));
    expect(amounts()).toEqual(["0.00", "300000.00"]);
    fireEvent.click(button("删除结果 1"));
    expect(document.activeElement).toBe(outcome(0, "amount"));
    expect(amounts()).toEqual(["300000.00"]);
    expect(button("删除结果 1").disabled).toBe(true);
    expect(button(zh["prov.add"]).disabled).toBe(false);
    expect(explain().title).toBe(zh["prov.fixFields"]);
  });

  it("state change 3: the range swaps for the rows and back restores them; ✦ follows", async () => {
    await open("?sample=FA-24");
    fireEvent.change(input("mode"), { target: { value: "range" } });
    expect(rowCount()).toBe(0);
    expect(input("low")).toBeTruthy();
    expect(explain().title).toBe(zh["prov.incomplete"]);
    type(input("low"), "100000");
    type(input("high"), "300000");
    expect(figure(zh["prov.figure.bestEstimate"])).toBe("200,000.00");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.change(input("mode"), { target: { value: "population" } });
    expect(input("low")).toBeNull();
    expect(amounts()).toEqual(["0.00", "300000.00", "1200000.00"]);
    expect(carrying()).toBe("100,000.00");
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-24", [], en);
    expect(screen.getByRole("heading", { name: en["prov.results"] })).toBeTruthy();
    expect(figure(en["prov.figure.carrying"])).toBe("100,000.00");
    expect(figure(en["prov.figure.reimbursementAsset"])).toBe("30,000.00");
  });
});
