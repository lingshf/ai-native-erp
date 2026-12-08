// FAMA-31 (D1046) AC 2: the invariants of every `ok` result, for the sample, the contrasts, the
// widest context, boundary combinations and fixed-seed random small inputs. Shares are recomputed
// here from the inputs with a rounding of the test's own, never with the code under test.
import { describe, expect, it } from "vitest";
import {
  type ConsolidationEliminationFigures,
  type ConsolidationEliminationInputs,
  calculateConsolidationElimination,
} from "@erp/core/contracts/consolidation-elimination";
import {
  fa13ConsolidationElimination as fa13,
  fa13Contrasts,
  fa13Widest,
} from "@erp/core/textbook";

const MAX = "999999999.99";
/** Decimal text of at most two places as whole hundredths. */
const units = (text: string) => {
  const [whole = "0", part = ""] = text.replace("-", "").split(".");
  const size = BigInt(whole + part.padEnd(2, "0"));
  return text.startsWith("-") ? -size : size;
};
const sign = (n: bigint) => (n > 0n ? 1 : n < 0n ? -1 : 0);
/** Cents × hundredths of a percent (millionths) to cents, half away from zero. */
const roundCents = (millionths: bigint) => {
  const size = millionths < 0n ? -millionths : millionths;
  const rounded = (size + 5_000n) / 10_000n;
  return millionths < 0n ? -rounded : rounded;
};
const share = (amount: bigint, percent: string) => roundCents(amount * units(percent));

function expectBalanced({ entries }: ConsolidationEliminationFigures) {
  for (const { lines } of entries) {
    const total = (side: string) =>
      lines
        .filter((line) => line.side === side)
        .reduce((sum, line) => sum + units(line.amount), 0n);
    expect(total("debit")).toBe(total("credit"));
    for (const { amount } of lines) expect(units(amount) > 0n).toBe(true);
  }
}

function expectParentShares(
  inputs: ConsolidationEliminationInputs,
  r: ConsolidationEliminationFigures,
) {
  const p = inputs.ownershipPercent;
  const opening = units(inputs.subsidiaryOpeningEquity);
  const netIncome = units(inputs.subsidiaryNetIncome);
  const a0 = share(opening, p);
  const a1 = share(opening + netIncome, p);
  const d = share(units(inputs.subsidiaryDividends), p);
  expect(units(r.shareOfNetAssets)).toBe(a0);
  expect(units(r.incomeShare)).toBe(a1 - a0);
  expect(units(r.dividendShare)).toBe(d);
  expect(units(r.costMethodIncome)).toBe(d);
  expect(units(r.nciEnding)).toBe(units(r.subsidiaryEndingEquity) - (a1 - d));
  const roundedShare = share(netIncome, p);
  const gap = units(r.incomeShare) - roundedShare;
  expect(gap >= -1n && gap <= 1n).toBe(true);
  for (const figure of [r.incomeShare, r.nciIncome])
    expect([0, sign(netIncome)]).toContain(sign(units(figure)));
}

function expectNci(inputs: ConsolidationEliminationInputs, r: ConsolidationEliminationFigures) {
  const ending = units(r.subsidiaryEndingEquity);
  const nciEnding = units(r.nciEnding);
  expect(units(r.adjustedInvestment) - units(r.goodwill) + nciEnding).toBe(ending);
  const undistributed = units(inputs.subsidiaryDividends) - units(r.dividendShare);
  expect(nciEnding).toBe(units(r.nciAtAcquisition) + units(r.nciIncome) - undistributed);
  expect(units(r.attributableToParent) + units(r.nciIncome)).toBe(units(r.consolidatedNetIncome));
  expect(nciEnding >= 0n).toBe(true);
  if (ending === 0n) expect(nciEnding).toBe(0n);
  expect(units(r.nciAtAcquisition) >= 0n).toBe(true);
  if (inputs.ownershipPercent !== "100.00") return;
  expect([r.nciAtAcquisition, r.nciEnding, r.nciIncome]).toEqual(["0.00", "0.00", "0.00"]);
  const accounts = r.entries.flatMap(({ lines }) => lines.map(({ account }) => account));
  expect(accounts).not.toContain("nci");
  expect(accounts).not.toContain("nciIncome");
}

/** The dividend share depends on the dividend and the ownership only, not on the net income. */
function expectDividendShareIgnoresIncome(
  inputs: ConsolidationEliminationInputs,
  dividendShare: string,
) {
  const changed =
    inputs.subsidiaryNetIncome === MAX ? "999999999.98" : addCent(inputs.subsidiaryNetIncome);
  const other = calculateConsolidationElimination({ ...inputs, subsidiaryNetIncome: changed });
  if (other.status === "ok") expect(other.dividendShare).toBe(dividendShare);
}
const addCent = (text: string) => {
  const next = units(text) + 1n;
  const size = next < 0n ? -next : next;
  const body = `${size / 100n}.${String(size % 100n).padStart(2, "0")}`;
  return next < 0n ? `-${body}` : body;
};

function expectInvariants(inputs: ConsolidationEliminationInputs) {
  const result = calculateConsolidationElimination(inputs);
  if (result.status !== "ok") throw new Error(`${result.status} result`);
  expectBalanced(result);
  expectParentShares(inputs, result);
  expectNci(inputs, result);
  expectDividendShareIgnoresIncome(inputs, result.dividendShare);
}

const s = fa13.inputs;
const boundaryCombinations: readonly [string, ConsolidationEliminationInputs][] = [
  ["ownership 50.01", { ...s, ownershipPercent: "50.01" }],
  ["ownership 100.00", { ...s, ownershipPercent: "100.00", cost: "10000000.00" }],
  ["nothing unsold", { ...s, unsoldPercent: "0.00" }],
  ["all unsold", { ...s, unsoldPercent: "100.00" }],
  ["sale at cost", { ...s, intraCost: s.intraSales }],
  ["zero opening equity", { ...s, subsidiaryOpeningEquity: "0", subsidiaryDividends: "0" }],
  ["ending equity zero", { ...s, subsidiaryNetIncome: "-9500000.00" }],
  ["cost at its limit", { ...s, cost: MAX }],
  ["parent's own loss at its limit", { ...s, parentOwnIncome: `-${MAX}` }],
];

/** Fixed-seed random small inputs (mulberry32): amounts 0.00–4.00, ownership 50.01–100.00. */
function randomInputs(count: number, seed: number): ConsolidationEliminationInputs[] {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  const between = (low: number, high: number) =>
    (Math.floor(next() * (high - low + 1)) + low) / 100;
  const amount = () => between(0, 400).toFixed(2);
  const signed = () => between(-400, 400).toFixed(2);
  return Array.from({ length: count }, () => ({
    cost: between(1, 400).toFixed(2),
    ownershipPercent: between(5_001, 10_000).toFixed(2),
    subsidiaryOpeningEquity: amount(),
    subsidiaryNetIncome: signed(),
    subsidiaryDividends: amount(),
    parentOwnIncome: signed(),
    intraSales: amount(),
    intraCost: amount(),
    unsoldPercent: between(0, 10_000).toFixed(2),
  }));
}

describe("FA-13 invariants of every ok result", () => {
  it.each([
    ["sample", s],
    ...Object.entries(fa13Contrasts).map(([key, c]): [string, ConsolidationEliminationInputs] => [
      key,
      c.inputs,
    ]),
    ["widest", fa13Widest.inputs],
    ...boundaryCombinations,
  ])("%s", (_, inputs) => expectInvariants(inputs));

  it("fixed-seed random small inputs, the ok ones", () => {
    const ok = randomInputs(2_000, 20_260_131).filter(
      (inputs) => calculateConsolidationElimination(inputs).status === "ok",
    );
    expect(ok.length).toBeGreaterThan(200);
    for (const inputs of ok) expectInvariants(inputs);
  });
});
