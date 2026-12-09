import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { ledgerAccountContexts } from "./support/demo-answer-cases-ledger-account.ts";

// AI-25 (D1088) AC5, AC6: opening and closing, then totals and row count, then the excerpt's
// limit; never a whole-month claim from the excerpt, and no invented rows for an empty snapshot.
const { sample, empty, widest } = ledgerAccountContexts;
const forbidden = { zh: ["都是", "全部", "只有"], en: [/\ball\b/iu, /\bevery/iu, /\bonly\b/iu] };

function positions(text: string, parts: readonly string[]) {
  return parts.map((part) => {
    const at = text.indexOf(part);
    expect(at, part).toBeGreaterThanOrEqual(0);
    return at;
  });
}

describe("demoLedgerAccount", () => {
  it("AC6: opening/closing → totals and rows → the first-3-rows note, zh", () => {
    const text = demoInterpretAnswer(sample);
    expect(text).toMatch(/^演示解读/u);
    const order = positions(text, [
      "2026年1月",
      "期初余额 0.00",
      "期末余额 600.00",
      "借方合计 1000.00",
      "贷方合计 400.00",
      "共 5 行",
      "1月2日 借方 1000.00，贷方 0.00，余额 1000.00",
      "摘录只是前 3 行",
    ]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("AC6: the same order in en", () => {
    const text = demoInterpretAnswer({ ...sample, language: "en" });
    expect(text).toMatch(/^Demo interpretation/u);
    const order = positions(text, [
      "Jan 2026",
      "opening balance 0.00",
      "closing balance 600.00",
      "Debits total 1000.00",
      "credits 400.00",
      "over 5 rows",
      "Jan 2 Dr 1000.00, Cr 0.00, balance 1000.00",
      "just the first 3 rows",
    ]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("AC6: never says all, every or only, in either language, teaching on or off", () => {
    for (const context of [sample, empty, widest])
      for (const teaching of [true, false]) {
        const zh = demoInterpretAnswer({ ...context, teaching });
        for (const word of forbidden.zh) expect(zh).not.toContain(word);
        const en = demoInterpretAnswer({ ...context, teaching, language: "en" });
        for (const word of forbidden.en) expect(en).not.toMatch(word);
      }
  });

  it("AC5: an empty snapshot says so and lists no rows", () => {
    const zh = demoInterpretAnswer(empty);
    expect(zh).toContain("共 0 行");
    expect(zh).toContain("这个快照没有明细行，摘录为空。");
    expect(zh).not.toContain("摘录：");
    const en = demoInterpretAnswer({ ...empty, language: "en" });
    expect(en).toContain("This snapshot has no rows, so the excerpt is empty.");
    expect(en).not.toContain("Excerpt:");
  });

  it("says when a dimension filter is on, never naming it", () => {
    expect(demoInterpretAnswer(widest)).toContain("（按维度筛选后）");
    expect(demoInterpretAnswer({ ...widest, language: "en" })).toContain("(dimension filter on)");
    expect(demoInterpretAnswer(sample)).not.toContain("维度");
  });

  it("adds the principles only in teaching mode", () => {
    expect(demoInterpretAnswer(sample)).toContain("会计原理");
    expect(demoInterpretAnswer({ ...sample, teaching: false })).not.toContain("会计原理");
  });

  it("explains the page's signed balance, never a reversed formula by category", () => {
    const zh = demoInterpretAnswer(widest);
    expect(zh).toContain("一律带符号按“期初 + 借方 − 贷方”计算，所以负数就是贷方余额");
    for (const word of ["相反", "余额表"]) expect(zh).not.toContain(word);
    const en = demoInterpretAnswer({ ...widest, language: "en" });
    expect(en).toContain("opening + debits − credits, whatever the account's normal side");
    for (const word of [/reverse/iu, /trial balance/iu]) expect(en).not.toMatch(word);
  });
});
