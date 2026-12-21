// FAMA-75 (D1309): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the five fields,
// loading FA-38 — while nothing else does (the business key: the company and each field's validity
// and normalised value). Also a′'s cases, the two legal edits (case a, then case c), the whole-set
// rule (n4) with the panel open, async row i: clearing U (`required`) closes an open panel by
// itself (D1273 ②, as MA-32) and the reason names 未担保余值, and the loaded path of A → B → A.
import type { LessorLeaseField, LessorLeaseInput } from "@erp/core/contracts/lessor-lease";
import { fa38Contrasts, fa38Inputs, withFa38 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/lessor-lease/lessor-lease-form.ts";
import { lessorLeaseZh as zh } from "../src/lessor-lease/lessor-lease-labels.ts";
import {
  claims,
  classification,
  clearResidual,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalRate,
  input,
  investment,
  issueOf,
  largeResidual,
  longLife,
  mendResidual,
  mendTerm,
  missingReason,
  open,
  openAndSend,
  panel,
  press,
  rental,
  rules,
  sampleButton,
  sampleClassification,
  schedule,
  sentBodies,
  stale,
  switchCompany,
  termPastLife,
  type,
  usable,
} from "./lessor-lease-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-38 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-38");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Focus on the open panel's collapse button. */
const focusInPanel = () =>
  within(panel() as HTMLElement)
    .getByRole("button", { name: interpretLabels.zh.collapse })
    .focus();

/** ✦ cannot be opened again: neither a click, Esc nor Enter brings the panel back. */
function expectNoReopen() {
  fireEvent.keyDown(explain(), { key: "Escape" });
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** The business key of company A with `input`. */
const keyOf = (input: LessorLeaseInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [LessorLeaseField, string][] = [
  ["rent", "100000.01"],
  ["periods", "4"],
  ["ratePercent", "6.01"],
  ["unguaranteedResidual", "20000.01"],
  ["usefulLife", "7"],
];

describe("FAMA-75 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-38");
    const head = screen.getByRole("heading", { name: zh["ll.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读出租人租赁");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 每期租金; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("rent"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "lessorLease", input: fa38Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "FA-38",
      '"status"',
      '"claims"',
      '"result"',
      '"receiptsPresentValue"',
      '"schedule"',
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ll.stale"]);
    type(input(name), fa38Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-38 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa38Contrasts.longLife.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ll.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-75 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for r 6 → 6.001 (now invalid) but not for 6.0, 06, n 05 or P 100000.00", () => {
    const r6 = keyOf(withFa38({ ratePercent: "6" }));
    expect(keyOf(withFa38({ ratePercent: "6.001" }))).not.toBe(r6);
    expect(keyOf(withFa38({ ratePercent: "6.0" }))).toBe(r6);
    expect(keyOf(withFa38({ ratePercent: "06" }))).toBe(r6);
    expect(keyOf(withFa38({ periods: "05" }))).toBe(keyOf(withFa38({ periods: "5" })));
    expect(keyOf(withFa38({ rent: "100000.00" }))).toBe(keyOf(withFa38({ rent: "100000" })));
  });

  it.each([
    ["r 6 → 6.0", "ratePercent", "6", "6.0"],
    ["r 6 → 06", "ratePercent", "6", "06"],
    ["n 5 → 05", "periods", "5", "05"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, from, to) => {
    await answered(() => type(input(name), from));
    type(input(name), to);
    expect(stale()).toBe("");
    expect(classification()).toEqual(sampleClassification);
  });

  it("a′: r 6 → 6.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("ratePercent"), "6"));
    fractionalRate();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("ratePercent")).toBe(zh["ll.issue.invalid"]);
    expect(classification()).toEqual([]);
    expect(explain().title).toBe(fixReason("ratePercent"));
  });

  it("legal edits: L 7 (a) fails the term test, still finance; then U 200000 (c) is operating", async () => {
    await answered();
    longLife();
    expect(stale()).toBe(zh["ll.stale"]);
    expect(classification()[2]?.[1]).toBe("不满足");
    expect(classification()[4]?.[1]).toBe("融资租赁");
    expect(claims()[0]).toBe("租赁期 5 期不到使用寿命 7 期的 75%，不满足租赁期标准。");
    expect(schedule()).toHaveLength(5);
    largeResidual();
    expect(stale()).toBe(zh["ll.stale"]);
    expect(classification()[4]?.[1]).toBe("经营租赁");
    expect(investment()).toEqual([]);
    expect(schedule()).toEqual([]);
    expect(rental()).toEqual([
      [zh["ll.row.rent"], "100,000.00"],
      [zh["ll.row.totalRentalIncome"], "500,000.00"],
    ]);
    expect(claims()[2]).toBe(
      "据此分类为经营租赁：每期确认租金收入 100,000.00，租赁期合计 500,000.00。",
    );
  });
});

describe("FAMA-75 ✦ state table: rule break, cleared U and the loaded path", () => {
  it("n4: n 7 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    termPastLife();
    expect(rules()).toEqual([zh["ll.rule.term_exceeds_life"]]);
    expect(classification()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["ll.outOfScope"]);
    mendTerm();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing U closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("unguaranteedResidual").focus();
    clearResidual();
    expect(classification()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("unguaranteedResidual"));
    expectReblocked(missingReason("unguaranteedResidual"));
    mendResidual();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when U is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearResidual();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“未担保余值”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("unguaranteedResidual"));
  });

  it("loaded path: after an answer, U cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearResidual();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(classification()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("unguaranteedResidual"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
