// FG26-B §5: reference normalisation, day gaps and the two-round automatic match. Pure: the
// service reads the unmatched lines and the candidate journal lines, this decides which pairs stand.
import { BANK_MATCH_WINDOW_DAYS } from "@erp/core/contracts/bank-matching";

/** The days either side of a line within which a journal line is a candidate. */
export const MATCH_WINDOW_DAYS = BANK_MATCH_WINDOW_DAYS;

export interface MatchableLine {
  readonly lineNo: number;
  readonly date: string;
  readonly amountMinor: number;
  readonly reference: string;
}
/** A journal line on the bank account; `amountMinor` is debit − credit. */
export interface MatchCandidate {
  readonly entryId: string;
  readonly lineNo: number;
  readonly date: string;
  readonly amountMinor: number;
  readonly sourceRef: string;
  readonly memo: string;
}
export interface AutoMatchPair {
  readonly lineNo: number;
  readonly candidate: MatchCandidate;
  readonly rule: "reference" | "amountDate";
  readonly dayGap: number;
}
export type UnmatchedKind = "ambiguous" | "contended" | "noCandidate";
export interface AutoMatchResult {
  readonly pairs: readonly AutoMatchPair[];
  readonly unmatched: ReadonlyMap<number, UnmatchedKind>;
}

const IGNORED = /[\s\-_/.:#]/gu;
/** NFKC → upper case → no whitespace or `- _ / . : #`; `inv - 0311` and `ＩＮＶ＃０３１１` → `INV0311`. */
export const normalizeReference = (text: string) =>
  text.normalize("NFKC").toUpperCase().replace(IGNORED, "");

const DAY_MS = 86_400_000;
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
/** The whole days between two `YYYY-MM-DD` dates, never negative. */
export const dayGap = (a: string, b: string) => Math.abs(dayNumber(a) - dayNumber(b));
/** The `YYYY-MM-DD` date `days` after (or, negative, before) `date`. */
export const shiftDays = (date: string, days: number) =>
  new Date((dayNumber(date) + days) * DAY_MS).toISOString().slice(0, 10);

export const candidateKey = (candidate: Pick<MatchCandidate, "entryId" | "lineNo">) =>
  `${candidate.entryId}#${candidate.lineNo}`;

interface Dated {
  readonly day: number;
  readonly id: string;
}
type Bucket<T> = readonly (T & Dated)[];

/** Groups items under each of their keys, each group sorted by day, then id. */
function buckets<T>(items: readonly (T & Dated)[], keysOf: (item: T) => readonly string[]) {
  const grouped = new Map<string, (T & Dated)[]>();
  for (const item of items)
    for (const key of new Set(keysOf(item))) {
      const group = grouped.get(key);
      if (group) group.push(item);
      else grouped.set(key, [item]);
    }
  for (const group of grouped.values())
    group.sort((a, b) => a.day - b.day || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return grouped as ReadonlyMap<string, Bucket<T>>;
}

/** The index of the first item on or after `day` (binary search). */
function firstFrom<T>(bucket: Bucket<T>, day: number): number {
  let low = 0;
  let high = bucket.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((bucket[middle] as Dated).day < day) low = middle + 1;
    else high = middle;
  }
  return low;
}
/** How many items lie within the match window of a day, and the item when there is just one. */
interface Near<T> {
  readonly count: number;
  readonly only: (T & Dated) | undefined;
}
/**
 * `Near` over the buckets of several keys: two binary searches per key and nothing copied, so a
 * dense bucket (many equal amounts on one day) costs O(log n), not its size.
 */
function nearIn<T>(grouped: ReadonlyMap<string, Bucket<T>>, keys: readonly string[], day: number) {
  let count = 0;
  let only: (T & Dated) | undefined;
  for (const key of keys) {
    const bucket = grouped.get(key);
    if (!bucket) continue;
    const start = firstFrom(bucket, day - MATCH_WINDOW_DAYS);
    const found = firstFrom(bucket, day + MATCH_WINDOW_DAYS + 1) - start;
    if (found === 1) only ??= bucket[start];
    count += found;
  }
  return { count, only: count === 1 ? only : undefined } satisfies Near<T>;
}

type DatedLine = MatchableLine & Dated;
type DatedCandidate = MatchCandidate & Dated;
interface RoundKeys {
  readonly line: (line: MatchableLine) => readonly string[];
  readonly candidate: (candidate: MatchCandidate) => readonly string[];
}
interface Round {
  readonly pairs: readonly { line: DatedLine; candidate: DatedCandidate }[];
  /** Candidates within the window, by line number. */
  readonly lineNear: ReadonlyMap<number, Near<MatchCandidate>>;
  /** Lines within the window, by candidate key. */
  readonly candidateDegree: ReadonlyMap<string, number>;
}

/** One round: an edge stands only when it is the only edge at both of its ends. */
function round(
  lines: readonly DatedLine[],
  candidates: readonly DatedCandidate[],
  keys: RoundKeys,
) {
  const lineBuckets = buckets(lines, keys.line);
  const candidateBuckets = buckets(candidates, keys.candidate);
  const candidateDegree = new Map<string, number>();
  for (const candidate of candidates)
    candidateDegree.set(
      candidate.id,
      nearIn(lineBuckets, keys.candidate(candidate), candidate.day).count,
    );
  const lineNear = new Map<number, Near<DatedCandidate>>();
  const pairs: { line: DatedLine; candidate: DatedCandidate }[] = [];
  for (const line of lines) {
    const near = nearIn(candidateBuckets, keys.line(line), line.day);
    lineNear.set(line.lineNo, near);
    if (near.only && candidateDegree.get(near.only.id) === 1)
      pairs.push({ line, candidate: near.only });
  }
  return { pairs, lineNear, candidateDegree } satisfies Round;
}

const byReference: RoundKeys = {
  line: ({ amountMinor, reference }) => {
    const normalized = normalizeReference(reference);
    return normalized === "" ? [] : [`${amountMinor}|${normalized}`];
  },
  candidate: ({ amountMinor, sourceRef, memo }) =>
    [...new Set([sourceRef, memo].map(normalizeReference))]
      .filter((normalized) => normalized !== "")
      .map((normalized) => `${amountMinor}|${normalized}`),
};
const byAmount: RoundKeys = {
  line: ({ amountMinor }) => [String(amountMinor)],
  candidate: ({ amountMinor }) => [String(amountMinor)],
};

function unmatchedKind(line: DatedLine, round: Round): UnmatchedKind {
  const near = round.lineNear.get(line.lineNo);
  if (!near) return "noCandidate";
  if (near.count >= 2) return "ambiguous";
  if (near.only && (round.candidateDegree.get(near.only.id) ?? 0) >= 2) return "contended";
  return "noCandidate";
}

/**
 * §5: the reference round, then the amount-and-date round on what is left; the rest is ambiguous
 * (≥ 2 candidates), contended (its one candidate is another line's candidate too) or without one.
 * Deterministic and independent of input order; O(n log n) in lines plus candidates.
 */
export function autoMatch(
  lines: readonly MatchableLine[],
  candidates: readonly MatchCandidate[],
): AutoMatchResult {
  const datedLines = lines.map((line) => ({
    ...line,
    day: dayNumber(line.date),
    id: String(line.lineNo),
  }));
  const datedCandidates = candidates.map((candidate) => ({
    ...candidate,
    day: dayNumber(candidate.date),
    id: candidateKey(candidate),
  }));
  const first = round(datedLines, datedCandidates, byReference);
  const firstTaken = takenBy(first);
  const restLines = datedLines.filter((line) => !firstTaken.has(line.id));
  const restCandidates = datedCandidates.filter((candidate) => !firstTaken.has(candidate.id));
  const second = round(restLines, restCandidates, byAmount);
  const secondTaken = takenBy(second);
  const unmatched = new Map<number, UnmatchedKind>();
  for (const line of restLines.filter((rest) => !secondTaken.has(rest.id)))
    unmatched.set(line.lineNo, unmatchedKind(line, second));
  const pairs = [
    ...first.pairs.map((pair) => wirePair(pair, "reference")),
    ...second.pairs.map((pair) => wirePair(pair, "amountDate")),
  ];
  return { pairs: pairs.sort((a, b) => a.lineNo - b.lineNo), unmatched };
}

/** The line ids (`lineNo` as text) and candidate keys a round paired; the two never collide. */
const takenBy = (done: Round) =>
  new Set(done.pairs.flatMap(({ line, candidate }) => [line.id, candidate.id]));

function wirePair(pair: Round["pairs"][number], rule: AutoMatchPair["rule"]): AutoMatchPair {
  const { day, id, ...candidate } = pair.candidate;
  return { lineNo: pair.line.lineNo, candidate, rule, dayGap: Math.abs(pair.line.day - day) };
}
