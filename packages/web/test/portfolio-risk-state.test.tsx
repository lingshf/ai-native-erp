// FAMA-83 (D1322): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the six
// fields, loading MA-38 — while nothing else does (the business key: the company and each field's
// validity and normalised value). Also a′'s cases and the two legal edits (case a, then case b).
// Cleared sB and the loaded path are in portfolio-risk-state-paths.test.tsx.
import type { PortfolioRiskField, PortfolioRiskInput } from "@erp/core/contracts/portfolio-risk";
import { ma38Contrasts, ma38Inputs, withMa38 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/portfolio-risk/portfolio-risk-form.ts";
import { portfolioRiskZh as zh } from "../src/portfolio-risk/portfolio-risk-labels.ts";
import {
  answered,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalCorrelation,
  input,
  issueOf,
  missingReason,
  oppositeCorrelation,
  open,
  panel,
  perfectCorrelation,
  sampleButton,
  sentBodies,
  stale,
  table,
  type,
  usable,
  valueAt,
} from "./portfolio-risk-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: PortfolioRiskInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [PortfolioRiskField, string][] = [
  ["returnA", "10.01"],
  ["stdDevA", "12.01"],
  ["returnB", "18.01"],
  ["stdDevB", "20.01"],
  ["weightA", "50.01"],
  ["correlation", "0.21"],
];

describe("FAMA-83 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-38");
    const head = screen.getByRole("heading", { name: zh["ptf.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("ptf-head")).toBe(true);
    expect(head?.querySelector("h3")?.id).toBe("ptf-results");
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读投资组合的风险与报酬");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 证券 A 预期报酬率; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("returnA"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, then a marked field before an empty one", async () => {
    await open("?sample=MA-38");
    expect(explain().title).toBe("");
    type(input("correlation"), "1.01");
    expectReblocked(fixReason("correlation"));
    type(input("returnA"), "");
    expectReblocked(fixReason("correlation"));
    type(input("correlation"), ma38Inputs.correlation);
    expectReblocked(missingReason("returnA"));
    type(input("returnA"), ma38Inputs.returnA);
    expect(usable()).toBe(true);
  });

  it("sends exactly the six inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "portfolioRisk", input: ma38Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "MA-38",
      '"status"',
      '"claims"',
      '"result"',
      '"portfolioStdDev"',
      '"weightB"',
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ptf.stale"]);
    type(input(name), ma38Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-38 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma38Contrasts.perfect.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ptf.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-83 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for ρ 0.201 and w 50% (now invalid) but not for ρ 0.2, 00.20, w 50 or 50.0", () => {
    const sample = keyOf(ma38Inputs);
    expect(keyOf(withMa38({ correlation: "0.201" }))).not.toBe(sample);
    expect(keyOf(withMa38({ weightA: "50%" }))).not.toBe(sample);
    expect(keyOf(withMa38({ correlation: "0.2" }))).toBe(sample);
    expect(keyOf(withMa38({ correlation: "00.20" }))).toBe(sample);
    expect(keyOf(withMa38({ weightA: "50" }))).toBe(sample);
    expect(keyOf(withMa38({ weightA: "50.0" }))).toBe(sample);
  });

  it("a′: the key is one for ρ 0 and -0, both zero", () => {
    expect(keyOf(withMa38({ correlation: "-0" }))).toBe(keyOf(withMa38({ correlation: "0" })));
    expect(keyOf(withMa38({ correlation: "-0" }))).not.toBe(keyOf(ma38Inputs));
  });

  it.each([
    ["ρ 0.20 → 0.2", "correlation", "0.2"],
    ["ρ 0.20 → 00.20", "correlation", "00.20"],
    ["w 50 → 50.0", "weightA", "50.0"],
    ["w 50 → 50.00", "weightA", "50.00"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered(() => type(input("weightA"), "50"));
    type(input(name), to);
    expect(stale()).toBe("");
    expect(table()).toHaveLength(4);
  });

  it("a′: ρ 0 → -0 is the same zero: not stale", async () => {
    await answered(() => type(input("correlation"), "0"));
    type(input("correlation"), "-0");
    expect(stale()).toBe("");
    expect(valueAt(2)).toBe(ma38Contrasts.uncorrelated.expected.portfolioStdDev);
  });

  it.each([
    ["ρ 0.20 → 0.201", "correlation", fractionalCorrelation],
    ["w 50 → 50%", "weightA", () => type(input("weightA"), "50%")],
  ] as const)("a′: %s is invalid: the panel closes, result hidden", async (_case, name, change) => {
    await answered(() => type(input("weightA"), "50"));
    change();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf(name)).toBe(zh["ptf.issue.invalid"]);
    expect(table()).toEqual([]);
    expect(explain().title).toBe(fixReason(name));
  });

  it("legal edits: ρ 1.00 (a) turns the claim to noReduction; then ρ −1.00 (b) to belowLowerAsset", async () => {
    await answered();
    expect(claims()[1]).toBe(
      "组合标准差 12.65% 低于加权平均标准差 16.00%，但不低于两种证券中较低的标准差 12.00%，按本页口径组合分散了一部分风险。",
    );
    perfectCorrelation();
    expect(stale()).toBe(zh["ptf.stale"]);
    expect(valueAt(2)).toBe(ma38Contrasts.perfect.expected.portfolioStdDev);
    expect(claims()[1]).toBe(
      "组合标准差 16.00% 等于加权平均标准差 16.00%，按本页口径这一组合没有分散风险。",
    );
    oppositeCorrelation();
    expect(stale()).toBe(zh["ptf.stale"]);
    expect(valueAt(2)).toBe(ma38Contrasts.opposite.expected.portfolioStdDev);
    expect(valueAt(2)).toBe("4.00");
    expect(claims()[1]).toBe(
      "组合标准差 4.00% 低于两种证券中较低的标准差 12.00%，按本页口径组合的波动比单独持有任一种证券都小。",
    );
  });
});
