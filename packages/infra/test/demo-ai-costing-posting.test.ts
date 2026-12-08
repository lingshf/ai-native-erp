import { describe, expect, it } from "vitest";
import { demoCostingPosting } from "../src/demo-ai-costing-posting.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoJournalEntry } from "../src/demo-ai-journal-entry.ts";
import {
  costingPostingContexts as cases,
  jobcostJournalContext as jobcost,
} from "./support/demo-answer-cases-costing-posting.ts";

// GL-COST-01 (D1051): the demo answer quotes the context's own figures in both languages and
// branches on `differenceEffect`; the journalEntry demo names a JOBCOST journal.
describe("demoCostingPosting", () => {
  it("quotes MA-15's totals and the under-applied difference, zh and en", () => {
    const { zh, en } = demoCostingPosting(cases.ma15);
    for (const text of [zh.text, en.text])
      for (const figure of ["2026-11", "80000.00", "42000.00", "2000.00", "102000.00"])
        expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("少分配 2000.00 元一并借记销售成本");
    expect(en.text).toContain("under-applied 2000.00 is debited");
  });

  it("says an over-applied difference reduces cost of goods sold (case 2)", () => {
    const { zh, en } = demoCostingPosting(cases.overApplied);
    expect(zh.text).toContain("多分配 60.00 元冲减销售成本");
    expect(en.text).toContain("over-applied 60.00 reduces cost of goods sold");
    expect(zh.text).not.toContain("少分配");
  });

  it("says nothing is adjusted when the difference is zero", () => {
    const { zh, en } = demoCostingPosting(cases.zero);
    expect(zh.text).toContain("销售成本不调整");
    expect(en.text).toContain("does not adjust cost of goods sold");
    expect(zh.text).not.toMatch(/少分配|多分配/u);
  });

  it("adds the principles only in teaching mode", () => {
    expect(demoInterpretAnswer(cases.ma15)).toContain("会计原理");
    expect(demoInterpretAnswer({ ...cases.ma15, teaching: false })).not.toContain("会计原理");
    expect(demoInterpretAnswer({ ...cases.ma15, language: "en" })).toContain(
      "Accounting principles",
    );
  });
});

describe("demoJournalEntry for a JOBCOST journal", () => {
  it("names the cost transfer only when the module is JOBCOST", () => {
    const other = { ...jobcost, entry: { ...jobcost.entry, module: null } };
    expect(demoJournalEntry(jobcost).zh.text).toContain("这是成本过账生成的成本结转凭证。");
    expect(demoJournalEntry(jobcost).en.text).toContain("cost transfer journal");
    expect(demoJournalEntry(other).zh.text).not.toContain("成本结转");
    expect(demoJournalEntry(other).en.text).not.toContain("cost transfer");
  });
});
