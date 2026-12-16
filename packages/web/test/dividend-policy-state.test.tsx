// FAMA-68 (D1265): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the four fields,
// loading MA-28 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s two cases, the two legal edits (cases a and h), async row i:
// closing an open panel after NI is cleared (`required`), once by click and once by Esc, and the
// loaded path of A → B → A. Switching company is also in -races (row g) and -loading.
import type { DividendPolicyField } from "@erp/core/contracts/dividend-policy";
import { ma28Contrasts, ma28Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dividendPolicyZh as zh } from "../src/dividend-policy/dividend-policy-labels.ts";
import {
  amount,
  claims,
  clearIncome,
  collapse,
  comparison,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  lowerIncome,
  mendIncome,
  noPayout,
  open,
  openAndSend,
  panel,
  press,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceIncome,
  type,
  usable,
} from "./dividend-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-28 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-28");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [DividendPolicyField, string][] = [
  ["netIncome", "2000000.01"],
  ["investmentRequirement", "1800000.01"],
  ["targetEquityRatio", "60.01"],
  ["payoutRatio", "40.01"],
];

describe("FAMA-68 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-28");
    const head = screen.getByRole("heading", { name: zh["dvp.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读股利政策");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["dvp.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the four inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "dividendPolicy", input: ma28Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-28", '"status"', '"claims"', '"result"', '"equityNeed"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["dvp.stale"]);
    type(input(name), ma28Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-28 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma28Contrasts.shortfall.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["dvp.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: NI 2000000 → 2000000.0 and 02000000 are the same valid value: not stale", async () => {
    await answered(() => type(input("netIncome"), "2000000"));
    type(input("netIncome"), "2000000.0");
    expect(stale()).toBe("");
    type(input("netIncome"), "02000000");
    expect(stale()).toBe("");
    expect(comparison()).toHaveLength(7);
  });

  it("a′: NI 2000000 → 2000000.001 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("netIncome"), "2000000"));
    threePlaceIncome();
    expect(stale()).toBe(zh["dvp.stale"]);
    expect(issueOf("netIncome")).toBe(zh["dvp.issue.invalid"]);
    expect(comparison()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["dvp.fixFields"]);
  });

  it("legal edits, cases a then h: no residual dividend, then both policies pay nothing", async () => {
    await answered();
    lowerIncome();
    expect(stale()).toBe(zh["dvp.stale"]);
    expect(amount(1)).toBe("0.00");
    expect(amount(3)).toBe("80,000.00");
    expect(claims()[1]).toContain("固定股利支付率政策的股利多");
    noPayout();
    expect(amount(4)).toBe("0.00");
    expect(amount(6)).toBe("0.00");
    expect(claims()[1]).toContain("两种政策的股利相同");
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
    "i: closing the panel with %s after NI is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearIncome();
      expect(comparison()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["dvp.incomplete"]);
      mendIncome();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );

  it("loaded path: after an answer, NI cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearIncome();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(comparison()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["dvp.incomplete"]);
    explain().focus();
    press("Enter");
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
