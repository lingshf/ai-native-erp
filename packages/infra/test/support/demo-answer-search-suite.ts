// AUDIT-13 (D1165, D1170): the search tests' shared assembly. The length guard's case table gives
// each registered scope its starts; each search file runs its own scopes through it.
import { type AiInterpretContext, aiInterpretLimits } from "@erp/core/application";
import { aiInterpretResultSchema } from "@erp/core/contracts/ai-interpret";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import { demoAnswerCases } from "./demo-answer-cases.ts";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import {
  answerModes,
  defaultSearchOptions,
  modeName,
  type SearchEntry,
  type SearchStart,
  searchCases,
} from "./demo-answer-search.ts";

export const inputsKey = (context: AiInterpretContext) =>
  (["inputs", "input"] as const).find((key) => key in context);

/** The entry's starts: each distinct `inputs` of its scope in the case table, first name kept. */
export function startsOf(
  entry: SearchEntry,
  cases: readonly AnswerCase[] = demoAnswerCases,
): SearchStart[] {
  const seen = new Set<string>();
  return cases.flatMap(({ name, context }) => {
    const inputs = (context as unknown as Record<string, unknown>)[entry.key];
    const key = JSON.stringify(inputs);
    if (context.scope !== entry.scope || inputs === undefined || seen.has(key)) return [];
    seen.add(key);
    return [{ name, inputs }];
  });
}

// Each file's budget is 15 s on CI (D1170); this only keeps one slow scope on a busy machine
// from failing on vitest's per-test default.
const scopeTimeout = 60_000;

/** The longest answer, per mode, of every case the search finds for `entry`; each within limit. */
function searchedLongest(entry: SearchEntry): number[] {
  const most = answerModes.map(() => 0);
  for (const { name, context } of searchCases(entry, startsOf(entry))) {
    const reproduce = `${name}, seed ${defaultSearchOptions.seed}: ${JSON.stringify(context)}`;
    answerModes.forEach((mode, at) => {
      const text = demoInterpretAnswer({ ...context, ...mode });
      most[at] = Math.max(most[at] ?? 0, text.length);
      expect(text.length, `${modeName(mode)} ${text.length}; ${reproduce}`).toBeLessThanOrEqual(
        aiInterpretLimits.answer,
      );
      expect(aiInterpretResultSchema.safeParse({ status: "answer", text }).success).toBe(true);
    });
  }
  return most;
}

/** One test per entry, then a table of each scope's longest searched answer per mode. */
export function describeSearchedScopes(entries: readonly SearchEntry[]) {
  const longest = new Map<string, number[]>();
  describe("the claim-preserving search keeps every demo answer within the limit", () => {
    for (const entry of entries)
      it(
        `${entry.scope}: every mode's longest searched answer fits in all four modes`,
        () => {
          longest.set(entry.scope, searchedLongest(entry));
        },
        scopeTimeout,
      );

    it("reports each scope's longest answer per mode", () => {
      const header = `scope | ${answerModes.map(modeName).join(" | ")}`;
      const rows = [...longest].map(([scope, most]) => `${scope} | ${most.join(" | ")}`);
      console.info([header, ...rows].join("\n"));
      expect(longest.size).toBe(entries.length);
    });
  });
}
