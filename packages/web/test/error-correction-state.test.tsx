// FAMA-67 (D1263): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the five fields,
// loading FA-35 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s two cases, the two legal edits (cases a and c), async row i:
// closing an open panel after B is cleared (`required`), once by click and once by Esc, and the
// loaded path of A → B → A. Switching company is also in -races (row g) and -loading.
import type { ErrorCorrectionField } from "@erp/core/contracts/error-correction";
import { fa35Contrasts, fa35Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { errorCorrectionZh as zh } from "../src/error-correction/error-correction-labels.ts";
import {
  amount,
  claims,
  clearRecorded,
  collapse,
  effect,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  raiseRecorded,
  mendRecorded,
  markImmaterial,
  open,
  openAndSend,
  panel,
  press,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceCorrect,
  type,
  usable,
} from "./error-correction-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-35 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-35");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [ErrorCorrectionField, string][] = [
  ["material", "no"],
  ["recordedExpense", "0.01"],
  ["correctExpense", "500000.01"],
  ["taxRate", "25.01"],
  ["reserveRate", "10.01"],
];

describe("FAMA-67 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-35");
    const head = screen.getByRole("heading", { name: zh["erc.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读前期差错更正");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["erc.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "errorCorrection", input: fa35Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "FA-35",
      '"status"',
      '"claims"',
      '"result"',
      '"expenseAdjustment"',
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["erc.stale"]);
    type(input(name), fa35Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-35 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa35Contrasts.profitUnderstated.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["erc.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: C 500000 → 500000.0 and 0500000 are the same valid value: not stale", async () => {
    await answered(() => type(input("correctExpense"), "500000"));
    type(input("correctExpense"), "500000.0");
    expect(stale()).toBe("");
    type(input("correctExpense"), "0500000");
    expect(stale()).toBe("");
    expect(effect()).toHaveLength(5);
  });

  it("a′: C 500000 → 500000.001 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("correctExpense"), "500000"));
    threePlaceCorrect();
    expect(stale()).toBe(zh["erc.stale"]);
    expect(issueOf("correctExpense")).toBe(zh["erc.issue.invalid"]);
    expect(effect()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["erc.fixFields"]);
  });

  it("legal edit, case a: B 800,000 turns the overstatement into an understatement", async () => {
    await answered();
    expect(claims()[1]).toContain("前期利润多计");
    raiseRecorded();
    expect(stale()).toBe(zh["erc.stale"]);
    expect(amount(0)).toBe("−300,000.00");
    expect(claims()[1]).toContain("前期利润少计 300,000.00");
  });

  it("legal edit, case c: materiality 否 corrects in the current period; R and U become 0.00", async () => {
    await answered();
    markImmaterial();
    expect(stale()).toBe(zh["erc.stale"]);
    expect(effect().map(([, figure]) => figure)).toEqual([
      "500,000.00",
      "125,000.00",
      "375,000.00",
      "0.00",
      "0.00",
    ]);
    expect(claims()[0]).toBe(
      "该前期差错不重要，不追溯重述，直接计入本期损益，年初留存收益不调整。",
    );
  });

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    // A real click focuses the button first; jsdom's click does not.
    [
      "✦",
      () => {
        explain().focus();
        fireEvent.click(explain());
      },
    ],
  ])(
    "i: closing the panel with %s after B is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearRecorded();
      expect(effect()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["erc.incomplete"]);
      mendRecorded();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );

  it("loaded path: after an answer, B cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearRecorded();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(effect()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["erc.incomplete"]);
    explain().focus();
    press("Enter");
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
