// FAMA-86 (D1331): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — each of the ten inputs, loading FA-42 —
// while nothing else does (the business key: the company and each input's validity and
// normalised value). Also a′'s cases and the two legal edits (case b, then case d). The rule with
// the panel open, row i and the loaded path are in equity-method-transition-state-paths.test.tsx.
import type {
  EquityMethodTransitionField,
  EquityMethodTransitionInput,
} from "@erp/core/contracts/equity-method-transition";
import { fa42Contrasts, fa42Inputs, withFa42 } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/equity-method-transition/equity-method-transition-form.ts";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
import {
  amountsOf,
  answered,
  bargainFairValue,
  belowInfluence,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalProceeds,
  influenceEdge,
  input,
  issueOf,
  lossProceeds,
  missingReason,
  noTables,
  open,
  panel,
  resetPage,
  rules,
  sampleButton,
  sampleTables,
  sentBodies,
  stale,
  tables,
  tablesOf,
  type,
  usable,
} from "./equity-method-transition-support.tsx";

afterEach(resetPage);

/** The business key of company A with `input`. */
const keyOf = (input: EquityMethodTransitionInput) => businessKey("A", input, fieldCodes(input));

/** Each input with another valid value: the answer becomes stale. */
const changes: [EquityMethodTransitionField, string][] = [
  ["originalCost", "6000000.01"],
  ["originalPercent", "60.01"],
  ["acquisitionFairNetAssets", "9000000.01"],
  ["disposedPercent", "20.01"],
  ["disposalProceeds", "2600000.01"],
  ["priorProfit", "1500000.01"],
  ["priorDividends", "300000.01"],
  ["currentProfit", "500000.01"],
  ["ociChange", "200000.01"],
  ["reserveRate", "10.01"],
];

describe("FAMA-86 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-42");
    const heading = screen.getByRole("heading", { name: zh["emt.results"], level: 3 });
    expect(heading.id).toBe("emt-results");
    expect(heading.textContent).toBe("计算结果");
    expect(heading.parentElement?.classList.contains("emt-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读成本法转为权益法");
    expect(explain().hasAttribute("disabled")).toBe(false);
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 原投资成本; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("originalCost"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-42");
    expect(explain().title).toBe("");
    belowInfluence();
    expectReblocked(zh["emt.outOfScope"]);
    type(input("currentProfit"), "500000元");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("currentProfit"));
    type(input("currentProfit"), "");
    expectReblocked(missingReason("currentProfit"));
    type(input("currentProfit"), fa42Inputs.currentProfit);
    expectReblocked(zh["emt.outOfScope"]);
    influenceEdge();
    expect(usable()).toBe(true);
  });

  it("sends exactly the ten inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "equityMethodTransition", input: fa42Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "FA-42",
      '"status"',
      '"claims"',
      '"result"',
      "adjustedCarryingAmount",
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["emt.stale"]);
    type(input(name), fa42Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-42 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa42Contrasts.bargain.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["emt.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-86 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for P 2600000 → 2600000.001 (now invalid) but not for 2600000.0, 02600000 or 2600000.00", () => {
    const p = keyOf(withFa42({ disposalProceeds: "2600000" }));
    expect(keyOf(withFa42({ disposalProceeds: "2600000.001" }))).not.toBe(p);
    expect(keyOf(withFa42({ disposalProceeds: "2600000.0" }))).toBe(p);
    expect(keyOf(withFa42({ disposalProceeds: "02600000" }))).toBe(p);
    expect(keyOf(fa42Inputs)).toBe(p);
    expect(keyOf(withFa42({ disposalProceeds: "2600000.01" }))).not.toBe(p);
  });

  it("a′: the key is the same for NPc 0 and -0", () => {
    expect(keyOf(withFa42({ currentProfit: "-0" }))).toBe(keyOf(withFa42({ currentProfit: "0" })));
  });

  it.each([
    ["P 2600000 → 2600000.0", "disposalProceeds", "2600000", "2600000.0"],
    ["P 2600000 → 02600000", "disposalProceeds", "2600000", "02600000"],
    ["NPc 0 → -0", "currentProfit", "0", "-0"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, from, to) => {
    await answered(() => type(input(name), from));
    const shown = tables();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(shown);
  });

  it("a′: P 2600000 → 2600000.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("disposalProceeds"), "2600000"));
    expect(tables()).toEqual(sampleTables);
    fractionalProceeds();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("disposalProceeds")).toBe(zh["emt.issue.invalid"]);
    expect(tables()).toEqual(noTables);
    expect(explain().title).toBe(fixReason("disposalProceeds"));
  });

  it("legal edits: FV0 11,000,000 (b) is a bargain; then P 1,800,000 is a loss; both stale", async () => {
    await answered();
    bargainFairValue();
    expect(stale()).toBe(zh["emt.stale"]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa42Contrasts.bargain)));
    expect(claims()[0]).toBe(
      "剩余投资成本 4,000,000.00 低于按剩余比例享有的取得日可辨认净资产公允价值份额 4,400,000.00，差额 400,000.00 调增投资成本并计入留存收益。",
    );
    fill(fa42Inputs);
    expect(stale()).toBe("");
    lossProceeds();
    expect(stale()).toBe(zh["emt.stale"]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa42Contrasts.disposalLoss)));
    expect(claims()[1]).toBe(
      "处置价款 1,800,000.00 低于处置部分的账面价值 2,000,000.00，处置损失 200,000.00；本年投资收益合计 0.00。",
    );
  });
});
