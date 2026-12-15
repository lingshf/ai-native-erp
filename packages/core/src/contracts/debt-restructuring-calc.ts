import { fixed } from "./exact-decimal.ts";
import {
  type DebtRestructuringClaims,
  debtRestructuringClaims,
} from "./debt-restructuring-claims.ts";
import type {
  DebtRestructuringMethod,
  DebtRestructuringUnits,
} from "./debt-restructuring-fields.ts";

// FAMA-59 (D1225 ②): FA-30's exact calculation (CAS 12, 2019). Amounts are whole cents, all
// BigInt: N × S reaches about 10^17 cents, beyond 2^53. There is no division and no rounding.
// The creditor's cost is F + T and its gain F − (B − A); the debtor's gain is B − K, or B − N × S
// when the debt becomes shares. The claim gate is called once.

/** The creditor's figures in yuan; a negative gain is a loss. */
export interface DebtRestructuringCreditor {
  readonly carrying: string;
  readonly cost: string;
  readonly gain: string;
}
/** The debtor's figures in yuan: the gain alone, or with the shares issued. */
export type DebtRestructuringDebtor =
  | { readonly gain: string }
  | {
      readonly fairValue: string;
      readonly shareCapital: string;
      readonly premium: string;
      readonly gain: string;
    };

export type DebtRestructuringAccount =
  | "inventory"
  | "longTermEquityInvestment"
  | "badDebtAllowance"
  | "investmentIncome"
  | "accountsReceivable"
  | "bankDeposits"
  | "accountsPayable"
  | "otherIncome"
  | "shareCapital"
  | "sharePremium";
/** One line of an entry preview; the amount is never zero and has no sign. */
export interface DebtRestructuringEntryLine {
  readonly account: DebtRestructuringAccount;
  readonly side: "debit" | "credit";
  readonly amount: string;
}

/** Every shown figure as a decimal string, both sides' entry previews and the claims. */
export interface DebtRestructuringFigures {
  readonly status: "calculated";
  readonly method: DebtRestructuringMethod;
  readonly creditor: DebtRestructuringCreditor;
  readonly debtor: DebtRestructuringDebtor;
  readonly entries: {
    readonly creditor: readonly DebtRestructuringEntryLine[];
    readonly debtor: readonly DebtRestructuringEntryLine[];
  };
  readonly claims: DebtRestructuringClaims;
}

const yuan = (cents: bigint) => fixed(cents, 2);
type Line = readonly [DebtRestructuringAccount, bigint];

/** Lines whose amount is zero are left out; a negative amount goes to the other side. */
function entry(debits: readonly Line[], credits: readonly Line[]): DebtRestructuringEntryLine[] {
  const line =
    (side: "debit" | "credit") =>
    ([account, cents]: Line): DebtRestructuringEntryLine[] => {
      if (cents === 0n) return [];
      const flipped = side === "debit" ? "credit" : "debit";
      return [
        { account, side: cents > 0n ? side : flipped, amount: yuan(cents < 0n ? -cents : cents) },
      ];
    };
  return [...debits.flatMap(line("debit")), ...credits.flatMap(line("credit"))];
}

/** The debtor's side: the gain, the shares' figures and the entry's credit lines. */
function debtorSide(units: DebtRestructuringUnits) {
  if (units.method === "asset") {
    const gain = units.balance - units.inventoryCarrying;
    const credits: Line[] = [
      ["inventory", units.inventoryCarrying],
      ["otherIncome", gain],
    ];
    return { gain, figures: { gain: yuan(gain) }, credits };
  }
  const fairValue = units.shares * units.sharePrice;
  const shareCapital = units.shares * units.parValue;
  const gain = units.balance - fairValue;
  const credits: Line[] = [
    ["shareCapital", shareCapital],
    ["sharePremium", fairValue - shareCapital],
    ["investmentIncome", gain],
  ];
  const figures = {
    fairValue: yuan(fairValue),
    shareCapital: yuan(shareCapital),
    premium: yuan(fairValue - shareCapital),
    gain: yuan(gain),
  };
  return { gain, figures, credits };
}

/** FA-30's figures, entries and claims from a valid input. */
export function debtRestructuringFigures(units: DebtRestructuringUnits): DebtRestructuringFigures {
  const carrying = units.balance - units.allowance;
  const cost = units.fairValue + units.fees;
  const creditorGain = units.fairValue - carrying;
  const debtor = debtorSide(units);
  const received = units.method === "asset" ? "inventory" : "longTermEquityInvestment";
  return {
    status: "calculated",
    method: units.method,
    creditor: { carrying: yuan(carrying), cost: yuan(cost), gain: yuan(creditorGain) },
    debtor: debtor.figures,
    entries: {
      creditor: entry(
        [
          [received, cost],
          ["badDebtAllowance", units.allowance],
          ["investmentIncome", -creditorGain],
        ],
        [
          ["accountsReceivable", units.balance],
          ["bankDeposits", units.fees],
        ],
      ),
      debtor: entry([["accountsPayable", units.balance]], debtor.credits),
    },
    claims: debtRestructuringClaims({ creditorGain, debtorGain: debtor.gain }),
  };
}
