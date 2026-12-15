// FAMA-59 (D1225): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each shown field of either
// method, the method itself, loading FA-30 — while a hidden field's change does not (the business
// key: the company, the method and each shown field's validity and normalised value). Also a′'s
// two cases and async row i: closing an open panel after B is cleared (`required`), once by click
// and once by Esc. Switching company is row g in -races; the other async events are there and in
// -loading.
import type { DebtRestructuringField } from "@erp/core/contracts/debt-restructuring";
import { fa30Contrasts, fa30Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { debtRestructuringZh as zh } from "../src/debt-restructuring/debt-restructuring-labels.ts";
import {
  answer,
  choose,
  clearBalance,
  collapse,
  debtorLoses,
  emphasised,
  expectReblocked,
  explain,
  figures,
  fill,
  input,
  issueOf,
  mendAllowance,
  mendBalance,
  open,
  openAndSend,
  overAllow,
  panel,
  sentBodies,
  stale,
  type,
  usable,
} from "./debt-restructuring-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-30 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-30");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}
const caseA = () => fill(fa30Contrasts.equity.inputs);

/** Each field of each method with another valid value: the answer becomes stale. */
const changes: [DebtRestructuringField, string, () => void][] = [
  ["balance", "1000000.01", () => {}],
  ["allowance", "100000.01", () => {}],
  ["fairValue", "860000.01", () => {}],
  ["fees", "10000.01", () => {}],
  ["inventoryCarrying", "700000.01", () => {}],
  ["shares", "200001", caseA],
  ["parValue", "1.01", caseA],
  ["sharePrice", "4.31", caseA],
];

describe("FAMA-59 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-30");
    const head = screen.getByRole("heading", { name: zh["dr.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["dr.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the method and its five inputs: no sample, result or claims", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "debtRestructuring", input: fa30Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-30", '"status"', '"claims"', '"result"', '"creditor"', '"shares"'])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value, setUp) => {
    await answered(setUp);
    type(input(name), value);
    expect(stale()).toBe(zh["dr.stale"]);
    expect(answer("演示解读")).toBeTruthy();
  });

  it("switching the method marks the answer stale even with the other group filled", async () => {
    await answered(() => {
      caseA();
      choose("asset");
    });
    choose("equity");
    expect(stale()).toBe(zh["dr.stale"]);
    choose("asset");
    expect(stale()).toBe("");
  });

  it("a hidden field's change never marks the answer stale", async () => {
    await answered(() => {
      caseA();
      choose("asset");
    });
    choose("equity");
    type(input("shares"), "300000");
    choose("asset");
    expect(stale()).toBe("");
  });

  it("loading FA-30 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(caseA);
    fireEvent.click(screen.getByRole("button", { name: zh["dr.sample"] }));
    expect(stale()).toBe(zh["dr.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("K 1,050,000 marks the answer stale and turns the debtor's claim into a loss", async () => {
    await answered();
    debtorLoses();
    expect(stale()).toBe(zh["dr.stale"]);
    expect(emphasised().at(-1)).toContain("借记其他收益");
    expect(figures("debtor")[0]?.[1]).toBe("−50,000.00");
  });

  it("a′: B 1000000 → 1000000.00 and 01000000 are the same valid value: not stale", async () => {
    await answered(() => type(input("balance"), "1000000"));
    type(input("balance"), "1000000.00");
    expect(stale()).toBe("");
    type(input("balance"), "01000000");
    expect(stale()).toBe("");
    expect(figures("creditor")).toHaveLength(3);
  });

  it("a′: B 1000000 → 1000000.000 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("balance"), "1000000"));
    type(input("balance"), "1000000.000");
    expect(stale()).toBe(zh["dr.stale"]);
    expect(issueOf("balance")).toBe(zh["dr.issue.invalidAmount"]);
    expect(figures("creditor")).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["dr.fixFields"]);
  });

  it("A 1,000,000.01 blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    overAllow();
    expect(issueOf("allowance")).toBe(zh["dr.issue.allowanceOverBalance"]);
    expect(figures("creditor")).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["dr.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
    mendAllowance();
    expect(usable()).toBe(true);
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
      clearBalance();
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["dr.incomplete"]);
      mendBalance();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
