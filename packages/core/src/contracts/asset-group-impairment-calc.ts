import {
  type AssetGroupImpairmentClaims,
  assetGroupImpairmentClaims,
} from "./asset-group-impairment-claims.ts";
import { fixed, roundedUnits } from "./exact-decimal.ts";

// FAMA-55 (D1192 ②): FA-28's exact calculation in whole cents. The recoverable amount is the
// higher of GNF and PV; the shortfall L = max(0, G + ΣCA − RA) goes first to goodwill, then to the
// assets by carrying amount in rounds. An asset whose exact share R·CA_i / S exceeds what it can
// bear (cap_i = CA_i − its floor) bears only cap_i, decided by comparing integers; the rest is
// shared again among the others. The last round spreads by cumulative rounding. What no asset can
// bear is left unallocated and not recognised. The claim gate is called once.

/** A valid input in whole cents; null is a net fair value that cannot be measured. */
export interface AssetGroupImpairmentUnits {
  readonly goodwill: bigint;
  readonly groupNetFairValue: bigint | null;
  readonly valueInUse: bigint;
  readonly assets: readonly { readonly carrying: bigint; readonly netFairValue: bigint | null }[];
}

/** Whether an asset reached its limit; `noRoom` when its floor is not below its carrying amount. */
export type AssetLimit = "none" | "capped" | "noRoom";

/** One asset row as decimal strings to the cent. */
export interface AssetGroupImpairmentRow {
  readonly carrying: string;
  /** Its net fair value, null when it cannot be measured (shown as "—"). */
  readonly floor: string | null;
  readonly loss: string;
  readonly after: string;
  readonly limit: AssetLimit;
}

/** The summary line; `loss` is the shortfall before allocation, not the impairment recognised. */
export interface AssetGroupImpairmentSummary {
  readonly recoverable: string;
  readonly groupCarrying: string;
  readonly loss: string;
  readonly goodwillLoss: string;
  readonly assetLossTotal: string;
  readonly unallocated: string;
  readonly assetCount: number;
}

export interface AssetGroupImpairmentFigures extends AssetGroupImpairmentSummary {
  readonly status: "calculated";
  readonly rows: readonly AssetGroupImpairmentRow[];
  /** The allocation rounds taken, 0 when nothing is left for the assets. */
  readonly rounds: number;
  readonly claims: AssetGroupImpairmentClaims;
}

/** An asset still open to allocation: its place, carrying amount and what it can bear. */
interface Slot {
  readonly at: number;
  readonly carrying: bigint;
  readonly cap: bigint;
}
interface Allocation {
  readonly losses: readonly bigint[];
  readonly capped: readonly boolean[];
  readonly unallocated: bigint;
  readonly rounds: number;
}

const money = (cents: bigint) => fixed(cents, 2);
const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);
const max = (a: bigint, b: bigint) => (a > b ? a : b);
const min = (a: bigint, b: bigint) => (a < b ? a : b);

/** `rest` over `open` by carrying amount, cumulative rounding in input order. */
function spread(rest: bigint, open: readonly Slot[]): bigint[] {
  const total = sum(open.map((slot) => slot.carrying));
  let running = 0n;
  let before = 0n;
  return open.map((slot) => {
    running += slot.carrying;
    const upTo = roundedUnits(rest * running, total);
    const share = upTo - before;
    before = upTo;
    return share;
  });
}

/** Step 5: the rounds of allocation; capped assets bear exactly their cap. */
function allocate(remainder: bigint, slots: readonly Slot[]): Allocation {
  const losses = slots.map(() => 0n);
  const capped = slots.map(() => false);
  let open = slots;
  let rest = remainder;
  let rounds = 0;
  while (rest > 0n && open.length > 0) {
    rounds += 1;
    const total = sum(open.map((slot) => slot.carrying));
    const hit = open.filter((slot) => rest * slot.carrying > slot.cap * total);
    if (hit.length === 0) {
      spread(rest, open).forEach((share, index) => {
        losses[open[index]?.at ?? 0] = share;
      });
      rest = 0n;
      break;
    }
    for (const slot of hit) {
      losses[slot.at] = slot.cap;
      capped[slot.at] = true;
      rest -= slot.cap;
    }
    open = open.filter((slot) => !capped[slot.at]);
  }
  return { losses, capped, unallocated: rest, rounds };
}

function rowOf(units: AssetGroupImpairmentUnits, slots: readonly Slot[], allocation: Allocation) {
  return units.assets.map(({ carrying, netFairValue }, at): AssetGroupImpairmentRow => {
    const loss = allocation.losses[at] ?? 0n;
    const noRoom = slots[at]?.cap === 0n;
    const limit = allocation.capped[at] ? (noRoom ? "noRoom" : "capped") : "none";
    return {
      carrying: money(carrying),
      floor: netFairValue === null ? null : money(netFairValue),
      loss: money(loss),
      after: money(carrying - loss),
      limit,
    };
  });
}

/** FA-28's summary, rows and claims from a valid input with at least one asset. */
export function assetGroupImpairmentFigures(
  units: AssetGroupImpairmentUnits,
): AssetGroupImpairmentFigures {
  const { goodwill, groupNetFairValue, valueInUse } = units;
  const recoverable = groupNetFairValue === null ? valueInUse : max(groupNetFairValue, valueInUse);
  const groupCarrying = goodwill + sum(units.assets.map((asset) => asset.carrying));
  const loss = max(0n, groupCarrying - recoverable);
  const goodwillLoss = min(loss, goodwill);
  const slots = units.assets.map(({ carrying, netFairValue }, at) => ({
    at,
    carrying,
    cap: max(0n, carrying - max(netFairValue ?? 0n, 0n)),
  }));
  const allocation = allocate(loss - goodwillLoss, slots);
  const cappedCount = allocation.capped.filter(Boolean).length;
  return {
    status: "calculated",
    recoverable: money(recoverable),
    groupCarrying: money(groupCarrying),
    loss: money(loss),
    goodwillLoss: money(goodwillLoss),
    assetLossTotal: money(sum(allocation.losses)),
    unallocated: money(allocation.unallocated),
    assetCount: units.assets.length,
    rows: rowOf(units, slots, allocation),
    rounds: allocation.rounds,
    claims: assetGroupImpairmentClaims({
      groupNetFairValue,
      valueInUse,
      goodwill,
      loss,
      cappedCount,
      unallocated: allocation.unallocated,
    }),
  };
}
