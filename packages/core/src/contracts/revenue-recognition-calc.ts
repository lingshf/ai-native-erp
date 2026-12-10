import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-41 (D1103): FA-21's exact layer in whole cents (BigInt: T × ssp reaches 10²², past 2⁵³)
// and the shown layer, both the page's result and the interpret context's (the whitelist is the
// same). Step 4 allocates T by largest remainder, ties in input order, so Σ allocated = T; step 5
// rounds an `over` obligation's share once, half away from zero.

export interface RevenueObligationBasis {
  readonly ssp: bigint;
  readonly method: "point" | "over";
  readonly satisfied: boolean;
  /** 0 to 10,000; 0 for `point`. */
  readonly progressBp: bigint;
}
export interface RevenueRecognitionBasis {
  readonly transactionPrice: bigint;
  readonly obligations: readonly RevenueObligationBasis[];
  readonly received: bigint;
}

/** `total` shared by `weights` (each > 0): floor shares, then a cent each to the largest remainders. */
export function allocateByLargestRemainder(total: bigint, weights: readonly bigint[]): bigint[] {
  const sum = weights.reduce((a, b) => a + b, 0n);
  const shares = weights.map((weight) => (total * weight) / sum);
  const remainders = weights.map((weight, index) => ({ index, rem: (total * weight) % sum }));
  // A stable sort keeps input order among equal remainders.
  remainders.sort((a, b) => (a.rem === b.rem ? 0 : a.rem > b.rem ? -1 : 1));
  let left = total - shares.reduce((a, b) => a + b, 0n);
  for (const { index } of remainders) {
    if (left === 0n) break;
    shares[index] = (shares[index] ?? 0n) + 1n;
    left -= 1n;
  }
  return shares;
}

/** Step 5 for one obligation: all, nothing, or its progress of the allocation rounded once. */
function recognisedOf(row: RevenueObligationBasis, allocated: bigint) {
  if (row.method === "point") return row.satisfied ? allocated : 0n;
  return roundedUnits(allocated * row.progressBp, 10_000n);
}

export type RevenueGapSide = "receivedExceeds" | "recognisedExceeds" | "equal";
const gapSideOf = (gap: bigint): RevenueGapSide =>
  gap > 0n ? "receivedExceeds" : gap < 0n ? "recognisedExceeds" : "equal";

/** One obligation: `satisfied` for `point`, `progressBp` for `over`; no name (D1103 ⑤). */
export type RevenueObligationFigures = {
  readonly index: number;
  readonly ssp: string;
} & (
  | { readonly method: "point"; readonly satisfied: boolean }
  | { readonly method: "over"; readonly progressBp: number }
) & { readonly allocated: string; readonly recognised: string };

/** Exactly these keys, in this order, on the page; the AI context drops `status` (D1103 ⑤). */
export interface RevenueRecognitionFigures {
  readonly status: "ok";
  readonly transactionPrice: string;
  readonly sspTotal: string;
  readonly discount: string;
  readonly obligations: readonly RevenueObligationFigures[];
  readonly recognisedTotal: string;
  readonly received: string;
  readonly gap: string;
  readonly gapSide: RevenueGapSide;
  readonly assumption: "noDueUnpaidConsideration";
}

const money = (cents: bigint) => fixed(cents, 2);

function obligationFigures(
  row: RevenueObligationBasis,
  index: number,
  allocated: bigint,
  recognised: bigint,
): RevenueObligationFigures {
  const performance =
    row.method === "point"
      ? { method: "point" as const, satisfied: row.satisfied }
      : { method: "over" as const, progressBp: Number(row.progressBp) };
  return {
    index: index + 1,
    ssp: money(row.ssp),
    ...performance,
    allocated: money(allocated),
    recognised: money(recognised),
  };
}

/** FA-21's figures from valid cents. */
export function revenueRecognitionShown(basis: RevenueRecognitionBasis): RevenueRecognitionFigures {
  const ssps = basis.obligations.map(({ ssp }) => ssp);
  const sspTotal = ssps.reduce((a, b) => a + b, 0n);
  const allocated = allocateByLargestRemainder(basis.transactionPrice, ssps);
  const recognised = basis.obligations.map((row, i) => recognisedOf(row, allocated[i] ?? 0n));
  const recognisedTotal = recognised.reduce((a, b) => a + b, 0n);
  const gap = basis.received - recognisedTotal;
  return {
    status: "ok",
    transactionPrice: money(basis.transactionPrice),
    sspTotal: money(sspTotal),
    discount: money(sspTotal - basis.transactionPrice),
    obligations: basis.obligations.map((row, i) =>
      obligationFigures(row, i, allocated[i] ?? 0n, recognised[i] ?? 0n),
    ),
    recognisedTotal: money(recognisedTotal),
    received: money(basis.received),
    gap: money(gap),
    gapSide: gapSideOf(gap),
    assumption: "noDueUnpaidConsideration",
  };
}
