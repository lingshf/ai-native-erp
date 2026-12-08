import { fixed } from "./exact-decimal.ts";
import type {
  FairValueInvestmentContextResult,
  FairValueInvestmentFigures,
  FairValueInvestmentStep,
  FvociEquityAccount,
  FvociEquityColumn,
  FvociEquityEntry,
  FvtplAccount,
  FvtplColumn,
  FvtplEntry,
  InvestmentCents,
  InvestmentEntry,
} from "./fair-value-investment-shapes.ts";

// FAMA-35 (D1068): FA-17's shown layer. Both columns are computed from the same inputs in whole
// cents: FVTPL books transaction costs, changes and the disposal gain in profit or loss; FVOCI
// equity adds transaction costs to cost, books changes in OCI and moves the disposal difference and
// the accumulated OCI to retained earnings, never to profit or loss.

/** Whole cents as a two-place string; zero never shows a minus sign. */
export const money = (amount: bigint) => fixed(amount, 2);

type PlannedLine<Account> = readonly ["debit" | "credit", Account, bigint];
const positive = (amount: bigint) => (amount > 0n ? amount : 0n);

/** An entry of its non-zero lines in the planned order (debits first), or none when all are zero. */
function entryOf<Account extends string>(
  step: FairValueInvestmentStep,
  planned: readonly PlannedLine<Account>[],
): InvestmentEntry<Account>[] {
  const lines = planned
    .filter(([, , amount]) => amount > 0n)
    .map(([side, account, amount]) => ({ side, account, amount: money(amount) }));
  return lines.length ? [{ step, lines }] : [];
}

/** A signed amount against an asset: up debits `asset` and credits `other`; down the reverse. */
const swing = <Account extends string>(
  step: FairValueInvestmentStep,
  amount: bigint,
  asset: Account,
  other: Account,
) =>
  entryOf(step, [
    ["debit", asset, positive(amount)],
    ["debit", other, positive(-amount)],
    ["credit", other, positive(amount)],
    ["credit", asset, positive(-amount)],
  ]);

/** Derecognition: bank, the change's balance and the gain against cost (D1068 line order). */
function disposalEntry<Account extends string>(
  accounts: { readonly cost: Account; readonly change: Account; readonly gain: Account },
  price: bigint,
  cost: bigint,
  changeBalance: bigint,
  gain: bigint,
) {
  return entryOf<Account | "bank">("disposal", [
    ["debit", "bank", price],
    ["debit", accounts.change, positive(-changeBalance)],
    ["debit", accounts.gain, positive(-gain)],
    ["credit", accounts.cost, cost],
    ["credit", accounts.change, positive(changeBalance)],
    ["credit", accounts.gain, positive(gain)],
  ]);
}

/** Each period's change from the period before; period 0 is the initial amount. */
const changesFrom = (initial: bigint, fairValues: readonly bigint[]) =>
  fairValues.map((value, index) => value - (index ? (fairValues[index - 1] as bigint) : initial));

/** The FVTPL column and its preview. */
function fvtplOf(inputs: InvestmentCents) {
  const { purchasePrice: cost, transactionCosts: costs, dividends, disposalPrice: price } = inputs;
  const changes = changesFrom(cost, inputs.fairValues);
  const carrying = inputs.fairValues.at(-1) ?? cost;
  const fairValueTotal = carrying - cost;
  const gain = price - carrying;
  const income = dividends + gain - costs;
  const column: FvtplColumn = {
    initialAmount: money(cost),
    transactionCostExpense: money(costs),
    fairValueChangeTotal: money(fairValueTotal),
    dividendIncome: money(dividends),
    disposalGain: money(gain),
    investmentIncomeTotal: money(income),
    profitOrLoss: money(fairValueTotal + income),
  };
  const entries: FvtplEntry[] = [
    ...entryOf<FvtplAccount>("initialRecognition", [
      ["debit", "tradingAssetCost", cost],
      ["debit", "investmentIncome", costs],
      ["credit", "bank", cost + costs],
    ]),
    ...swing<FvtplAccount>(
      "firstFairValueChange",
      changes[0] ?? 0n,
      "tradingAssetFairValueChange",
      "fairValueChangeGain",
    ),
    ...swing<FvtplAccount>("dividends", dividends, "bank", "investmentIncome"),
    ...disposalEntry<FvtplAccount>(
      {
        cost: "tradingAssetCost",
        change: "tradingAssetFairValueChange",
        gain: "investmentIncome",
      },
      price,
      cost,
      fairValueTotal,
      gain,
    ),
  ];
  return { changes, column, entries, profitOrLoss: fairValueTotal + income };
}

/** The FVOCI equity column and its preview. */
function fvociOf(inputs: InvestmentCents) {
  const cost = inputs.purchasePrice + inputs.transactionCosts;
  const { dividends, disposalPrice: price } = inputs;
  const changes = changesFrom(cost, inputs.fairValues);
  const carrying = inputs.fairValues.at(-1) ?? cost;
  const oci = carrying - cost;
  const difference = price - carrying;
  const retained = difference + oci;
  const column: FvociEquityColumn = {
    initialAmount: money(cost),
    ociTotal: money(oci),
    dividendIncome: money(dividends),
    disposalDifference: money(difference),
    ociTransferred: money(oci),
    retainedEarnings: money(retained),
    profitOrLoss: money(dividends),
  };
  const asset = { cost: "fvociEquityCost", change: "fvociEquityFairValueChange" } as const;
  const entries: FvociEquityEntry[] = [
    ...swing<FvociEquityAccount>("initialRecognition", cost, asset.cost, "bank"),
    ...swing<FvociEquityAccount>(
      "firstFairValueChange",
      changes[0] ?? 0n,
      asset.change,
      "otherComprehensiveIncome",
    ),
    ...swing<FvociEquityAccount>("dividends", dividends, "bank", "investmentIncome"),
    ...disposalEntry<FvociEquityAccount>(
      { ...asset, gain: "retainedEarnings" },
      price,
      cost,
      oci,
      difference,
    ),
    ...swing<FvociEquityAccount>(
      "ociTransfer",
      oci,
      "otherComprehensiveIncome",
      "retainedEarnings",
    ),
  ];
  return { changes, column, entries, oci };
}

/** FA-17's shown figures of valid inputs in cents. */
export function fairValueInvestmentShown(inputs: InvestmentCents): FairValueInvestmentFigures {
  const fvtpl = fvtplOf(inputs);
  const fvoci = fvociOf(inputs);
  const cost = inputs.purchasePrice + inputs.transactionCosts;
  const schedule = inputs.fairValues.map((value, index) => ({
    period: index + 1,
    fairValue: money(value),
    fvtplChange: money(fvtpl.changes[index] as bigint),
    fvociChange: money(fvoci.changes[index] as bigint),
    accumulatedOci: money(value - cost),
  }));
  return {
    fairValueRows: schedule.length,
    schedule,
    fvtpl: fvtpl.column,
    fvoci: fvoci.column,
    profitOrLossDifference: money(fvtpl.profitOrLoss - inputs.dividends),
    fvtplEntries: fvtpl.entries,
    fvociEntries: fvoci.entries,
  };
}

/** The context's result: rows 1, 2 and m; every row once when m is three or fewer. */
export function fairValueInvestmentContextResult(
  figures: FairValueInvestmentFigures,
): FairValueInvestmentContextResult {
  const { fairValueRows, schedule, fvtpl, fvoci, profitOrLossDifference } = figures;
  const excerpt =
    schedule.length <= 3 ? schedule : [...schedule.slice(0, 2), ...schedule.slice(-1)];
  return { fairValueRows, excerpt: [...excerpt], fvtpl, fvoci, profitOrLossDifference };
}
