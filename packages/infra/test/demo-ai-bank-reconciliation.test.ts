import { calculateBankReconciliation } from "@erp/core/application";
import { fa6BankReconciliation as fa6, fa6Unbalanced } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoBankReconciliation } from "../src/demo-ai-bank-reconciliation.ts";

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
