// AUDIT-13 (D1165): the D990 length guard's claim-preserving random search, its coverage of the
// limit test's case table and the search's own rules.
import { readFileSync } from "node:fs";
import { type AiInterpretContext, aiInterpretLimits } from "@erp/core/application";
import { aiInterpretResultSchema } from "@erp/core/contracts/ai-interpret";
import { describe, expect, it, vi } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import type { AnswerCase } from "./support/demo-answer-cases-calculators.ts";
import {
  answerModes,
  defaultSearchOptions,
  modeName,
  type SearchEntry,
  type SearchOptions,
  type SearchStart,
  searchCases,
} from "./support/demo-answer-search.ts";
import { searchEntries, searchExceptions } from "./support/demo-answer-search-scopes.ts";

// MA-7's answer picks its key products by exact fractions (D933 ⑧), the search's slowest step.
// A candidate's four answers share one `inputs` object, so they work the products out once.
vi.mock("@erp/core/application", async (importOriginal) => {
  const core = await importOriginal<typeof import("@erp/core/application")>();
  const extremes = new WeakMap<object, ReturnType<typeof core.activityCostingExtremes>>();
  const sharedExtremes: typeof core.activityCostingExtremes = (inputs) => {
    const found = extremes.get(inputs) ?? core.activityCostingExtremes(inputs);
    extremes.set(inputs, found);
    return found;
  };
  return { ...core, activityCostingExtremes: sharedExtremes };
});

const limitTest = new URL("./demo-ai-answer-limit.test.ts", import.meta.url);

/** The limit test's case table: every `…AnswerCases` it imports from a support file. */
async function limitTestCases(): Promise<readonly AnswerCase[]> {
  const source = readFileSync(limitTest, "utf8");
  const imports = [
    ...source.matchAll(/import \{ (\w+AnswerCases) \} from "(\.\/support\/[^"]+)"/gu),
  ];
  const tables = await Promise.all(
    imports.map(async ([, name = "", path = ""]) => {
      const module = (await import(new URL(path, limitTest).href)) as Record<string, unknown>;
      return module[name] as readonly AnswerCase[];
    }),
  );
  return tables.flat();
}

const inputsKey = (context: AiInterpretContext) =>
  (["inputs", "input"] as const).find((key) => key in context);

function startsOf(entry: SearchEntry, cases: readonly AnswerCase[]): SearchStart[] {
  const seen = new Set<string>();
  return cases.flatMap(({ name, context }) => {
    const inputs = (context as unknown as Record<string, unknown>)[entry.key];
    const key = JSON.stringify(inputs);
    if (context.scope !== entry.scope || inputs === undefined || seen.has(key)) return [];
    seen.add(key);
    return [{ name, inputs }];
  });
}

// The file's budget is AUDIT-13's 15 s on CI; this only keeps one slow scope on a busy machine
// from failing on vitest's per-test default.
const scopeTimeout = 60_000;
const cases = await limitTestCases();
const longest = new Map<string, number[]>();

describe("the claim-preserving search keeps every demo answer within the limit", () => {
  it("registers every scope the limit test recomputes from its inputs", () => {
    const recomputed = new Set(
      cases.flatMap(({ context }) => (inputsKey(context) ? [context.scope] : [])),
    );
    const registered = [
      ...searchEntries.map(({ scope }) => scope),
      ...Object.keys(searchExceptions),
    ];
    expect(new Set(registered)).toEqual(recomputed);
    for (const entry of searchEntries)
      expect(startsOf(entry, cases).length, entry.scope).toBeGreaterThan(0);
  });

  for (const entry of searchEntries)
    it(
      `${entry.scope}: every mode's longest searched answer fits in all four modes`,
      () => {
        const searched = searchCases(entry, startsOf(entry, cases));
        const most = answerModes.map(() => 0);
        for (const { name, context } of searched) {
          const reproduce = `${name}, seed ${defaultSearchOptions.seed}: ${JSON.stringify(context)}`;
          answerModes.forEach((mode, at) => {
            const text = demoInterpretAnswer({ ...context, ...mode });
            most[at] = Math.max(most[at] ?? 0, text.length);
            expect(
              text.length,
              `${modeName(mode)} ${text.length}; ${reproduce}`,
            ).toBeLessThanOrEqual(aiInterpretLimits.answer);
            expect(aiInterpretResultSchema.safeParse({ status: "answer", text }).success).toBe(
              true,
            );
          });
        }
        longest.set(entry.scope, most);
      },
      scopeTimeout,
    );

  it("reports each scope's longest answer per mode", () => {
    const header = `scope | ${answerModes.map(modeName).join(" | ")}`;
    const rows = [...longest].map(([scope, most]) => `${scope} | ${most.join(" | ")}`);
    console.info([header, ...rows].join("\n"));
    expect(longest.size).toBe(searchEntries.length);
  });
});

/** A one-field scope whose state, claim and answers the tests below choose. */
type Toy = { readonly amount: string };
const toyEntry = (status: (amount: number) => string): SearchEntry => ({
  scope: "toy",
  key: "inputs",
  calculate: ((inputs: Toy) => ({ status: status(Number(inputs.amount)) })) as never,
});
const toyOptions = (answer: (amount: number, context: AiInterpretContext) => string) =>
  ({
    seed: 7,
    rounds: 200,
    accepts: () => true,
    answer: (context) => answer(Number((context.inputs as Toy).amount), context),
  }) satisfies SearchOptions;
const toyStart: SearchStart = { name: "toy", inputs: { amount: "5" } };
const searchedAmounts = (entry: SearchEntry, options: SearchOptions) =>
  searchCases(entry, [toyStart], options).map(({ context }) => (context.inputs as Toy).amount);

describe("the claim-preserving search", () => {
  it("rejects a candidate whose state changes, even to another valid state", () => {
    const entry = toyEntry((amount) => (amount < 10 ? "value" : "cost"));
    const options = toyOptions((amount) => `amount ${amount}`);
    for (const amount of searchedAmounts(entry, options)) expect(Number(amount)).toBeLessThan(10);
  });

  it("climbs each mode on its own answer", () => {
    const entry = toyEntry(() => "ok");
    const options = toyOptions((amount, { language, teaching }) =>
      language === "en" && teaching
        ? `amount ${"9".repeat(12 - String(amount).length)}`
        : `amount ${amount}`,
    );
    const [zhTeaching, , enTeaching] = searchedAmounts(entry, options);
    expect(Number(zhTeaching)).toBeGreaterThan(5);
    expect(enTeaching).toHaveLength(1);
  });

  it("keeps every answer's sentences: no candidate changes a skeleton", () => {
    const entry = toyEntry(() => "ok");
    const options = toyOptions((amount) => (amount > 99 ? "large #" : `amount ${amount}`));
    for (const amount of searchedAmounts(entry, options))
      expect(Number(amount)).toBeLessThanOrEqual(99);
  });

  it("finds the same cases on every run", () => {
    const entry = toyEntry(() => "ok");
    const options = toyOptions((amount) => `amount ${amount}`);
    expect(searchedAmounts(entry, options)).toEqual(searchedAmounts(entry, options));
  });
});
