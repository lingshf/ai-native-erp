import type { ProfitAppropriationInputs } from "./profit-appropriation.ts";
import { fixed } from "./exact-decimal.ts";

// FAMA-25 (D994): the figures of FA-10 in whole cents. Statutory first, then discretionary; each
// step rounds its product to the cent (half a cent up) before it meets its limit, and the result is
// the next step's input, so the two reserves together never exceed the appropriation base.

/** A well-formed amount or percentage of at most two places as a whole number of hundredths. */
export function hundredths(value: string): bigint {
  const negative = value.startsWith("-");
  const [integer = "0", fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const size = BigInt(integer + fraction.padEnd(2, "0"));
  return negative ? -size : size;
}
const max = (a: bigint, b: bigint) => (a > b ? a : b);
const min = (a: bigint, b: bigint) => (a < b ? a : b);
const money = (cents: bigint) => fixed(cents, 2);

/** `cents × rate%` to the nearest cent, half a cent up; both are never negative here. */
export function percentOf(cents: bigint, rate: bigint): bigint {
  return (cents * rate + 5_000n) / 10_000n;
}

/** The part of the net profit that makes good a loss brought forward. */
export const lossRecovered = (opening: bigint, netProfit: bigint) =>
  min(max(0n, netProfit), max(0n, -opening));
/** The profit the reserves are drawn from: this year's profit after the loss brought forward. */
export const appropriationBase = (opening: bigint, netProfit: bigint) =>
  max(0n, netProfit + min(0n, opening));
/** How far the statutory reserve may still grow before it reaches its cap. */
export const statutoryRoom = (capRatio: bigint, capital: bigint, balance: bigint) =>
  max(0n, percentOf(capital, capRatio) - balance);

interface Limited {
  readonly amount: bigint;
  /** The limit, not the rate, set the amount. */
  readonly limited: boolean;
}
/** Step 1: the rate's share of the base, at most the room under the cap. */
export function statutoryReserve(base: bigint, rate: bigint, room: bigint): Limited {
  const byRate = percentOf(base, rate);
  return { amount: min(byRate, room), limited: room < byRate };
}
/** Step 2: the rate's share of the base, at most what step 1 left of the base. */
export function discretionaryReserve(base: bigint, rate: bigint, statutory: bigint): Limited {
  const byRate = percentOf(base, rate);
  const left = base - statutory;
  return { amount: min(byRate, left), limited: left < byRate };
}

/** Every figure of FA-10 in cents, in the order of the `result` keys. */
export interface ProfitAppropriationCents {
  readonly lossRecovered: bigint;
  readonly appropriationBase: bigint;
  readonly statutoryRoom: bigint;
  readonly statutoryReserve: bigint;
  readonly statutoryCapped: boolean;
  readonly discretionaryReserve: bigint;
  readonly discretionaryLimited: boolean;
  readonly netProfit: bigint;
  readonly distributable: bigint;
  readonly availableToInvestors: bigint;
  readonly dividends: bigint;
  readonly endingRetained: bigint;
}

/** The figures of well-formed inputs; the whole-set rule reads `availableToInvestors` here. */
export function profitAppropriationCents(
  inputs: ProfitAppropriationInputs,
): ProfitAppropriationCents {
  const opening = hundredths(inputs.openingRetained);
  const netProfit = hundredths(inputs.netProfit);
  const base = appropriationBase(opening, netProfit);
  const room = statutoryRoom(
    hundredths(inputs.statutoryCapRatio),
    hundredths(inputs.registeredCapital),
    hundredths(inputs.statutoryReserveBalance),
  );
  const statutory = statutoryReserve(base, hundredths(inputs.statutoryRate), room);
  const discretionary = discretionaryReserve(
    base,
    hundredths(inputs.discretionaryRate),
    statutory.amount,
  );
  const distributable = opening + netProfit;
  const availableToInvestors = distributable - statutory.amount - discretionary.amount;
  const dividends = hundredths(inputs.dividends);
  return {
    lossRecovered: lossRecovered(opening, netProfit),
    appropriationBase: base,
    statutoryRoom: room,
    statutoryReserve: statutory.amount,
    statutoryCapped: statutory.limited,
    discretionaryReserve: discretionary.amount,
    discretionaryLimited: discretionary.limited,
    netProfit,
    distributable,
    availableToInvestors,
    dividends,
    endingRetained: availableToInvestors - dividends,
  };
}

/** Account names only, as fixed keys; the page shows them in its language (D994). */
export const profitAppropriationEntryAccounts = [
  "currentYearProfit",
  "undistributedProfit",
  "statutoryAppropriation",
  "statutorySurplusReserve",
  "discretionaryAppropriation",
  "discretionarySurplusReserve",
  "dividendAppropriation",
  "dividendsPayable",
] as const;
export type ProfitAppropriationAccount = (typeof profitAppropriationEntryAccounts)[number];
export type ProfitAppropriationEntryKind =
  | "closeProfit"
  | "statutoryReserve"
  | "discretionaryReserve"
  | "dividends"
  | "transferToUndistributed";
export interface ProfitAppropriationEntryLine {
  readonly account: ProfitAppropriationAccount;
  /** One side holds the amount, the other is null. */
  readonly debit: string | null;
  readonly credit: string | null;
}
export interface ProfitAppropriationEntry {
  readonly kind: ProfitAppropriationEntryKind;
  readonly lines: readonly ProfitAppropriationEntryLine[];
}

const debit = (account: ProfitAppropriationAccount, cents: bigint) =>
  ({ account, debit: money(cents), credit: null }) as const;
const credit = (account: ProfitAppropriationAccount, cents: bigint) =>
  ({ account, debit: null, credit: money(cents) }) as const;
/** A debit and a credit of one amount; none when the amount is zero. */
function pair(
  kind: ProfitAppropriationEntryKind,
  from: ProfitAppropriationAccount,
  to: ProfitAppropriationAccount,
  cents: bigint,
): ProfitAppropriationEntry[] {
  return cents === 0n ? [] : [{ kind, lines: [debit(from, cents), credit(to, cents)] }];
}

/** Closing the year's profit; a loss swaps the two sides. */
function closeProfitEntry(netProfit: bigint): ProfitAppropriationEntry[] {
  return netProfit < 0n
    ? pair("closeProfit", "undistributedProfit", "currentYearProfit", -netProfit)
    : pair("closeProfit", "currentYearProfit", "undistributedProfit", netProfit);
}

/** The appropriation sub-accounts emptied into the undistributed profit. */
function transferEntry(figures: ProfitAppropriationCents): ProfitAppropriationEntry[] {
  const parts = [
    ["statutoryAppropriation", figures.statutoryReserve],
    ["discretionaryAppropriation", figures.discretionaryReserve],
    ["dividendAppropriation", figures.dividends],
  ] as const;
  const shown = parts.filter(([, cents]) => cents !== 0n);
  const total = shown.reduce((sum, [, cents]) => sum + cents, 0n);
  if (total === 0n) return [];
  const credits = shown.map(([account, cents]) => credit(account, cents));
  return [
    { kind: "transferToUndistributed", lines: [debit("undistributedProfit", total), ...credits] },
  ];
}

/** The journal preview in the task book's order; never posted (D994). */
export function profitAppropriationEntries(
  figures: ProfitAppropriationCents,
): ProfitAppropriationEntry[] {
  return [
    ...closeProfitEntry(figures.netProfit),
    ...pair(
      "statutoryReserve",
      "statutoryAppropriation",
      "statutorySurplusReserve",
      figures.statutoryReserve,
    ),
    ...pair(
      "discretionaryReserve",
      "discretionaryAppropriation",
      "discretionarySurplusReserve",
      figures.discretionaryReserve,
    ),
    ...pair("dividends", "dividendAppropriation", "dividendsPayable", figures.dividends),
    ...transferEntry(figures),
  ];
}

/** The keys and their order are fixed by the task book (FAMA-25 `result`). */
export interface ProfitAppropriationFigures {
  readonly status: "value";
  readonly lossRecovered: string;
  readonly appropriationBase: string;
  readonly statutoryRoom: string;
  readonly statutoryReserve: string;
  readonly statutoryCapped: boolean;
  readonly discretionaryReserve: string;
  readonly discretionaryLimited: boolean;
  readonly distributable: string;
  readonly availableToInvestors: string;
  readonly dividends: string;
  readonly endingRetained: string;
  readonly entries: readonly ProfitAppropriationEntry[];
}

/** Every figure of FA-10 as shown, for inputs that pass every rule. */
export function profitAppropriationFigures(
  inputs: ProfitAppropriationInputs,
): ProfitAppropriationFigures {
  const figures = profitAppropriationCents(inputs);
  return {
    status: "value",
    lossRecovered: money(figures.lossRecovered),
    appropriationBase: money(figures.appropriationBase),
    statutoryRoom: money(figures.statutoryRoom),
    statutoryReserve: money(figures.statutoryReserve),
    statutoryCapped: figures.statutoryCapped,
    discretionaryReserve: money(figures.discretionaryReserve),
    discretionaryLimited: figures.discretionaryLimited,
    distributable: money(figures.distributable),
    availableToInvestors: money(figures.availableToInvestors),
    dividends: money(figures.dividends),
    endingRetained: money(figures.endingRetained),
    entries: profitAppropriationEntries(figures),
  };
}
