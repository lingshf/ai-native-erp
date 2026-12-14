// FG32-A (D1197) AC1: the §5 split — hand-computed cases 1–7, and over 500 seeded random ranges
// where the parts sum to the total, each part is within one cent of its exact share, and a tied
// remainder goes to the earlier period. §9 (rule 30): each `scheduleStatus` sentence with a counter-example.
import { describe, expect, it } from "vitest";
import type {
  StoredDeferralPosting,
  StoredDeferralSchedule,
} from "../src/application/deferral-schedule-repository.ts";
import {
  deferralScheduleClaimsInstruction,
  deferralScheduleState,
} from "../src/application/ai-interpret-scopes/deferral-schedule-instructions.ts";
import { scheduleStatus } from "../src/application/deferral-schedule-status.ts";
import {
  deferralMonthCount,
  largestRemainder,
  periodEndDate,
  splitDeferral,
} from "../src/application/deferral-split.ts";
import { seededGenerator } from "./support/seeded-generator.ts";

const MAX = Number.MAX_SAFE_INTEGER;
const amounts = (...args: Parameters<typeof splitDeferral>) =>
  splitDeferral(...args).map((slot) => slot.amountMinor);

describe("§5 split cases", () => {
  it("case 1: the leftover cent goes to the earlier month", () => {
    expect(amounts(100_000, "monthly", "2026-01-01", "2026-03-31")).toEqual([
      33_334, 33_333, 33_333,
    ]);
  });

  it("cases 2a and 2b: the same total even by month and by ACT days", () => {
    expect(amounts(100_000, "monthly", "2026-01-15", "2026-04-14")).toEqual([
      25_000, 25_000, 25_000, 25_000,
    ]);
    const daily = splitDeferral(100_000, "daily", "2026-01-15", "2026-04-14");
    expect(daily.map((slot) => slot.days)).toEqual([17, 28, 31, 14]);
    expect(daily.map((slot) => slot.amountMinor)).toEqual([18_889, 31_111, 34_444, 15_556]);
  });

  it("case 3a: thirteen months, nine at 923.08 then four at 923.07", () => {
    const parts = amounts(1_200_000, "monthly", "2026-02-10", "2027-02-09");
    expect(parts).toEqual([...Array(9).fill(92_308), ...Array(4).fill(92_307)]);
  });

  it("case 3b: daily over 365 days", () => {
    const slots = splitDeferral(1_200_000, "daily", "2026-02-10", "2027-02-09");
    const byDays = (days: number) => slots.filter((slot) => slot.days === days);
    expect(slots[0]).toMatchObject({ period: "2026-02", days: 19, amountMinor: 62_465 });
    expect(slots.at(-1)).toMatchObject({ period: "2027-02", days: 9, amountMinor: 29_589 });
    expect(new Set(byDays(31).map((slot) => slot.amountMinor))).toEqual(new Set([101_918]));
    expect(new Set(byDays(30).map((slot) => slot.amountMinor))).toEqual(new Set([98_630]));
  });

  it("case 4: a tie gives the cent to the earlier month and leaves a zero period", () => {
    expect(amounts(1, "daily", "2026-01-31", "2026-02-01")).toEqual([1, 0]);
  });

  it("case 5: a leap year's February takes 29 days", () => {
    const slots = splitDeferral(36_600, "daily", "2028-01-01", "2028-12-31");
    expect(slots.map((slot) => slot.amountMinor)).toEqual(slots.map((slot) => slot.days * 100));
    expect(slots[1]).toMatchObject({ period: "2028-02", amountMinor: 2_900 });
  });

  it("case 6: the largest total over 120 months stays exact", () => {
    const parts = amounts(MAX, "daily", "2026-01-01", "2035-12-31");
    expect(parts).toHaveLength(120);
    expect(parts.reduce((acc, part) => acc + BigInt(part), 0n)).toBe(BigInt(MAX));
    expect(parts[0]).toBe(76_457_605_941_120);
    expect(parts.at(-1)).toBe(76_457_605_941_120);
  });

  it("case 7: 2026-01-01 … 2036-01-01 touches 121 months", () => {
    expect(deferralMonthCount("2026-01-01", "2036-01-01")).toBe(121);
  });

  it("dates each period on its month's last day", () => {
    expect(["2026-02", "2028-02", "2026-12"].map(periodEndDate)).toEqual([
      "2026-02-28",
      "2028-02-29",
      "2026-12-31",
    ]);
  });
});

describe("§5 split over seeded random ranges", () => {
  it("sums to the total, stays within a cent of each share and breaks ties early", () => {
    const next = seededGenerator(32);
    for (let run = 0; run < 600; run += 1) {
      const total = 1n + next(10n ** (1n + next(15n)));
      const weights = Array.from({ length: Number(1n + next(120n)) }, () => 1n + next(31n));
      const parts = largestRemainder(total, weights);
      const sum = weights.reduce((acc, weight) => acc + weight, 0n);
      expect(parts.reduce((acc, part) => acc + part, 0n)).toBe(total);
      parts.forEach((part, index) => {
        const exact = total * (weights[index] ?? 0n);
        expect(part * sum - exact).toBeGreaterThan(-sum);
        expect(part * sum - exact).toBeLessThan(sum);
      });
      expectEarlierWinsTies(total, weights, parts, sum);
    }
  });
});

describe("§9 scheduleStatus judges each sentence once (rule 30)", () => {
  const lines = ["2026-01", "2026-02", "2026-03"].map((period, index) => ({
    seq: index + 1,
    period,
    weight: 1,
    amountMinor: 40_000,
  }));
  const posting = (period: string, reversed = false) =>
    ({ period, reversal: reversed ? { period } : null }) as unknown as StoredDeferralPosting;
  /** Only the fields `scheduleStatus` reads: the lines, the postings and the total. */
  const statusOf = (postings: StoredDeferralPosting[], open: string[]) =>
    scheduleStatus(
      { lines, postings, totalMinor: 120_000 } as unknown as StoredDeferralSchedule,
      new Map(open.map((period) => [period, "open" as const])),
    );

  it("is fully amortized only when every period with an amount stands posted", () => {
    const all = ["2026-01", "2026-02", "2026-03"];
    expect(
      statusOf(
        all.map((period) => posting(period)),
        all,
      ),
    ).toMatchObject({
      finished: true,
      nextPeriod: null,
      remainingMinor: 0,
    });
    const reversedLast = [posting("2026-01"), posting("2026-02"), posting("2026-03", true)];
    expect(statusOf(reversedLast, all)).toMatchObject({ finished: false, nextPeriod: "2026-03" });
  });

  it("names the earliest unposted period next, even when an earlier one was reversed", () => {
    const open = ["2026-01", "2026-02"];
    expect(statusOf([posting("2026-01")], open).nextPeriod).toBe("2026-02");
    const reversedFirst = [posting("2026-01", true), posting("2026-02")];
    expect(statusOf(reversedFirst, open).nextPeriod).toBe("2026-01");
  });

  it("says a period is not open only when the period exists and is not open", () => {
    const closed = scheduleStatus(
      { lines, postings: [], totalMinor: 120_000 } as unknown as StoredDeferralSchedule,
      new Map([["2026-01", "closed" as const]]),
    );
    expect(closed.lines.map((line) => line.state)).toEqual(["periodNotOpen", "notDue", "notDue"]);
    const open = statusOf([], ["2026-01"]).lines.map((line) => line.state);
    expect(open).toEqual(["toPost", "notDue", "notDue"]);
  });
});

describe("§10 the ✦ claim for a finished schedule", () => {
  it("says nothing is left to post, not that every period is posted, when one is zero", () => {
    // §5 用例 4: January posted, February is zero, so nothing is next.
    const finished = {
      kind: "prepaid",
      method: "daily",
      startDate: "2026-01-31",
      endDate: "2026-02-01",
      periodCount: 2,
      postedCount: 1,
      reversedCount: 0,
      zeroCount: 1,
      nextPeriod: null,
      totalMinor: 1,
      postedMinor: 1,
      remainingMinor: 0,
      firstAmountMinor: 1,
      lastAmountMinor: 0,
    } as const;
    const state = deferralScheduleState(finished);
    expect(state).toBe("done");
    const claim = deferralScheduleClaimsInstruction(finished, state);
    expect(claim).toContain("Nothing is left to post: the schedule is fully amortized.");
    expect(claim).not.toContain("Every period");
  });
});

/** Equal remainders never leave an earlier part floored while a later one was rounded up. */
function expectEarlierWinsTies(total: bigint, weights: bigint[], parts: bigint[], sum: bigint) {
  const rest = weights.map((weight) => (total * weight) % sum);
  const bumped = parts.map((part, index) => part !== (total * (weights[index] ?? 0n)) / sum);
  for (let later = 1; later < parts.length; later += 1)
    for (let earlier = 0; earlier < later; earlier += 1)
      if (rest[earlier] === rest[later] && bumped[later]) expect(bumped[earlier]).toBe(true);
}
