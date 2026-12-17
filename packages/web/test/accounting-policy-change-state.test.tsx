// FAMA-69 (D1271): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the six fields,
// loading FA-36 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s cases, the two legal edits (cases a and c), async row i:
// closing an open panel after A0 is cleared (`required`), once by click and once by Esc, and the
// loaded path of A → B → A. Switching company is also in -races (row g) and -loading.
import type { AccountingPolicyChangeField } from "@erp/core/contracts/accounting-policy-change";
import { fa36Contrasts, fa36Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accountingPolicyChangeZh as zh } from "../src/accounting-policy-change/accounting-policy-change-labels.ts";
import {
  amount,
  amounts,
  claims,
  clearEarlier,
  collapse,
  effect,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  lowerCumulative,
  markImpracticable,
  mendEarlier,
  notComputed,
  open,
  openAndSend,
  panel,
  press,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceEarlier,
  type,
  usable,
} from "./accounting-policy-change-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-36 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-36");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [AccountingPolicyChangeField, string][] = [
  ["practicable", "no"],
  ["earlierDifference", "700000.01"],
  ["priorDifference", "500000.01"],
  ["currentDifference", "200000.01"],
  ["taxRate", "25.01"],
  ["reserveRate", "10.01"],
];

describe("FAMA-69 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-36");
    const head = screen.getByRole("heading", { name: zh["apc.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读会计政策变更");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["apc.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the six inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "accountingPolicyChange", input: fa36Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "FA-36",
      '"status"',
      '"claims"',
      '"result"',
      '"earlierTaxEffect"',
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["apc.stale"]);
    type(input(name), fa36Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-36 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa36Contrasts.cumulativeDecrease.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["apc.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it.each([
    ["700000", ["700000.0", "0700000"]],
    ["0", ["-0"]],
  ])("a′: A0 %s → %j is the same valid value: not stale", async (from, sameValues) => {
    await answered(() => type(input("earlierDifference"), from));
    for (const value of sameValues) {
      type(input("earlierDifference"), value);
      expect(stale()).toBe("");
    }
    expect(effect()).toHaveLength(9);
  });

  it("a′: A0 700000 → 700000.001 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("earlierDifference"), "700000"));
    threePlaceEarlier();
    expect(stale()).toBe(zh["apc.stale"]);
    expect(issueOf("earlierDifference")).toBe(zh["apc.issue.invalid"]);
    expect(effect()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["apc.fixFields"]);
  });

  it("legal edit, case a: A0 −900,000 and A1 100,000 turn the cumulative effect negative", async () => {
    await answered();
    expect(claims()[1]).toContain("调增");
    lowerCumulative();
    expect(stale()).toBe(zh["apc.stale"]);
    expect(amount(4)).toBe("−600,000.00");
    expect(claims()[1]).toContain("为减少 600,000.00");
  });

  it("legal edit, case c: practicability 不能 applies prospectively; R and U become 0.00", async () => {
    await answered();
    markImpracticable();
    expect(stale()).toBe(zh["apc.stale"]);
    expect(amounts()).toEqual([...notComputed(), "0.00", "0.00", "50,000.00", "150,000.00"]);
    expect(claims()[0]).toBe(
      "累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。",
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
    "i: closing the panel with %s after A0 is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearEarlier();
      expect(effect()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["apc.incomplete"]);
      mendEarlier();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );

  it("loaded path: after an answer, A0 cleared → company B → A leaves ✦ blocked; nothing sent", async () => {
    const fetcher = await answered();
    clearEarlier();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(effect()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["apc.incomplete"]);
    explain().focus();
    press("Enter");
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
