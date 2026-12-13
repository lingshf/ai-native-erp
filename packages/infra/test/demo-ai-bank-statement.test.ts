import { aiInterpretLimits, type BankStatementInterpretContext } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  contextOf,
  seededStatementSummaries,
  statementContext,
  summaryIssue,
  widestStatementContext,
  widestStatementSummary,
} from "./support/bank-statement-contexts.ts";

// FG26-C (§10, D990): every `bankStatement` demo answer fits 1200 characters — by the answer's
// structure, at the widest context the reader can build, and on 500 seeded in-range statements.
type Context = BankStatementInterpretContext;
const modes = (["zh", "en"] as const).flatMap((language) =>
  [true, false].map((teaching) => ({ language, teaching })),
);
const answersOf = (context: Context) =>
  modes.map((mode) => demoInterpretAnswer({ ...context, ...mode }));
const SEED = 2610;
const WIDEST_AMOUNT = "-90071992547409.91";
const WIDEST_COUNT = 2000;

/** Every amount at its widest text and every count at 2,000, in each of the three states. */
function structurallyWidest(difference: string, unmatched: number): Context {
  const context = widestStatementContext();
  const figures = Object.fromEntries(
    Object.keys(context.figures).map((key) => [key, WIDEST_AMOUNT]),
  ) as Context["figures"];
  const matchedBy = Object.fromEntries(
    Object.keys(context.counts.matchedBy).map((rule) => [rule, WIDEST_COUNT]),
  ) as Context["counts"]["matchedBy"];
  const counts = { lines: WIDEST_COUNT, ambiguous: WIDEST_COUNT, contended: WIDEST_COUNT };
  return {
    ...context,
    counts: { ...counts, unmatched, invalidated: WIDEST_COUNT, matchedBy },
    figures: { ...figures, difference },
  };
}

describe("bankStatement demo answers fit the interpret answer limit (D990)", () => {
  it("bounds the answer by its structure: every slot at its widest text", () => {
    const states = [
      structurallyWidest(WIDEST_AMOUNT, WIDEST_COUNT),
      structurallyWidest("0.00", WIDEST_COUNT),
      structurallyWidest("0.00", 0),
    ];
    for (const context of states)
      for (const text of answersOf(context))
        expect(text.length, text).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("fits at the widest reachable context: 2,000 lines and every total at ±MAX", () => {
    const summary = widestStatementSummary();
    expect(summaryIssue(summary), JSON.stringify(contextOf(summary))).toBeNull();
    for (const text of answersOf(contextOf(summary))) {
      expect(text.length, text).toBeLessThanOrEqual(aiInterpretLimits.answer);
      expect(text).toContain("90071992547409.91");
    }
  });

  it("rejects samples the save path would never produce", () => {
    const widest = widestStatementSummary();
    const off = (figures: Partial<typeof widest.figures>) =>
      summaryIssue({ ...widest, figures: { ...widest.figures, ...figures } });
    expect(off({ difference: 0n })).toBe("difference ≠ the identity");
    expect(off({ closing: 0n })).toBe("balance_mismatch");
    expect(summaryIssue({ ...widest, status: "voided" })).toMatch(/^voided/u);
    const counts = { ...widest.counts, unmatched: 1999 };
    expect(summaryIssue({ ...widest, counts })).toBe("matched + unmatched ≠ lines");
  });

  it("fits on 500 seeded statements the save path accepts (rule 36)", () => {
    const samples = seededStatementSummaries(SEED, 500);
    expect(samples).toHaveLength(500);
    for (const { index, summary } of samples) {
      const context = contextOf(summary);
      const sample = `seed ${SEED} #${index} ${JSON.stringify(context)}`;
      expect(summaryIssue(summary), sample).toBeNull();
      for (const text of answersOf(context))
        expect(text.length, sample).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
  });
});

describe("bankStatement demo answer wording (§10)", () => {
  const en = (context: Context, teaching = false) =>
    demoInterpretAnswer({ ...context, language: "en", teaching });

  it("says status, counts, balances, the identity and the state, in that order", () => {
    const text = en(statementContext({}, { closing: 5_000n, bEnd: 4_000n, difference: 1_000n }));
    const order = ["is open", "3 line(s)", "Opening balance", "Reconciliation:", "not zero"];
    const positions = order.map((phrase) => text.indexOf(phrase));
    expect(positions.every((at) => at >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(text).toContain("The difference is 10.00, not zero");
  });

  it("claims only the state the figures allow", () => {
    expect(en(statementContext())).toContain("but 3 line(s) are still unmatched");
    const balanced = en(statementContext({ counts: { unmatched: 0 } }));
    expect(balanced).toContain("the statement is reconciled");
    expect(balanced).not.toContain("unmatched.");
  });

  it("says lost matches on a completed statement, and teaches the identity only in teaching", () => {
    const context = statementContext({ status: "completed", counts: { invalidated: 2 } });
    expect(en(context)).toContain("completed, and 2 line(s) have lost their match");
    expect(en(context)).not.toContain("Accounting principles");
    expect(en(context, true)).toContain("B_end − T_out + T_ahead = closing balance");
  });
});
