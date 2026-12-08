import { describe, expect, it } from "vitest";
import { demoCostingPosting } from "../src/demo-ai-costing-posting.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoJournalEntry } from "../src/demo-ai-journal-entry.ts";
import {
  costingPostingContexts as cases,
  jobcostJournalContext as jobcost,
  processCostingPostingContexts as process,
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

// GL-COST-02 (D1057 §7): the process costing demo answer names the method and branches on the work
// in process line's three states; a rounding other than 0 adds one sentence that never assumes the
// work in process line exists (case 8).
describe("demoCostingPosting for process costing", () => {
  it("says the work in process increase is debited (case 1), zh and en", () => {
    const { zh, en } = demoCostingPosting(process.ma8);
    for (const figure of ["2026-11", "54480.00", "44100.00", "10380.00", "5480.00"]) {
      expect(zh.text).toContain(figure);
      expect(en.text).toContain(figure);
    }
    expect(zh.text).toContain("采用加权平均法");
    expect(zh.text).toContain("差额借记在产品");
    expect(en.text).toContain("the weighted average method");
    expect(en.text).toContain("the increase is debited");
    expect(zh.text).not.toContain("尾差");
    expect(en.text).not.toContain("rounding");
  });

  it("says the work in process decrease is credited (case 4)", () => {
    const { zh, en } = demoCostingPosting(process.wipCredited);
    expect(zh.text).toContain("采用先进先出法");
    expect(zh.text).toContain("差额贷记在产品");
    expect(en.text).toContain("the decrease is credited");
  });

  it("says there is no work in process line and explains the rounding (case 8)", () => {
    const { zh, en } = demoCostingPosting(process.noWipLine);
    expect(zh.text).toContain("凭证没有在产品行");
    expect(zh.text).toContain("相差尾差 -0.01 元");
    expect(en.text).toContain("no work in process line");
    expect(en.text).toContain("a rounding of -0.01");
    expect(zh.text).not.toMatch(/差额[借贷]记在产品/u);
  });

  it("adds the process costing principles only in teaching mode", () => {
    expect(demoInterpretAnswer(process.ma8)).toContain("分步法按生产步骤归集成本");
    expect(demoInterpretAnswer({ ...process.ma8, teaching: false })).not.toContain("会计原理");
    expect(demoInterpretAnswer({ ...process.ma8, language: "en" })).toContain(
      "process costing gathers costs",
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

describe("demoJournalEntry for a PROCCOST journal", () => {
  it("names the process costing transfer and leaves JOBCOST's sentence unchanged", () => {
    const proccost = { ...jobcost, entry: { ...jobcost.entry, module: "PROCCOST" } };
    expect(demoJournalEntry(proccost).zh.text).toContain("这是分步法成本过账生成的成本结转凭证。");
    expect(demoJournalEntry(proccost).en.text).toContain("from a process costing posting");
    expect(demoJournalEntry(jobcost).zh.text).not.toContain("分步法");
  });
});
