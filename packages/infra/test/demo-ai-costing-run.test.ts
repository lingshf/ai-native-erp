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

  it("says a recorded run is posted and a reversed run is reversed, right after the disclaimer", () => {
    const recorded = demoInterpretAnswer({ ...recordedRun(job.ma15, false), teaching: false });
    expect(recorded).toMatch(/^演示解读：[^。]*。这次结转已入账/u);
    expect(recorded).not.toContain("已冲销");
    const reversed = demoInterpretAnswer({ ...recordedRun(job.ma15, true), teaching: false });
    expect(reversed).toMatch(/^演示解读：[^。]*。这次结转已冲销：/u);
    expect(reversed).toContain("无需再次冲销");
    const en = demoInterpretAnswer({ ...recordedRun(job.ma15, true), language: "en" });
    expect(en).toMatch(/^Demo interpretation: [^.]*\. This posting has been reversed\. /u);
  });

  it("adds the principles only in teaching mode", () => {
    const run = recordedRun(process.ma8, true);
    expect(demoInterpretAnswer(run)).toContain("会计原理");
    expect(demoInterpretAnswer({ ...run, teaching: false })).not.toContain("会计原理");
  });
});
