import { fixed, roundedUnits } from "./exact-decimal.ts";
import { allocateByLargestRemainder } from "./revenue-recognition-calc.ts";
import { solveReciprocal } from "./support-allocation-solve.ts";

// FAMA-42 (D1120 ③): MA-17's three methods in whole cents (BigInt: case 7's products pass 2⁵³)
// and the shown layer, both the page's result and the interpret context's (the whitelist is the
// same). Every split is FAMA-41's largest remainder (LR), ties in input order, so each method's
// production totals add up to the support costs. The reciprocal method rounds once, on the
// production totals; its total costs Tᵢ are rounded once for display only.

export interface SupportServiceBasis {
  readonly cost: bigint;
  /** Basis points to each support department in input order; 0 in its own slot. */
  readonly toServices: readonly bigint[];
  readonly toProduction: readonly bigint[];
}
export interface SupportAllocationBasis {
  readonly services: readonly SupportServiceBasis[];
}

const sum = (values: readonly bigint[]) => values.reduce((a, b) => a + b, 0n);
const zeros = (count: number) => Array.from({ length: count }, () => 0n);
const addInto = (totals: bigint[], amounts: readonly bigint[]) =>
  amounts.forEach((amount, k) => {
    totals[k] = (totals[k] ?? 0n) + amount;
  });

/** Each support cost split over production only; services between support departments are ignored. */
function directTotals(basis: SupportAllocationBasis, productionCount: number) {
  const totals = zeros(productionCount);
  for (const row of basis.services)
    addInto(totals, allocateByLargestRemainder(row.cost, row.toProduction));
  return totals;
}

/** In input order: each pool goes to later support departments and production; earlier ones are ignored. */
function stepDownTotals(basis: SupportAllocationBasis, productionCount: number) {
  const received = zeros(basis.services.length);
  const totals = zeros(productionCount);
  const pools: bigint[] = [];
  const ignoredBp: bigint[] = [];
  basis.services.forEach((row, i) => {
    const pool = row.cost + (received[i] ?? 0n);
    const later = row.toServices.slice(i + 1);
    const shares = allocateByLargestRemainder(pool, [...later, ...row.toProduction]);
    addInto(received, [...zeros(i + 1), ...shares.slice(0, later.length)]);
    addInto(totals, shares.slice(later.length));
    pools.push(pool);
    ignoredBp.push(sum(row.toServices.slice(0, i)));
  });
  return { pools, ignoredBp, totals };
}

/** Exact Tᵢ; production's exact shares Nₖ / D split Σc once by LR (none when Σc is 0). */
function reciprocalTotals(basis: SupportAllocationBasis, productionCount: number) {
  const costs = basis.services.map(({ cost }) => cost);
  const solution = solveReciprocal(
    costs,
    basis.services.map(({ toServices }) => toServices),
  );
  const totalCosts = solution.numerators.map((n) => roundedUnits(n, solution.denominator));
  const weights = zeros(productionCount).map((_, k) =>
    sum(
      basis.services.map((row, i) => (solution.numerators[i] ?? 0n) * (row.toProduction[k] ?? 0n)),
    ),
  );
  const costTotal = sum(costs);
  const totals =
    costTotal === 0n ? weights.map(() => 0n) : allocateByLargestRemainder(costTotal, weights);
  return { totalCosts, totals };
}

/** One support department as numbered (S1…), its cost and its shares keyed by S1…S3, P1…P3. */
export interface SupportServiceFigures {
  readonly seq: number;
  readonly cost: string;
  readonly shares: Readonly<Record<string, number>>;
}

/** Exactly these keys on the page; the AI context drops `status` (D1120 ④). */
export interface SupportAllocationFigures {
  readonly status: "ok";
  readonly services: readonly SupportServiceFigures[];
  readonly productionCount: number;
  readonly direct: readonly string[];
  readonly stepDown: {
    readonly pools: readonly string[];
    readonly ignoredBp: readonly number[];
    readonly totals: readonly string[];
  };
  readonly reciprocal: {
    readonly totalCosts: readonly string[];
    readonly totals: readonly string[];
  };
  readonly costTotal: string;
  /** Some support department serves another. */
  readonly mutualServices: boolean;
  /** Whether two methods give every production department the same amount. */
  readonly same: {
    readonly directStep: boolean;
    readonly stepReciprocal: boolean;
    readonly directReciprocal: boolean;
  };
  /** Per support department: another one serves it. */
  readonly receivesService: readonly boolean[];
}

const money = (cents: bigint) => fixed(cents, 2);
const moneys = (values: readonly bigint[]) => values.map(money);
const equal = (a: readonly bigint[], b: readonly bigint[]) => a.every((v, k) => v === b[k]);

function serviceFigures(row: SupportServiceBasis, i: number): SupportServiceFigures {
  const shares: Record<string, number> = {};
  row.toServices.forEach((bp, j) => {
    if (j !== i) shares[`S${j + 1}`] = Number(bp);
  });
  row.toProduction.forEach((bp, k) => {
    shares[`P${k + 1}`] = Number(bp);
  });
  return { seq: i + 1, cost: money(row.cost), shares };
}

/** MA-17's figures from valid cents and basis points. */
export function supportAllocationShown(basis: SupportAllocationBasis): SupportAllocationFigures {
  const productionCount = basis.services[0]?.toProduction.length ?? 0;
  const direct = directTotals(basis, productionCount);
  const step = stepDownTotals(basis, productionCount);
  const reciprocal = reciprocalTotals(basis, productionCount);
  const receivesService = basis.services.map((_, i) =>
    basis.services.some((row) => (row.toServices[i] ?? 0n) > 0n),
  );
  return {
    status: "ok",
    services: basis.services.map(serviceFigures),
    productionCount,
    direct: moneys(direct),
    stepDown: {
      pools: moneys(step.pools),
      ignoredBp: step.ignoredBp.map(Number),
      totals: moneys(step.totals),
    },
    reciprocal: { totalCosts: moneys(reciprocal.totalCosts), totals: moneys(reciprocal.totals) },
    costTotal: money(sum(basis.services.map(({ cost }) => cost))),
    mutualServices: receivesService.some(Boolean),
    same: {
      directStep: equal(direct, step.totals),
      stepReciprocal: equal(step.totals, reciprocal.totals),
      directReciprocal: equal(direct, reciprocal.totals),
    },
    receivesService,
  };
}
