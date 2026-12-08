import { describe, expect, it } from "vitest";
import { demoCostingPosting } from "../src/demo-ai-costing-posting.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  activityCostingPostingContexts as activity,
  costingPostingContexts as job,
  processCostingPostingContexts as process,
} from "./support/demo-answer-cases-costing-posting.ts";
import { recordedRun } from "./support/demo-answer-cases-costing-run.ts";

// AI-22 (D1067): a recorded run's demo answer is its preview's with one note after the disclaimer;
// a reversed run says so in that note, before any figure.
const previews = [job.ma15, process.ma8, activity.ma7];

describe("demoCostingRun", () => {
  it("keeps the disclaimer first and the preview's figures, for every source type", () => {
    for (const preview of previews) {
      const expected = demoCostingPosting(preview);
      for (const language of ["zh", "en"] as const) {
        const text = demoInterpretAnswer({ ...recordedRun(preview, false), language });
        expect(text).toMatch(language === "zh" ? /^演示解读/u : /^Demo interpretation/u);
        const rest = expected[language].text.replace(/^[^。]*。|^.*?\. /u, "");
        expect(text.endsWith(`${rest}\n\n${expected[language].principles}`)).toBe(true);
      }
    }
  });

  it("says a recorded run is posted, right after the disclaimer", () => {
    const recorded = demoInterpretAnswer({ ...recordedRun(job.ma15, false), teaching: false });
    expect(recorded).toMatch(/^演示解读：[^。]*。这次结转已入账/u);
    expect(recorded).not.toContain("已冲销");
  });

  it("explains a reversal right after the disclaimer, in both languages, teaching on or off", () => {
    const explained = {
      zh: /^演示解读：[^。]*。这次结转已冲销：原凭证已被一张借贷相反的冲销凭证抵消，成本回到结转前的科目，无需再次冲销。/u,
      en: /^Demo interpretation: [^.]*\. This posting has been reversed: an opposite journal offsets it, returning costs to their accounts; do not reverse again\. /u,
    };
    for (const preview of previews)
      for (const language of ["zh", "en"] as const)
        for (const teaching of [true, false]) {
          const text = demoInterpretAnswer({ ...recordedRun(preview, true), language, teaching });
          expect(text).toMatch(explained[language]);
        }
  });

  it("drops only the principles' reversal clause on a reversed run, which its note says", () => {
    for (const preview of previews) {
      const zh = demoInterpretAnswer(recordedRun(preview, true));
      expect(zh.endsWith("凭证借贷相等。")).toBe(true);
      const en = demoInterpretAnswer({ ...recordedRun(preview, true), language: "en" });
      expect(en.endsWith("The debits equal the credits.")).toBe(true);
    }
  });

  it("adds the principles only in teaching mode", () => {
    const run = recordedRun(process.ma8, true);
    expect(demoInterpretAnswer(run)).toContain("会计原理");
    expect(demoInterpretAnswer({ ...run, teaching: false })).not.toContain("会计原理");
  });
});
