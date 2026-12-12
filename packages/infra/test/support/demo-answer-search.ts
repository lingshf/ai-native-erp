// AUDIT-13 (D1165): the claim-preserving random search for the D990 demo answer length guard.
import type { AiInterpretContext } from "@erp/core/application";
import { aiInterpretServerScopeSchema } from "@erp/core/contracts/ai-interpret-request";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import {
  mutate,
  type NumericLeaf,
  numericLeaves,
  seededRandom,
} from "./demo-answer-search-fields.ts";
import { withLeaf } from "./demo-answer-widest.ts";

export const answerModes = [
  { language: "zh", teaching: true },
  { language: "zh", teaching: false },
  { language: "en", teaching: true },
  { language: "en", teaching: false },
] as const;
export type AnswerMode = (typeof answerModes)[number];
export const modeName = ({ language, teaching }: AnswerMode) =>
  `${language} ${teaching ? "teaching" : "plain"}`;

/** A scope whose context is its request's own figures (`inputs` or `input`) and their result. */
export interface SearchEntry {
  readonly scope: string;
  readonly key: "inputs" | "input";
  /** The page's own calculation; its `status` (or "ok" without one) is the state to keep. */
  readonly calculate: (inputs: never) => object;
  /** The context's result from the calculation, when the scope does not send it as it is. */
  readonly result?: (calculated: never) => unknown;
  /** The claim values the answer's sentences depend on, when the scope has a claim function. */
  readonly claim?: (inputs: never) => unknown;
}
export type SearchStart = { readonly name: string; readonly inputs: unknown };
export interface SearchOptions {
  readonly seed: number;
  readonly rounds: number;
  readonly answer: (context: AiInterpretContext) => string;
  /** Whether the request's schema accepts `inputs` for this scope. */
  readonly accepts: (entry: SearchEntry, inputs: unknown) => boolean;
}
export type SearchedCase = {
  readonly name: string;
  readonly mode: AnswerMode;
  readonly context: AiInterpretContext;
};

export const searchSeed = 20261212;
const acceptsBySchema = (entry: SearchEntry, inputs: unknown) =>
  aiInterpretServerScopeSchema.safeParse({ kind: entry.scope, [entry.key]: inputs }).success;
export const defaultSearchOptions: SearchOptions = {
  seed: searchSeed,
  rounds: 200,
  answer: demoInterpretAnswer,
  accepts: acceptsBySchema,
};

/** A stable 32-bit seed for one climb, from the run's seed, the start's name and the mode. */
function climbSeed(seed: number, label: string): number {
  let hash = seed >>> 0;
  for (const char of label) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193) >>> 0;
  return hash;
}

/** The answer with every figure replaced by `#`: its sentences, whatever their numbers. */
export const skeleton = (text: string) => text.replace(/[-−]?\d[\d,.]*%?/gu, "#");

const valueAt = (inputs: unknown, path: readonly (string | number)[]) =>
  path.reduce<unknown>((node, key) => (node as Record<string | number, unknown>)[key], inputs);

/** What a candidate must keep from its start: the state, the claims and four skeletons. */
type Shape = { readonly status: string; readonly claim: string; readonly skeletons: string[] };

/** The calculation, context and answers of one entry, each one evaluated only when needed. */
function probe(entry: SearchEntry, options: SearchOptions) {
  const call = (fn: ((inputs: never) => unknown) | undefined, inputs: unknown) =>
    (fn as ((inputs: unknown) => unknown) | undefined)?.(inputs);
  const statusOf = (inputs: unknown) => {
    try {
      const calculated = call(entry.calculate, inputs) as { readonly status?: string };
      return { status: calculated.status ?? "ok", calculated };
    } catch {
      return { status: "invalid", calculated: undefined };
    }
  };
  const contextOf = (inputs: unknown, result: unknown, mode: AnswerMode) =>
    ({ scope: entry.scope, ...mode, [entry.key]: inputs, result }) as AiInterpretContext;
  const resultOf = (calculated: unknown) =>
    entry.result ? call(entry.result, calculated) : calculated;
  const claimOf = (inputs: unknown) => JSON.stringify(call(entry.claim, inputs) ?? null);
  return { statusOf, contextOf, resultOf, claimOf, answer: options.answer };
}
type Probe = ReturnType<typeof probe>;

type ShapedStart = { readonly start: SearchStart; readonly shape: Shape };

function shapeOf(probe: Probe, start: SearchStart): ShapedStart | undefined {
  const { status, calculated } = probe.statusOf(start.inputs);
  if (status === "invalid" || status === "fieldIssues") return undefined;
  const result = probe.resultOf(calculated);
  const answers = answerModes.map((mode) =>
    probe.answer(probe.contextOf(start.inputs, result, mode)),
  );
  const shape = { status, claim: probe.claimOf(start.inputs), skeletons: answers.map(skeleton) };
  return { start, shape };
}

/** The starts the search climbs from: each one whose calculation is in a valid state. */
function validStarts(probe: Probe, starts: readonly SearchStart[]): ShapedStart[] {
  return starts.flatMap((start) => shapeOf(probe, start) ?? []);
}

/** The candidate's `mode` answer length, when it keeps `shape` and is at least `atLeast` long. */
function keptLength(probe: Probe, shape: Shape, inputs: unknown, mode: number, atLeast: number) {
  const { status, calculated } = probe.statusOf(inputs);
  if (status !== shape.status) return undefined;
  try {
    const result = probe.resultOf(calculated);
    const answers = answerModes.map(
      (each) => () => probe.answer(probe.contextOf(inputs, result, each)),
    );
    const own = answers[mode]?.() ?? "";
    if (own.length < atLeast || skeleton(own) !== shape.skeletons[mode]) return undefined;
    if (probe.claimOf(inputs) !== shape.claim) return undefined;
    const othersKept = answers.every(
      (text, at) => at === mode || skeleton(text()) === shape.skeletons[at],
    );
    return othersKept ? own.length : undefined;
  } catch {
    return undefined;
  }
}

type Climb = { readonly probe: Probe; readonly shape: Shape; readonly leaves: NumericLeaf[] };

/** One mode's hill climb: a candidate replaces the current inputs when its answer is no shorter. */
export function climb(
  entry: SearchEntry,
  { probe, shape, leaves }: Climb,
  start: SearchStart,
  mode: number,
  options: SearchOptions,
): unknown {
  const random = seededRandom(climbSeed(options.seed, `${start.name}|${mode}`));
  let current = start.inputs;
  let length = keptLength(probe, shape, current, mode, 0) ?? 0;
  const tried = new Set<string>();
  for (let round = 0; round < options.rounds && leaves.length > 0; round++) {
    const leaf = leaves[random.below(leaves.length)] as NumericLeaf;
    const value = mutate(valueAt(current, leaf.path) as string, leaf.maxWhole, random);
    const candidate = withLeaf(current, leaf.path, value);
    const key = JSON.stringify(candidate);
    if (tried.has(key)) continue;
    tried.add(key);
    const kept = keptLength(probe, shape, candidate, mode, length);
    if (kept !== undefined && options.accepts(entry, candidate)) {
      current = candidate;
      length = kept;
    }
  }
  return current;
}

/**
 * The longest answer each mode reaches from each start, its sentences unchanged. A candidate
 * changes one numeric field of the inputs (never an enumeration, label or row count), within the
 * schema's width and with the same decimal places; it must keep the start's calculation state,
 * claim values and, in all four modes, the answer with figures replaced by `#`. Each mode climbs
 * on its own answer only. Every start in a valid state is searched, each in all four modes.
 * Reproduce a case with the seed, the start's name and the printed inputs.
 */
export function searchCases(
  entry: SearchEntry,
  starts: readonly SearchStart[],
  options: SearchOptions = defaultSearchOptions,
): SearchedCase[] {
  const entryProbe = probe(entry, options);
  return validStarts(entryProbe, starts).flatMap(({ start, shape }) => {
    const leaves = numericLeaves(entry, start.inputs, options);
    const prepared = { probe: entryProbe, shape, leaves };
    return answerModes.map((mode, at) => {
      const inputs = climb(entry, prepared, start, at, options);
      const { calculated } = entryProbe.statusOf(inputs);
      const result = entryProbe.resultOf(calculated);
      const name = `${start.name} searched ${modeName(mode)}`;
      return { name, mode, context: entryProbe.contextOf(inputs, result, mode) };
    });
  });
}
