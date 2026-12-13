import { describe, expect, it } from "vitest";
import {
  autoMatch,
  dayGap,
  type MatchableLine,
  type MatchCandidate,
  normalizeReference,
} from "../src/application/bank-matching.ts";
import { reconcileFigures } from "../src/application/bank-match-reads.ts";
import { BANK_MAX_MINOR } from "../src/contracts/bank-statement.ts";

// FG26-B AC5: the §5 automatic match over the §7 worked example (vouchers B1–B10, March lines
// L1–L9), the contention example, order independence and the 2,000 × 2,000 bound; and the §7
// reconciliation figures with their ±MAX range (D1186); FG26-C AC9: the §7 identity property.

const voucher = (entryId: string, date: string, amountMinor: number, ref = "", memo = "") =>
  ({ entryId, lineNo: 1, date, amountMinor, sourceRef: ref, memo }) satisfies MatchCandidate;
const line = (lineNo: number, date: string, amountMinor: number, reference = "") =>
  ({ lineNo, date, amountMinor, reference }) satisfies MatchableLine;

const vouchers = [
  voucher("B1", "2026-03-02", 1_200_000, "TRADE-PAY:p-r1"),
  voucher("B2", "2026-03-05", -350_000, "TRADE-PAY:p-p1"),
  voucher("B3", "2026-03-10", -80_000, "", "INV-0310"),
  voucher("B4", "2026-03-10", -80_000, "", "INV-0311"),
  voucher("B5", "2026-03-30", 200_000, "TRADE-PAY:p-r2"),
  voucher("B6", "2026-03-31", -120_000, "TRADE-PAY:p-p2"),
  voucher("B7", "2026-03-19", -45_000, "", "office rent"),
  voucher("B8", "2026-03-21", -45_000, "", "office rent"),
  voucher("B9", "2026-03-27", 99_999, "TRADE-PAY:p-r3"),
  voucher("B10", "2026-04-02", 60_000, "TRADE-PAY:p-r4"),
];
const march = [
  line(1, "2026-03-03", 1_200_000),
  line(2, "2026-03-05", -350_000),
  line(3, "2026-03-11", -80_000, "INV-0311"),
  line(4, "2026-03-12", -80_000),
  line(5, "2026-03-20", -45_000),
  line(6, "2026-03-31", -3_500, "BANK FEE"),
  line(7, "2026-03-31", 1_234, "INTEREST"),
  line(8, "2026-03-28", 100_000),
  line(9, "2026-03-31", 60_000),
];

const summary = (lines: readonly MatchableLine[], candidates: readonly MatchCandidate[]) => {
  const result = autoMatch(lines, candidates);
  return {
    pairs: result.pairs.map((pair) => [
      pair.lineNo,
      pair.candidate.entryId,
      pair.rule,
      pair.dayGap,
    ]),
    unmatched: [...result.unmatched].sort(([a], [b]) => a - b),
  };
};

describe("bank auto-match (§5)", () => {
  it("matches the §7 March statement as the worked example says", () => {
    expect(summary(march, vouchers)).toEqual({
      pairs: [
        [1, "B1", "amountDate", 1],
        [2, "B2", "amountDate", 0],
        [3, "B4", "reference", 1],
        [4, "B3", "amountDate", 2],
        [9, "B10", "amountDate", 2],
      ],
      unmatched: [
        [5, "ambiguous"],
        [6, "noCandidate"],
        [7, "noCandidate"],
        [8, "noCandidate"],
      ],
    });
  });

  it("leaves two lines contending for one voucher, and the other free once one is taken", () => {
    const pair = [line(1, "2026-03-15", -10_000), line(2, "2026-03-15", -10_000)];
    const only = voucher("V", "2026-03-15", -10_000);
    expect(summary(pair, [only]).unmatched).toEqual([
      [1, "contended"],
      [2, "contended"],
    ]);
    // After line 1 is matched by hand, the voucher is no longer a candidate.
    expect(summary([pair[1] as MatchableLine], []).unmatched).toEqual([[2, "noCandidate"]]);
  });

  it("keeps the window at three days on either side", () => {
    const near = voucher("N", "2026-03-13", 5_000);
    expect(summary([line(1, "2026-03-10", 5_000)], [near]).pairs).toEqual([
      [1, "N", "amountDate", 3],
    ]);
    expect(summary([line(1, "2026-03-09", 5_000)], [near]).unmatched).toEqual([[1, "noCandidate"]]);
  });

  it("gives the same result whatever the input order", () => {
    const expected = summary(march, vouchers);
    for (const seed of [1, 7, 42]) {
      expect(summary(shuffled(march, seed), shuffled(vouchers, seed + 1))).toEqual(expected);
    }
  });

  it("matches 2,000 lines against 2,000 vouchers within the bound", () => {
    const lines = Array.from({ length: 2_000 }, (_, i) => line(i + 1, dateOf(i), 100 + i));
    const candidates = lines.map((each) => voucher(`E${each.lineNo}`, each.date, each.amountMinor));
    const started = performance.now();
    expect(autoMatch(lines, candidates).pairs).toHaveLength(2_000);
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it("finds no pair in one dense bucket of 2,000 equal lines and 50,000 equal vouchers, within the bound", () => {
    const lines = Array.from({ length: 2_000 }, (_, i) => line(i + 1, "2026-03-10", -5_000));
    const candidates = Array.from({ length: 50_000 }, (_, i) =>
      voucher(`D${i}`, "2026-03-10", -5_000),
    );
    const started = performance.now();
    const { pairs, unmatched } = autoMatch(lines, candidates);
    expect(performance.now() - started).toBeLessThan(1_000);
    expect(pairs).toEqual([]);
    expect(new Set(unmatched.values())).toEqual(new Set(["ambiguous"]));
    expect(unmatched.size).toBe(2_000);
  });
});

describe("bank reference normalisation and day gaps (§5)", () => {
  it("folds width, case and separators", () => {
    expect(normalizeReference("inv - 0311")).toBe("INV0311");
    expect(normalizeReference("ＩＮＶ＃０３１１")).toBe("INV0311");
    expect(normalizeReference(" -_/.:# ")).toBe("");
  });

  it("counts whole days across a month end in either order", () => {
    expect(dayGap("2026-03-31", "2026-04-02")).toBe(2);
    expect(dayGap("2026-04-02", "2026-03-31")).toBe(2);
  });
});

const dateOf = (index: number) =>
  new Date(Date.UTC(2026, 0, 1) + (index % 300) * 86_400_000).toISOString().slice(0, 10);

/** A deterministic Fisher–Yates shuffle. */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  let state = seed;
  for (let i = copy.length - 1; i > 0; i--) {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    const j = state % (i + 1);
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

describe("FG26-B §7 reconciliation figures", () => {
  const sums = (bEnd: bigint, tOut = 0n, tAhead = 0n) => ({ bEnd, tOut, tAhead });
  it("takes the difference as closing − (B_end − T_out + T_ahead)", () => {
    expect(reconcileFigures(115_000, sums(100_100n, -19_900n, -5_000n))).toEqual({
      ...sums(100_100n, -19_900n, -5_000n),
      difference: 0n,
    });
  });
  it("returns null (amount_range) beyond ±MAX or after an overflowed sum", () => {
    const max = BigInt(BANK_MAX_MINOR);
    expect(reconcileFigures(0, sums(max + 1n))).toBeNull();
    expect(reconcileFigures(BANK_MAX_MINOR, sums(-max))).toBeNull();
    expect(reconcileFigures(BANK_MAX_MINOR, sums(max))).toMatchObject({ difference: 0n });
    expect(reconcileFigures(0, null)).toBeNull();
  });
});

/** A deterministic generator of integers in [0, bound), seeded by `seed`. */
function randomInts(seed: number) {
  let state = seed;
  return (bound: number) => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state % bound;
  };
}

const marchEnd = "2026-03-31";
const marchDay = (day: number) =>
  `2026-03-${String(Math.min(Math.max(day, 1), 31)).padStart(2, "0")}`;

/**
 * One seeded March ledger: each voucher has a distinct amount and is outstanding (no line),
 * cleared by a line within ±3 days in March, or dated 04-01..04-03 and cleared on 03-31.
 */
function seededLedger(seed: number) {
  const next = randomInts(seed);
  const opening = next(10_000_000) - 5_000_000;
  const vouchers: MatchCandidate[] = [];
  const lines: MatchableLine[] = [];
  for (let index = 0; index < 1 + next(12); index++) {
    const sign = next(2) === 0 ? 1 : -1;
    const amountMinor = sign * ((index + 1) * 1_000_000 + next(1_000_000));
    const fate = next(3);
    const day = 1 + next(31);
    const date = fate === 2 ? `2026-04-0${1 + next(3)}` : marchDay(day);
    vouchers.push(voucher(`B${index}`, date, amountMinor));
    if (fate === 0) continue;
    const lineDate = fate === 2 ? marchEnd : marchDay(day + next(7) - 3);
    lines.push(line(lines.length + 1, lineDate, amountMinor));
  }
  return { opening, vouchers, lines };
}

describe("FG26-C AC9: the §7 identity over seeded ledgers", () => {
  const sum = (items: readonly MatchCandidate[]) =>
    items.reduce((total, { amountMinor }) => total + BigInt(amountMinor), 0n);

  it("has difference 0 whenever every line is matched (500 seeds)", () => {
    for (let seed = 1; seed <= 500; seed++) {
      const { opening, vouchers, lines } = seededLedger(seed);
      const { pairs } = autoMatch(lines, vouchers);
      expect(pairs, `seed ${seed}`).toHaveLength(lines.length);
      const paired = new Set(pairs.map(({ candidate }) => candidate.entryId));
      const booked = vouchers.filter(({ date }) => date <= marchEnd);
      const bEnd = BigInt(opening) + sum(booked);
      const tOut = sum(booked.filter(({ entryId }) => !paired.has(entryId)));
      const tAhead = sum(vouchers.filter((v) => v.date > marchEnd && paired.has(v.entryId)));
      const closing = lines.reduce((total, { amountMinor }) => total + amountMinor, opening);
      const figures = reconcileFigures(closing, { bEnd, tOut, tAhead });
      expect(figures?.difference, `seed ${seed}`).toBe(0n);
    }
  });
});
