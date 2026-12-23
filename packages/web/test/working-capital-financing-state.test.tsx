// FAMA-91 (D1341): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the
// six fields, loading MA-42 — while nothing else does (the business key: the company and each
// field's validity and normalised value). Also a′'s cases and the legal edits (EQ 3,000,000, b;
// VCA 500,000, c; LA 7,500,000.01, case x1). The cleared EQ and the loaded path are in
// working-capital-financing-state-paths.test.tsx. As FAMA-89's
// managerial-statement-analysis-state.test.tsx.
import {
  type WorkingCapitalFinancingField,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
} from "@erp/core/contracts/working-capital-financing";
import {
  ma42Contrasts,
  ma42Inputs,
  ma42WorkingCapitalFinancing,
  type WorkingCapitalFinancingContrast,
  withMa42,
} from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/working-capital-financing/working-capital-financing-form.ts";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import {
  aggressiveChange,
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
  mendEquity,
  mendRule,
  missingReason,
  open,
  panel,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  troughRatio,
  type,
  usable,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: WorkingCapitalFinancingInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes = (Object.keys(ma42Inputs) as WorkingCapitalFinancingField[]).map(
  (name) => [name, `${ma42Inputs[name]}.01`] as const,
);

/** The Chinese sentences a contrast's claims choose. */
function claimsOf({ inputs, expected }: WorkingCapitalFinancingContrast) {
  const figures = workingCapitalFinancingClaimFigures(expected, inputs, (value) =>
    groupedText(value),
  );
  return workingCapitalFinancingClaimText("zh", expected.claims, figures);
}

describe("FAMA-91 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-42");
    const head = screen.getByRole("heading", { name: zh["wcf.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("wcf-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读营运资本筹资策略");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 长期资产; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("longTermAssets"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-42");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["wcf.outOfScope"]);
    type(input("operatingCurrentLiabilities"), "1.234");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("operatingCurrentLiabilities"));
    type(input("operatingCurrentLiabilities"), "");
    expectReblocked(missingReason("operatingCurrentLiabilities"));
    type(input("operatingCurrentLiabilities"), ma42Inputs.operatingCurrentLiabilities);
    expectReblocked(zh["wcf.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the six inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "workingCapitalFinancing", input: ma42Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-42", '"status"', '"claims"', '"result"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["wcf.stale"]);
    expect(tables().length).toBeGreaterThan(0);
    type(input(name), ma42Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-42 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma42Contrasts.aggressive.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["wcf.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-91 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for EQ 4,000,000 (invalid) and LD -2500000 but not for LA 5000000.00 or 05000000", () => {
    const sample = keyOf(ma42Inputs);
    expect(keyOf(withMa42({ equity: "4,000,000" }))).not.toBe(sample);
    expect(keyOf(withMa42({ longTermDebt: "-2500000" }))).not.toBe(sample);
    expect(keyOf(withMa42({ longTermAssets: "5000000.00" }))).toBe(sample);
    expect(keyOf(withMa42({ longTermAssets: "05000000" }))).toBe(sample);
  });

  it.each([
    ["LA 5000000 → 5000000.00", "5000000.00"],
    ["LA 5000000 → 05000000", "05000000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered();
    type(input("longTermAssets"), to);
    expect(stale()).toBe("");
    expect(tables().length).toBeGreaterThan(0);
  });

  it.each([
    ["EQ 4000000 → 4,000,000", "equity", "4,000,000"],
    ["LD 2500000 → -2500000", "longTermDebt", "-2500000"],
  ] as const)("a′: %s is invalid: the panel closes, result hidden", async (_case, name, value) => {
    await answered();
    type(input(name), value);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf(name)).toBe(zh["wcf.issue.invalid"]);
    expect(tables()).toEqual([]);
    expect(explain().title).toBe(fixReason(name));
  });

  it("legal edits: EQ 3,000,000 (b) turns aggressive; VCA 500,000 (c) needs no peak debt", async () => {
    await answered();
    expect(claims()).toEqual(claimsOf(ma42WorkingCapitalFinancing));
    aggressiveChange();
    expect(stale()).toBe(zh["wcf.stale"]);
    expect(troughRatio()).toBe(groupedText(ma42Contrasts.aggressive.expected.trough.ratio));
    expect(claims()).toEqual(claimsOf(ma42Contrasts.aggressive));
    mendEquity();
    const { noPeakBorrowing } = ma42Contrasts;
    type(input("volatileCurrentAssets"), noPeakBorrowing.inputs.volatileCurrentAssets);
    expect(stale()).toBe(zh["wcf.stale"]);
    expect(claims()).toEqual(claimsOf(noPeakBorrowing));
  });

  it("legal edit: LA 7,500,000.01 (x1) shows only the whole-set rule; ✦ out of scope until mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual([zh["wcf.rule.long_term_assets_not_covered"]]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
