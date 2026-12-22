// FAMA-82 (D1321): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — the principal market, each of the six
// amounts, loading FA-40 — while nothing else does (the business key: the company, the principal
// market and each amount's validity and normalised value). Also a′'s cases and the two legal
// edits (case a, then case c). The rule with the panel open, row i and the loaded path are in
// fair-value-measurement-state-paths.test.tsx.
import type {
  FairValueMeasurementField,
  FairValueMeasurementInput,
} from "@erp/core/contracts/fair-value-measurement";
import { fa40Contrasts, fa40Inputs, withFa40 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/fair-value-measurement/fair-value-measurement-form.ts";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
import {
  answered,
  chooseNone,
  choosePrincipalA,
  cheaperA,
  claims,
  collapse,
  comparison,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalPrice,
  input,
  issueOf,
  measurement,
  measurementOf,
  missingReason,
  open,
  panel,
  principalMeasurement,
  rules,
  sampleButton,
  sampleComparison,
  sentBodies,
  stale,
  tieMarkets,
  type,
  usable,
} from "./fair-value-measurement-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: FairValueMeasurementInput) => businessKey("A", input, fieldCodes(input));

/** The principal market and each amount with another valid value: the answer becomes stale. */
const changes: [FairValueMeasurementField, string][] = [
  ["principalMarket", "B"],
  ["priceA", "26.01"],
  ["transactionCostA", "3.01"],
  ["transportCostA", "2.01"],
  ["priceB", "25.01"],
  ["transactionCostB", "1.01"],
  ["transportCostB", "2.01"],
];

describe("FAMA-82 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-40");
    const heading = screen.getByRole("heading", { name: zh["fvm.results"], level: 3 });
    expect(heading.id).toBe("fvm-results");
    expect(heading.parentElement?.classList.contains("fvm-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读公允价值计量");
    expect(explain().hasAttribute("disabled")).toBe(false);
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 市场 A 的价格; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("priceA"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-40");
    expect(explain().title).toBe("");
    tieMarkets();
    expectReblocked(zh["fvm.outOfScope"]);
    type(input("priceB"), "2元");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("priceB"));
    type(input("priceB"), "");
    expectReblocked(missingReason("priceB"));
    type(input("priceB"), fa40Inputs.priceB);
    expectReblocked(zh["fvm.outOfScope"]);
    choosePrincipalA();
    expect(usable()).toBe(true);
  });

  it("sends exactly the seven inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "fairValueMeasurement", input: fa40Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-40", '"status"', '"claims"', '"result"', '"fairValue"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["fvm.stale"]);
    type(input(name), fa40Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-40 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa40Contrasts.principalA.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["fvm.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-82 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for PA 26 → 26.001 (now invalid) but not for 26.0, 026 or 26.00", () => {
    const pa26 = keyOf(withFa40({ priceA: "26" }));
    expect(keyOf(withFa40({ priceA: "26.001" }))).not.toBe(pa26);
    expect(keyOf(withFa40({ priceA: "26.0" }))).toBe(pa26);
    expect(keyOf(withFa40({ priceA: "026" }))).toBe(pa26);
    expect(keyOf(fa40Inputs)).toBe(pa26);
    expect(keyOf(withFa40({ principalMarket: "A" }))).not.toBe(pa26);
  });

  it.each([
    ["PA 26 → 26.0", "26.0"],
    ["PA 26 → 026", "026"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered(() => type(input("priceA"), "26"));
    type(input("priceA"), to);
    expect(stale()).toBe("");
    expect(comparison()).toEqual(sampleComparison);
  });

  it("a′: PA 26 → 26.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("priceA"), "26"));
    fractionalPrice();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("priceA")).toBe(zh["fvm.issue.invalid"]);
    expect(comparison()).toEqual([]);
    expect(explain().title).toBe(fixReason("priceA"));
  });

  it("legal edits: market A as principal (a) measures at 24.00; back with TA 1 (c) is mostAdvantageous", async () => {
    await answered();
    choosePrincipalA();
    expect(stale()).toBe(zh["fvm.stale"]);
    expect(measurement()).toEqual(principalMeasurement);
    expect(claims()).toEqual([
      "市场 A 是主要市场，按其价格 26.00 减运输费用 2.00 计量，公允价值 24.00；市场 B 的净额 22.00 虽高于本市场的 21.00，有主要市场时仍用主要市场。",
    ]);
    chooseNone();
    cheaperA();
    expect(stale()).toBe(zh["fvm.stale"]);
    expect(measurement()).toEqual(measurementOf("A", "mostAdvantageous", "24.00"));
    expect(claims()).toEqual([
      "没有主要市场，市场 A 扣除交易费用和运输费用后的净额 23.00 高于市场 B 的 22.00，是最有利市场；公允价值为其价格 26.00 减运输费用 2.00，即 24.00，不低于市场 B 的 23.00。",
    ]);
  });
});
