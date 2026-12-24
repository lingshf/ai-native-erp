// FAMA-95 (D1353): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the
// eight fields, loading MA-44 — while nothing else does (the business key: the company and each
// field's validity and normalised value). Also a′'s cases and the legal edits (Km 5,400, b; Km 6,
// a; p 10, case x1). The cleared Km and the loaded path are in gradual-supply-state-paths.test.tsx.
// As FAMA-93's safety-stock-state.test.tsx.
import {
  type GradualSupplyField,
  type GradualSupplyInput,
  gradualSupplyClaimText,
} from "@erp/core/contracts/gradual-supply";
import {
  type GradualSupplyContrast,
  ma44Contrasts,
  ma44GradualSupply,
  ma44Inputs,
  withMa44,
} from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/gradual-supply/gradual-supply-form.ts";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  costlyChange,
  expectReblocked,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  mendRule,
  mendSetupCost,
  missingReason,
  open,
  panel,
  resultTable,
  rowsOf,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  type,
  usable,
} from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: GradualSupplyInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes = [
  ["annualDemand", "3601"],
  ["dailyUsage", "10.01"],
  ["carryingRate", "20.01"],
  ["setupCost", "600.01"],
  ["makeUnitCost", "3.01"],
  ["dailyOutput", "50.01"],
  ["orderCost", "10.01"],
  ["buyUnitPrice", "4.01"],
] as const satisfies readonly (readonly [GradualSupplyField, string])[];

/** The Chinese sentences a contrast's claims choose. */
const claimsOf = ({ expected }: GradualSupplyContrast) =>
  gradualSupplyClaimText("zh", expected.claims);

describe("FAMA-95 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-44");
    const head = screen.getByRole("heading", { name: zh["gs.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("gs-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读陆续供应与自制外购");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 年需要量（件）; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("annualDemand"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-44");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["gs.outOfScope"]);
    type(input("carryingRate"), "1.234");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("carryingRate"));
    type(input("carryingRate"), "");
    expectReblocked(missingReason("carryingRate"));
    type(input("carryingRate"), ma44Inputs.carryingRate);
    expectReblocked(zh["gs.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the eight trimmed inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered(() => type(input("annualDemand"), "  3600  "));
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "gradualSupply", input: ma44Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-44", '"status"', '"claims"', '"result"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["gs.stale"]);
    expect(tables().length).toBeGreaterThan(0);
    type(input(name), ma44Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-44 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma44Contrasts.highSetup.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["gs.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-95 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for D 3600.0 and r 20%, but not for Km 600.00, Km 0600 or D 03600", () => {
    const sample = keyOf(ma44Inputs);
    expect(keyOf(withMa44({ annualDemand: "3600.0" }))).not.toBe(sample);
    expect(keyOf(withMa44({ carryingRate: "20%" }))).not.toBe(sample);
    expect(keyOf(withMa44({ setupCost: "600.00" }))).toBe(sample);
    expect(keyOf(withMa44({ setupCost: "0600" }))).toBe(sample);
    expect(keyOf(withMa44({ annualDemand: "03600" }))).toBe(sample);
  });

  it.each([
    ["Km 600 → 600.00", "setupCost", "600.00"],
    ["Km 600 → 0600", "setupCost", "0600"],
    ["D 3600 → 03600", "annualDemand", "03600"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables().length).toBeGreaterThan(0);
  });

  it.each([
    ["D 3600 → 3600.0", "annualDemand", "3600.0", "gs.issue.whole"],
    ["r 20 → 20%", "carryingRate", "20%", "gs.issue.invalid"],
  ] as const)(
    "a′: %s is invalid: the panel closes, result hidden",
    async (_case, name, value, issue) => {
      await answered();
      type(input(name), value);
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(zh[issue]);
      expect(tables()).toEqual([]);
      expect(explain().title).toBe(fixReason(name));
    },
  );

  it("legal edits: Km 5,400 (b) makes buying cheaper; Km 6 (a) leaves no trade-off", async () => {
    await answered();
    expect(claims()).toEqual(claimsOf(ma44GradualSupply));
    costlyChange();
    expect(stale()).toBe(zh["gs.stale"]);
    expect(resultTable()).toEqual(rowsOf(ma44Contrasts.highSetup));
    expect(claims()).toEqual(claimsOf(ma44Contrasts.highSetup));
    mendSetupCost();
    const { lowSetup } = ma44Contrasts;
    type(input("setupCost"), lowSetup.inputs.setupCost);
    expect(stale()).toBe(zh["gs.stale"]);
    expect(claims()).toEqual(claimsOf(lowSetup));
  });

  it("legal edit: p 10 (x1) shows only the whole-set rule; ✦ out of scope until mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual([zh["gs.rule.output_not_above_usage"]]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
