// FAMA-79 (D1315): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — the type, each of the five
// numbers, loading FA-39 — while nothing else does (the business key: the company, the type and
// each number's validity and normalised value). Also a′'s cases, the two legal edits (case a, then
// case b), async row i: clearing V (`required`) closes an open panel by itself (D1273 ②) and the
// reason names 可辨认净资产公允价值, and the loaded path of A → B → A.
import type {
  BusinessCombinationField,
  BusinessCombinationInput,
} from "@erp/core/contracts/business-combination";
import { fa39Contrasts, fa39Inputs, withFa39 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { businessKey, fieldCodes } from "../src/business-combination/business-combination-form.ts";
import { businessCombinationZh as zh } from "../src/business-combination/business-combination-labels.ts";
import {
  bargain,
  chooseCommon,
  claims,
  clearFair,
  collapse,
  commonInitial,
  cost,
  entries,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalShare,
  initial,
  input,
  issueOf,
  mendFair,
  missingReason,
  open,
  openAndSend,
  panel,
  press,
  sampleButton,
  sampleCost,
  sentBodies,
  stale,
  switchCompany,
  type,
  usable,
} from "./business-combination-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-39 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-39");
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
const keyOf = (input: BusinessCombinationInput) => businessKey("A", input, fieldCodes(input));

/** The type and each number with another valid value: the answer becomes stale. */
const changes: [BusinessCombinationField, string][] = [
  ["controlType", "common"],
  ["consideration", "9000000.01"],
  ["sharePercent", "80.01"],
  ["bookNetAssets", "8000000.01"],
  ["fairNetAssets", "10000000.01"],
  ["sharePremium", "500000.01"],
];

describe("FAMA-79 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-39");
    const head = screen.getByRole("heading", { name: zh["bcm.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读企业合并");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 支付的对价; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("consideration"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the six inputs: no sample, result, claims, entry or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "businessCombination", input: fa39Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "FA-39",
      '"status"',
      '"claims"',
      '"result"',
      '"entries"',
      '"fairShare"',
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["bcm.stale"]);
    type(input(name), fa39Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-39 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa39Contrasts.common.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["bcm.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-79 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for p 80 → 80.001 (now invalid) but not for 80.0, 080 or C 9000000.00", () => {
    const p80 = keyOf(withFa39({ sharePercent: "80" }));
    expect(keyOf(withFa39({ sharePercent: "80.001" }))).not.toBe(p80);
    expect(keyOf(withFa39({ sharePercent: "80.0" }))).toBe(p80);
    expect(keyOf(withFa39({ sharePercent: "080" }))).toBe(p80);
    expect(keyOf(withFa39({ consideration: "9000000.00" }))).toBe(
      keyOf(withFa39({ consideration: "9000000" })),
    );
    expect(keyOf(withFa39({ controlType: "common" }))).not.toBe(keyOf(fa39Inputs));
  });

  it.each([
    ["p 80 → 80.0", "80.0"],
    ["p 80 → 080", "080"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered(() => type(input("sharePercent"), "80"));
    type(input("sharePercent"), to);
    expect(stale()).toBe("");
    expect(cost()).toEqual(sampleCost);
  });

  it("a′: p 80 → 80.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("sharePercent"), "80"));
    fractionalShare();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("sharePercent")).toBe(zh["bcm.issue.invalid"]);
    expect(cost()).toEqual([]);
    expect(explain().title).toBe(fixReason("sharePercent"));
  });

  it("legal edits: common control (a) swaps the table and sentences; back with C 7000000 (b) does not exceed", async () => {
    await answered();
    chooseCommon();
    expect(stale()).toBe(zh["bcm.stale"]);
    expect(cost()).toEqual([]);
    expect(initial()).toEqual(commonInitial);
    expect(entries()).toHaveLength(4);
    expect(claims()[0]).toBe(
      "同一控制：长期股权投资按被合并方账面净资产的 80.00% 入账，初始投资成本 6,400,000.00，不确认商誉。",
    );
    bargain();
    expect(stale()).toBe(zh["bcm.stale"]);
    expect(initial()).toEqual([]);
    expect(cost()[3]).toEqual([zh["bcm.row.bargainGain"], "1,000,000.00"]);
    expect(claims()[1]).toBe(
      "合并成本 7,000,000.00 不超过所取得份额 8,000,000.00，差额 1,000,000.00 计入当期营业外收入。",
    );
  });
});

describe("FAMA-79 ✦ state table: cleared V and the loaded path", () => {
  it("i, click: clearing V closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("fairNetAssets").focus();
    clearFair();
    expect(cost()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("fairNetAssets"));
    expectReblocked(missingReason("fairNetAssets"));
    mendFair();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when V is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearFair();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“可辨认净资产公允价值”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("fairNetAssets"));
  });

  it("loaded path: after an answer, V cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearFair();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(cost()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("fairNetAssets"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
