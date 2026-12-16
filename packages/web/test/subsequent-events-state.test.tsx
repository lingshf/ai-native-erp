// FAMA-66 (D1261): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the five fields,
// loading FA-34 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s two cases, the two legal edits (cases a and c), async row i:
// closing an open panel after P0 is cleared (`required`), once by click and once by Esc, and the
// loaded path of A → B → A. Switching company is also in -races (row g) and -loading.
import type { SubsequentEventsField } from "@erp/core/contracts/subsequent-events";
import { fa34Contrasts, fa34Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { subsequentEventsZh as zh } from "../src/subsequent-events/subsequent-events-labels.ts";
import {
  amount,
  claims,
  clearProvision,
  collapse,
  effect,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  lowerSettlement,
  mendProvision,
  notExisted,
  open,
  openAndSend,
  panel,
  press,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceSettlement,
  type,
  usable,
} from "./subsequent-events-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-34 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-34");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [SubsequentEventsField, string][] = [
  ["conditionExisted", "no"],
  ["recognisedProvision", "800000.01"],
  ["settlement", "1000000.01"],
  ["taxRate", "25.01"],
  ["reserveRate", "10.01"],
];

describe("FAMA-66 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-34");
    const head = screen.getByRole("heading", { name: zh["sev.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读日后调整事项");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["sev.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "subsequentEvents", input: fa34Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-34", '"status"', '"claims"', '"result"', '"lossAdjustment"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["sev.stale"]);
    type(input(name), fa34Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-34 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa34Contrasts.lossDecrease.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["sev.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: S 1000000 → 1000000.0 and 01000000 are the same valid value: not stale", async () => {
    await answered(() => type(input("settlement"), "1000000"));
    type(input("settlement"), "1000000.0");
    expect(stale()).toBe("");
    type(input("settlement"), "01000000");
    expect(stale()).toBe("");
    expect(effect()).toHaveLength(5);
  });

  it("a′: S 1000000 → 1000000.001 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("settlement"), "1000000"));
    threePlaceSettlement();
    expect(stale()).toBe(zh["sev.stale"]);
    expect(issueOf("settlement")).toBe(zh["sev.issue.invalid"]);
    expect(effect()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["sev.fixFields"]);
  });

  it("legal edit, case a: S 600,000 turns the loss increase into a decrease", async () => {
    await answered();
    expect(claims()[1]).toContain("损失调增");
    lowerSettlement();
    expect(stale()).toBe(zh["sev.stale"]);
    expect(amount(0)).toBe("−200,000.00");
    expect(claims()[1]).toContain("损失调减 200,000.00");
  });

  it("legal edit, case c: E 否 makes the event non-adjusting; the five rows are 0.00", async () => {
    await answered();
    notExisted();
    expect(stale()).toBe(zh["sev.stale"]);
    expect(effect().map(([, figure]) => figure)).toEqual(Array(5).fill("0.00"));
    expect(claims()).toEqual([
      "资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露。",
    ]);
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
    "i: closing the panel with %s after P0 is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearProvision();
      expect(effect()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["sev.incomplete"]);
      mendProvision();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );

  it("loaded path: after an answer, P0 cleared → B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearProvision();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(effect()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["sev.incomplete"]);
    explain().focus();
    press("Enter");
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
