import { describe, expect, it } from "vitest";
import {
  packRevaluationJournals,
  type RevaluationJournal,
  type RevaluationObjectDelta,
  revaluationDelta,
} from "../../src/domain/fx-revaluation.ts";

const CLOSING_095 = { rateE8: 95_000_000n, factor: 1n, transactionScale: 2, accountingScale: 2 };
const PAR = { ...CLOSING_095, rateE8: 100_000_000n };

function delta(input: Parameters<typeof revaluationDelta>[0]) {
  const result = revaluationDelta(input);
  if (!result.ok) throw new Error(`expected a delta, got ${result.issue}`);
  return result;
}

describe("revaluationDelta", () => {
  it("example 3: 600.00 USD at 0.95 against 55200 posts 1800, then 0 at the same rate", () => {
    const input = {
      balanceMinor: 60_000n,
      conversion: CLOSING_095,
      currentAccountingMinor: 55_200n,
      segmentsRemainingMinor: [60_000n],
    };
    expect(delta(input)).toEqual({
      ok: true,
      targetMinor: 57_000n,
      deltaMinor: 1800n,
      segmentDeltasMinor: [1800n],
    });
    expect(delta({ ...input, currentAccountingMinor: 57_000n }).deltaMinor).toBe(0n);
  });

  it("allocates by remaining; the tail goes to the largest segment, the first on a tie", () => {
    const allocated = (segmentsRemainingMinor: bigint[], currentAccountingMinor: bigint) => {
      const balanceMinor = segmentsRemainingMinor.reduce((total, part) => total + part, 0n);
      const input = {
        balanceMinor,
        conversion: PAR,
        currentAccountingMinor,
        segmentsRemainingMinor,
      };
      return delta(input).segmentDeltasMinor;
    };
    expect(allocated([100n, 100n, 100n], 200n)).toEqual([34n, 33n, 33n]);
    expect(allocated([100n, 200n, 100n], 300n)).toEqual([25n, 50n, 25n]);
    expect(allocated([100n, 100n, 100n], 400n)).toEqual([-34n, -33n, -33n]);
  });

  it("rejects segments that do not add up to the balance", () => {
    const input = {
      balanceMinor: 300n,
      conversion: PAR,
      currentAccountingMinor: 0n,
      segmentsRemainingMinor: [100n, 100n],
    };
    expect(revaluationDelta(input)).toEqual({ ok: false, issue: "amount_invalid" });
  });
});

const ACCOUNTS = { unrealizedGain: "7820", unrealizedLoss: "8820" };
const COUNTER_ACCOUNTS = [ACCOUNTS.unrealizedGain, ACCOUNTS.unrealizedLoss];
const keyOf = (account: string, dimensionKey: string) => `${account}|${dimensionKey}`;
const signed = (line: { debitMinor: bigint; creditMinor: bigint }) =>
  line.debitMinor - line.creditMinor;
const objectDelta = (controlAccount: string, dimensionKey: string, deltaMinor: bigint) => ({
  controlAccount,
  dimensionKey,
  deltaMinor,
});

function pack(deltas: readonly RevaluationObjectDelta[], maxLines?: number) {
  const result = packRevaluationJournals(deltas, ACCOUNTS, maxLines);
  if (!result.ok) throw new Error(`expected journals, got ${result.issue}`);
  return result.journals;
}

const linesOf = (journal: RevaluationJournal) =>
  journal.lines.map((line) => [line.account, line.dimensionKey, signed(line)]);

function addTo(totals: Map<string, bigint>, key: string, amount: bigint) {
  totals.set(key, (totals.get(key) ?? 0n) + amount);
}

/** Expected counter lines of the given objects, summed by (counter account, dimension key). */
function counterTotals(deltas: readonly RevaluationObjectDelta[]) {
  const totals = new Map<string, bigint>();
  for (const { dimensionKey, deltaMinor } of deltas) {
    const counter = deltaMinor > 0n ? ACCOUNTS.unrealizedGain : ACCOUNTS.unrealizedLoss;
    addTo(totals, keyOf(counter, dimensionKey), -deltaMinor);
  }
  return totals;
}

/** 700 keys over two dimensions with alternating signs, plus 20 keys whose objects net to 0. */
function largeRun(): RevaluationObjectDelta[] {
  const deltas: RevaluationObjectDelta[] = [];
  for (let i = 0; i < 700; i += 1) {
    const amount = BigInt(i + 1);
    const dimension = i % 2 === 0 ? "west" : "east";
    deltas.push(objectDelta(`1122-${Math.floor(i / 2)}`, dimension, i % 4 < 2 ? amount : -amount));
  }
  for (let i = 0; i < 20; i += 1) {
    deltas.push(objectDelta(`2202-${i}`, "west", 50n), objectDelta(`2202-${i}`, "west", -50n));
  }
  return deltas;
}

describe("packRevaluationJournals", () => {
  it("packs a large run into balanced journals of at most 500 lines, key by key", () => {
    const deltas = largeRun();
    const journals = pack(deltas);
    expect(journals.length).toBeGreaterThan(1);
    expect(journals[0].lines).toHaveLength(500);
    for (const journal of journals) {
      expect(journal.lines.length).toBeLessThanOrEqual(500);
      expect(journal.lines.reduce((total, line) => total + signed(line), 0n)).toBe(0n);
    }
    const sum = (values: bigint[]) => values.reduce((total, value) => total + value, 0n);
    expect(sum(journals.map((journal) => journal.deltaMinor))).toBe(
      sum(deltas.map((d) => d.deltaMinor)),
    );

    const expectedNet = new Map<string, bigint>();
    for (const d of deltas)
      addTo(expectedNet, keyOf(d.controlAccount, d.dimensionKey), d.deltaMinor);
    const controls = journals.flatMap((journal) =>
      journal.lines.filter((line) => !COUNTER_ACCOUNTS.includes(line.account)),
    );
    const nonZero = [...expectedNet].filter(([, net]) => net !== 0n);
    expect(controls.map((line) => [keyOf(line.account, line.dimensionKey), signed(line)])).toEqual(
      nonZero,
    );

    const units = journals.flatMap((journal) =>
      journal.units.map((unit) => keyOf(unit.controlAccount, unit.dimensionKey)),
    );
    expect(units).toEqual([...expectedNet.keys()]);
    for (const journal of journals) {
      const packed = new Set(journal.units.map((u) => keyOf(u.controlAccount, u.dimensionKey)));
      const carried = deltas.filter((d) => packed.has(keyOf(d.controlAccount, d.dimensionKey)));
      const counters = journal.lines
        .filter((line) => COUNTER_ACCOUNTS.includes(line.account))
        .map((line): [string, bigint] => [keyOf(line.account, line.dimensionKey), signed(line)]);
      expect(new Map(counters)).toEqual(counterTotals(carried));
    }
  });

  it("keeps gain and loss apart under a net control line (D772)", () => {
    const mixed = pack([objectDelta("1122", "west", 200n), objectDelta("1122", "west", -100n)]);
    expect(mixed.map(linesOf)).toEqual([
      [
        ["1122", "west", 100n],
        ["7820", "west", -200n],
        ["8820", "west", 100n],
      ],
    ]);
    const netZero = pack([objectDelta("1122", "west", 200n), objectDelta("1122", "west", -200n)]);
    expect(netZero.map(linesOf)).toEqual([
      [
        ["7820", "west", -200n],
        ["8820", "west", 200n],
      ],
    ]);
    expect(netZero[0].deltaMinor).toBe(0n);
  });

  it("fills a journal to exactly 500 lines before starting another", () => {
    const run = (count: number) =>
      Array.from({ length: count }, (_, i) => objectDelta(`1122-${i}`, "west", 10n));
    expect(pack(run(499)).map((journal) => journal.lines.length)).toEqual([500]);
    expect(pack(run(500)).map((journal) => journal.lines.length)).toEqual([500, 2]);
  });

  it("accepts limits from 1 to 500 lines only (D772)", () => {
    const deltas = [objectDelta("1122", "west", 1n)];
    const invalid = { ok: false, issue: "line_limit_invalid" };
    expect(packRevaluationJournals(deltas, ACCOUNTS, 501)).toEqual(invalid);
    expect(packRevaluationJournals(deltas, ACCOUNTS, 0)).toEqual(invalid);
    expect(packRevaluationJournals(deltas, ACCOUNTS, 2.5)).toEqual(invalid);
    expect(pack(deltas, 500).map((journal) => journal.lines.length)).toEqual([2]);
  });

  it("fails when a single unit needs more lines than the limit", () => {
    const twoLineUnits = [objectDelta("1122", "west", 1n), objectDelta("1123", "west", 1n)];
    expect(pack(twoLineUnits, 2).map((journal) => journal.lines.length)).toEqual([2, 2]);
    const mixed = [objectDelta("1122", "west", 200n), objectDelta("1122", "west", -100n)];
    expect(packRevaluationJournals(mixed, ACCOUNTS, 2)).toEqual({
      ok: false,
      issue: "unit_exceeds_line_limit",
    });
  });

  it("rejects one account for unrealized gain and loss, and overflow", () => {
    const deltas = [objectDelta("1122", "west", 1n)];
    const sameAccount = { unrealizedGain: "7820", unrealizedLoss: "7820" };
    expect(packRevaluationJournals(deltas, sameAccount)).toEqual({
      ok: false,
      issue: "accounts_not_distinct",
    });
    const huge = BigInt(Number.MAX_SAFE_INTEGER);
    const twice = [objectDelta("1122", "west", huge), objectDelta("1122", "west", huge)];
    expect(packRevaluationJournals(twice, ACCOUNTS)).toEqual({ ok: false, issue: "overflow" });
  });
});
