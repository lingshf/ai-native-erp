// AUDIT-13 (D1165, D1170): the D990 length guard's claim-preserving random search over every
// registered scope not in `splitSearchScopes` (searched in demo-ai-answer-search-slowest.test.ts,
// demo-ai-answer-search-slower.test.ts and demo-ai-answer-search-slow.test.ts),
// its coverage of the length guard's case table and the search's own rules.
import type { AiInterpretContext } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  type SearchEntry,
  type SearchOptions,
  type SearchStart,
  searchCases,
} from "./support/demo-answer-search.ts";
import {
  entriesSearchedIn,
  searchEntries,
  searchExceptions,
  splitSearchScopes,
} from "./support/demo-answer-search-scopes.ts";
import { demoAnswerCases as cases } from "./support/demo-answer-cases.ts";
import { describeSearchedScopes, inputsKey, startsOf } from "./support/demo-answer-search-suite.ts";

describe("the search's scope registry", () => {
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

  it("splits the registered scopes between the search files, each scope in one file", () => {
    const registered = searchEntries.map(({ scope }) => scope);
    const split = Object.values(splitSearchScopes).flat();
    for (const scope of split) expect(registered).toContain(scope);
    expect(new Set(split).size).toBe(split.length);
  });
});

describeSearchedScopes(entriesSearchedIn("main"));

/** A one-amount scope, with an optional label, whose state, schema and answers each test chooses. */
type Toy = { readonly amount: string; readonly label?: string };
const toyEntry = (status: (amount: number) => string = () => "ok"): SearchEntry => ({
  scope: "toy",
  key: "inputs",
  calculate: ((inputs: Toy) => ({ status: status(Number(inputs.amount)) })) as never,
});
/** A schema that takes any decimal amount and any label. */
const decimalAmount = (inputs: unknown) => /^-?\d+(?:\.\d+)?$/u.test((inputs as Toy).amount);
const toyOptions = (
  answer: (amount: number, context: AiInterpretContext) => string,
  accepts: (inputs: unknown) => boolean = decimalAmount,
) =>
  ({
    seed: 7,
    rounds: 200,
    accepts: (_entry, inputs) => accepts(inputs),
    answer: (context) => answer(Number((context.inputs as Toy).amount), context),
  }) satisfies SearchOptions;
const toyStart = (inputs: Toy, name = "toy"): SearchStart => ({ name, inputs });
const searchedInputs = (
  entry: SearchEntry,
  options: SearchOptions,
  starts = [toyStart({ amount: "5" })],
) => searchCases(entry, starts, options).map(({ context }) => context.inputs as Toy);
const searchedAmounts = (entry: SearchEntry, options: SearchOptions) =>
  searchedInputs(entry, options).map(({ amount }) => amount);

describe("the claim-preserving search", () => {
  it("rejects a candidate whose state changes, even to another valid state", () => {
    const entry = toyEntry((amount) => (amount < 10 ? "value" : "cost"));
    const options = toyOptions((amount) => `amount ${amount}`);
    for (const amount of searchedAmounts(entry, options)) expect(Number(amount)).toBeLessThan(10);
  });

  it("climbs each mode on its own answer", () => {
    const options = toyOptions((amount, { language, teaching }) =>
      language === "en" && teaching
        ? `amount ${"9".repeat(12 - String(amount).length)}`
        : `amount ${amount}`,
    );
    const [zhTeaching, , enTeaching] = searchedAmounts(toyEntry(), options);
    expect(Number(zhTeaching)).toBeGreaterThan(5);
    expect(enTeaching).toHaveLength(1);
  });

  it("keeps every answer's sentences: no candidate changes a skeleton", () => {
    const options = toyOptions((amount) => (amount > 99 ? "large #" : `amount ${amount}`));
    for (const amount of searchedAmounts(toyEntry(), options))
      expect(Number(amount)).toBeLessThanOrEqual(99);
  });

  it("searches every start in all four modes, even starts whose answers read alike", () => {
    const options = toyOptions((amount) => `amount ${amount}`);
    const starts = [toyStart({ amount: "5" }, "whole"), toyStart({ amount: "7.25" }, "cents")];
    const names = searchCases(toyEntry(), starts, options).map(({ name }) => name.split(" ")[0]);
    expect(names).toEqual(["whole", "whole", "whole", "whole", "cents", "cents", "cents", "cents"]);
  });

  it("never changes a label made of digits", () => {
    const options = toyOptions((amount, context) => `${(context.inputs as Toy).label}: ${amount}`);
    const starts = [toyStart({ amount: "5", label: "2026" })];
    for (const { label } of searchedInputs(toyEntry(), options, starts)) expect(label).toBe("2026");
  });

  it("reaches a bound the schema takes only as a power of ten", () => {
    const atMostOneBillion = (inputs: unknown) =>
      decimalAmount(inputs) && Number((inputs as Toy).amount) <= 1_000_000_000;
    const options = toyOptions((amount) => `amount ${amount}`, atMostOneBillion);
    expect(searchedAmounts(toyEntry(), options)).toEqual(Array(4).fill("1000000000"));
  });

  it("finds the same cases on every run", () => {
    const options = toyOptions((amount) => `amount ${amount}`);
    expect(searchedAmounts(toyEntry(), options)).toEqual(searchedAmounts(toyEntry(), options));
  });
});
