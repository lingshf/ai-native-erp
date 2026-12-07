import type { JournalEntryContext } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoJournalEntry } from "../src/demo-ai-journal-entry.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// AI-14 (D981) AC 6: the FA-1 A2 depreciation journal as its context, field for field.
const a2 = (teaching: boolean, language: "zh" | "en" = "zh"): JournalEntryContext => ({
  scope: "journalEntry",
  teaching,
  language,
  currency: "CNY",
  entry: {
    date: "2026-01-31",
    kind: "adjusting",
    role: "normal",
    module: null,
    debit: "200.00",
    credit: "200.00",
    lineCount: 2,
  },
  accounts: [
    {
      code: "1610",
      name: "累计折旧 / Accumulated depreciation",
      category: "ASSET",
      normalSide: "CREDIT",
      contraOf: "1600",
      debit: "0.00",
      credit: "200.00",
    },
    {
      code: "5300",
      name: "管理费用 / Administrative expense",
      category: "EXPENSE",
      normalSide: "DEBIT",
      contraOf: null,
      debit: "200.00",
      credit: "0.00",
    },
  ],
  omittedAccounts: 0,
  chain: [],
  chainTotal: 0,
  hasBusinessEvent: false,
});

describe("demoJournalEntry", () => {
  it("summarises the A2 journal and quotes 200.00, 1610 and 5300 in both languages", () => {
    const { zh, en } = demoJournalEntry(a2(false));
    for (const { text } of [zh, en])
      for (const figure of ["200.00", "1610", "5300"]) expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toMatch(/这张凭证记录了.*，借贷各 200\.00。/u);
    expect(zh.text).toContain("贷记 1610 累计折旧 200.00");
    expect(zh.text).toContain("借记 5300 管理费用 200.00");
    expect(en.text).toContain("credit 1610 Accumulated depreciation 200.00");
    expect(en.text).not.toContain("累计折旧");
  });

  it("explains the contra side and the adjusting kind only in teaching mode", () => {
    const taught = demoInterpretAnswer(a2(true));
    expect(taught).toContain("会计原理");
    expect(taught).toContain("累计折旧增加记贷方");
    expect(taught).toContain("期末调整分录");
    expect(taught).not.toContain("冲销原凭证");
    expect(demoInterpretAnswer(a2(true, "en"))).toContain("period-end adjusting entry");
    const plain = demoInterpretAnswer(a2(false));
    expect(plain).not.toContain("会计原理");
    expect(plain).not.toContain("期末调整分录");
  });

  it("says the reversal undoes the original and names the omitted accounts", () => {
    const context = { ...a2(true), omittedAccounts: 5 };
    const reversal = {
      ...context,
      entry: { ...context.entry, kind: "normal" as const, role: "reversal" as const },
    };
    const taught = demoInterpretAnswer(reversal);
    expect(taught).toContain("冲销原凭证");
    expect(taught).toContain("另有 5 个科目未列出");
    expect(taught).not.toContain("期末调整分录");
    expect(demoInterpretAnswer({ ...reversal, language: "en" })).toContain(
      "Another 5 accounts are not listed",
    );
  });

  it("lists a reversal's own incoming link without calling it a later correction", () => {
    const reversal = {
      ...a2(false),
      entry: { ...a2(false).entry, kind: "normal" as const, role: "reversal" as const },
      chain: [{ operation: "reverse" as const, date: "2026-01-20" }],
      chainTotal: 1,
    };
    const { zh, en } = demoJournalEntry(reversal);
    expect(zh.text).toContain("凭证链共 1 条。");
    expect(en.text).toContain("Its correction chain has 1 link.");
    for (const text of [zh.text, en.text]) expect(text).not.toMatch(/之后|afterwards/u);
    expect(demoJournalEntry(a2(false)).zh.text).not.toContain("凭证链");
  });

  it("quotes the two largest accounts, larger first", () => {
    const [cash, rent] = [
      {
        ...a2(false).accounts[1],
        code: "1000",
        name: "现金 / Cash",
        debit: "0.00",
        credit: "900.00",
      },
      { ...a2(false).accounts[1], code: "5000", name: "租金 / Rent", debit: "900.00" },
    ];
    const small = { ...a2(false).accounts[1], code: "5100", debit: "1.00" };
    const { zh } = demoJournalEntry({ ...a2(false), accounts: [cash, rent, small] });
    expect(zh.text).toContain("贷记 1000 现金 900.00，借记 5000 租金 900.00");
    expect(zh.text).not.toContain("5100");
  });
});
