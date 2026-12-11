import { calculateBankReconciliation } from "@erp/core/application";
import { fa6BankReconciliation as fa6, fa6Unbalanced } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoBankReconciliation } from "../src/demo-ai-bank-reconciliation.ts";
import { noItemsBalanced } from "./support/audit-10-counterexamples.ts";

// FAMA-16 (D935) AC5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof fa6.inputs) =>
  demoBankReconciliation({ result: calculateBankReconciliation(inputs) });

describe("demoBankReconciliation", () => {
  it("quotes 62000.00 and the balanced verdict in both languages", () => {
    const { zh, en } = answer(fa6.inputs);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("62000.00");
    expect(zh.text).toContain("已平衡");
    expect(en.text).toContain("62000.00");
    expect(en.text).toContain("balanced");
  });

  // AUDIT-10 (D1159, FA6-1): balanced with no reconciling items says the two already agree.
  it("says the balances already agree when there are no reconciling items", () => {
    const { zh, en } = answer(noItemsBalanced);
    expect(zh.text).toContain(
      "本期没有未达账项，企业日记账与银行对账单余额都是 50000.00 元，本就一致，无需调节。",
    );
    expect(zh.text).not.toContain("已平衡");
    expect(en.text).toContain(
      "There are no reconciling items this period: the book and the bank both show 50000.00 yuan, so they already agree and nothing needs adjusting.",
    );
    expect(en.text).not.toContain("the statement is balanced");
  });

  it("keeps the balanced sentence when there are reconciling items", () => {
    const { zh, en } = answer(fa6.inputs);
    expect(zh.text).not.toContain("本期没有未达账项");
    expect(en.text).not.toContain("no reconciling items");
  });

  it("quotes the signed difference of the unbalanced variant", () => {
    const { zh, en } = answer(fa6Unbalanced.inputs);
    expect(zh.text).toContain("-50.00");
    expect(zh.text).toContain("未平衡");
    expect(en.text).toContain("-50.00");
    expect(en.text).toContain("unbalanced");
  });

  it("keeps the bookkeeping reminder in the principles the teaching mode adds", () => {
    const { zh, en } = answer(fa6.inputs);
    expect(zh.principles).toContain("不作记账依据");
    expect(zh.text).not.toContain("不作记账依据");
    expect(en.principles).toContain("not a basis for bookkeeping");
  });

  it("keeps only the general text for an invalid result", () => {
    const tooMany = Array.from({ length: 11 }, () => ({ memo: "x", amount: "1" }));
    const { zh } = answer({ ...fa6.inputs, depositsInTransit: tooMany });
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("62000.00");
  });
});
