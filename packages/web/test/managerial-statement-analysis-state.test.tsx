// FAMA-89 (D1337): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the
// ten fields, loading MA-41 — while nothing else does (the business key: the company and each
// field's validity and normalised value). Also a′'s cases and the legal edits (I1 108,000, c; P1
// 189,000, h; D0 2,400,000, case x1). The cleared I1 and the loaded path are in
// managerial-statement-analysis-state-paths.test.tsx. As FAMA-87's project-sensitivity-state.test.tsx.
import {
  type ManagerialStatementAnalysisField,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
} from "@erp/core/contracts/managerial-statement-analysis";
import {
  type ManagerialStatementAnalysisContrast,
  ma41Contrasts,
  ma41Inputs,
  ma41ManagerialStatementAnalysis,
  withMa41,
} from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/managerial-statement-analysis/managerial-statement-analysis-form.ts";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  groupedText,
  input,
  issueOf,
  mendInterest,
  mendRule,
  missingReason,
  open,
  panel,
  returnOnEquity,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  tieChange,
  type,
  usable,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: ManagerialStatementAnalysisInput) =>
  businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes = (Object.keys(ma41Inputs) as ManagerialStatementAnalysisField[]).map(
  (name) => [name, `${ma41Inputs[name]}.01`] as const,
);

/** The Chinese sentences a contrast's claims choose. */
function claimsOf({ inputs, expected }: ManagerialStatementAnalysisContrast) {
  const figures = managerialStatementAnalysisClaimFigures(expected, inputs, (value) =>
    groupedText(value),
  );
  return managerialStatementAnalysisClaimText("zh", expected.claims, figures);
}

describe("FAMA-89 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-41");
    const head = screen.getByRole("heading", { name: zh["msa.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("msa-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读管理用财务报表分析");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 上年营业收入; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("priorRevenue"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-41");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["msa.outOfScope"]);
    type(input("currentNetDebt"), "1.234");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("currentNetDebt"));
    type(input("currentNetDebt"), "");
    expectReblocked(missingReason("currentNetDebt"));
    type(input("currentNetDebt"), ma41Inputs.currentNetDebt);
    expectReblocked(zh["msa.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the ten inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "managerialStatementAnalysis", input: ma41Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-41", '"status"', '"claims"', '"result"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["msa.stale"]);
    expect(tables().length).toBeGreaterThan(0);
    type(input(name), ma41Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-41 after case c's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma41Contrasts.tied.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["msa.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-89 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for I1 84,000 (invalid) and D1 -1200000 but not for S1 7560000.00 or 07560000", () => {
    const sample = keyOf(ma41Inputs);
    expect(keyOf(withMa41({ currentInterest: "84,000" }))).not.toBe(sample);
    expect(keyOf(withMa41({ currentNetDebt: "-1200000" }))).not.toBe(sample);
    expect(keyOf(withMa41({ currentRevenue: "7560000.00" }))).toBe(sample);
    expect(keyOf(withMa41({ currentRevenue: "07560000" }))).toBe(sample);
  });

  it.each([
    ["S1 7560000 → 7560000.00", "7560000.00"],
    ["S1 7560000 → 07560000", "07560000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered();
    type(input("currentRevenue"), to);
    expect(stale()).toBe("");
    expect(tables().length).toBeGreaterThan(0);
  });

  it("a′: I1 84,000 is invalid: the panel closes, result hidden", async () => {
    await answered();
    type(input("currentInterest"), "84,000");
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("currentInterest")).toBe(zh["msa.issue.invalid"]);
    expect(tables()).toEqual([]);
    expect(explain().title).toBe(fixReason("currentInterest"));
  });

  it("legal edits: I1 108,000 (c) ties the three effects; P1 189,000 (h) leaves a zero spread", async () => {
    await answered();
    expect(claims()).toEqual(claimsOf(ma41ManagerialStatementAnalysis));
    tieChange();
    expect(stale()).toBe(zh["msa.stale"]);
    expect(returnOnEquity()).toBe(groupedText(ma41Contrasts.tied.expected.current.returnOnEquity));
    expect(claims()).toEqual(claimsOf(ma41Contrasts.tied));
    mendInterest();
    type(input("currentOperatingProfit"), ma41Contrasts.zeroSpread.inputs.currentOperatingProfit);
    expect(stale()).toBe(zh["msa.stale"]);
    expect(claims()).toEqual(claimsOf(ma41Contrasts.zeroSpread));
  });

  it("legal edit: D0 2,400,000 (x1) shows only the whole-set rule; ✦ out of scope until mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual([zh["msa.rule.equity_not_positive"]]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
