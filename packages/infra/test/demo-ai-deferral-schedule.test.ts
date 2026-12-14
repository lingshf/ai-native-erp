import {
  aiInterpretLimits,
  type DeferralScheduleFacts,
  type DeferralScheduleInterpretContext,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  MAX_TOTAL,
  allPosted,
  contextOf,
  fieldsIssue,
  quarterContext,
  seededSchedules,
  widestContexts,
  widestDates,
} from "./support/deferral-schedule-contexts.ts";

// FG32-A (§10, D990): every `deferralSchedule` demo answer fits 1200 characters — by the answer's
// structure, at the widest schedule in each state, and on 500 seeded schedules the save path takes.
type Context = DeferralScheduleInterpretContext;
const modes = (["zh", "en"] as const).flatMap((language) =>
  [true, false].map((teaching) => ({ language, teaching })),
);
const answersOf = (context: Context) =>
  modes.map((mode) => demoInterpretAnswer({ ...context, ...mode }));
const SEED = 3201;

/** Every slot the answer prints at its widest text: amounts at MAX, 3-digit counts, long dates. */
function structurallyWidest(nextPeriod: string | null, postedCount: number): Context {
  const widest = contextOf(widestDates(), allPosted());
  const counts = { periodCount: 999, postedCount, reversedCount: 999, zeroCount: 999 };
  const amounts = Object.fromEntries(
    ["totalMinor", "postedMinor", "remainingMinor", "firstAmountMinor", "lastAmountMinor"].map(
      (key) => [key, MAX_TOTAL],
    ),
  );
  const schedule = { ...widest.schedule, ...counts, ...amounts, nextPeriod };
  return { ...widest, schedule: schedule as DeferralScheduleFacts };
}

describe("deferralSchedule demo answers fit the interpret answer limit (D990)", () => {
  it("bounds the answer by its structure: every slot at its widest text", () => {
    const states = [
      structurallyWidest("9999-12", 0),
      structurallyWidest("9999-12", 999),
      structurallyWidest(null, 999),
    ];
    for (const context of states)
      for (const text of answersOf(context))
        expect(text.length, text).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("fits at the widest schedule the save path takes, in each state", () => {
    expect(fieldsIssue(widestDates())).toBeNull();
    for (const context of widestContexts()) {
      expect(context.schedule?.periodCount).toBe(120);
      for (const text of answersOf(context)) {
        expect(text.length, text).toBeLessThanOrEqual(aiInterpretLimits.answer);
        expect(text).toContain("90071992547409.91");
      }
    }
  });

  it("fits on 500 seeded schedules the save path takes (rule 36)", () => {
    const samples = seededSchedules(SEED, 500);
    expect(samples).toHaveLength(500);
    const states = new Set<string>();
    for (const { index, dates, context } of samples) {
      const sample = `seed ${SEED} #${index} ${JSON.stringify(context)}`;
      expect(fieldsIssue(dates), sample).toBeNull();
      states.add(
        context.schedule?.nextPeriod === null
          ? "done"
          : String(context.schedule?.postedCount === 0),
      );
      for (const text of answersOf(context))
        expect(text.length, sample).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
    expect(states).toEqual(new Set(["done", "true", "false"]));
  });
});

describe("deferralSchedule demo answer wording (§10)", () => {
  const answer = (context: Context, language: "zh" | "en", teaching = false) =>
    demoInterpretAnswer({ ...context, language, teaching });
  const started = { posted: 1, reposted: 0, pendingReversal: false };

  it("says kind, method, counts, amounts and the progress, in that order", () => {
    const text = answer(quarterContext(started), "en");
    const order = [
      "prepaid expense",
      "monthly-even",
      "1 period(s) posted",
      "Total 1200.00",
      "2026-02",
    ];
    const positions = order.map((phrase) => text.indexOf(phrase));
    expect(positions.every((at) => at >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(text).toContain("posted 400.00, remaining 800.00");
  });

  it("claims only the state the progress allows, in both languages", () => {
    const states = [
      [quarterContext(), "No period is posted yet", "尚无期间过账"],
      [
        quarterContext(started),
        "under way; the next period to post is 2026-02",
        "下一个待过账期间为 2026-02",
      ],
      [quarterContext(allPosted()), "fully amortized", "本计划已摊完"],
    ] as const;
    for (const [context, en, zh] of states) {
      expect(answer(context, "en")).toContain(en);
      expect(answer(context, "zh")).toContain(zh);
    }
  });

  it("says a finished schedule with a zero period needs no more posting, not that all are posted", () => {
    // §5 用例 4: 0.01 daily over 2026-01-31..2026-02-01; January posted, February is zero.
    const finished = quarterContext(started, {
      method: "daily",
      totalMinor: 1,
      startDate: "2026-01-31",
      endDate: "2026-02-01",
    });
    expect(finished.schedule).toMatchObject({ zeroCount: 1, postedCount: 1, nextPeriod: null });
    expect(answer(finished, "zh")).toContain("无需再过账，本计划已摊完。");
    expect(answer(finished, "en")).toContain(
      "Nothing is left to post: the schedule is fully amortized.",
    );
    for (const language of ["zh", "en"] as const)
      expect(answer(finished, language)).not.toMatch(/所有期间|Every period/u);
  });

  it("teaches the other method in words only, and only in teaching mode", () => {
    const daily = quarterContext(started, { method: "daily" });
    expect(answer(daily, "en")).not.toContain("Accounting principles");
    expect(answer(daily, "en", true)).toContain("split monthly-even instead");
    expect(answer(quarterContext(), "zh", true)).toContain("若改按日摊");
    const amounts = answer(daily, "en", true).match(/\d+\.\d{2}/gu) ?? [];
    expect(amounts.every((amount) => answer(daily, "en").includes(amount))).toBe(true);
  });
});
