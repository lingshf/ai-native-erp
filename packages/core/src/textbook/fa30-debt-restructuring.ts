// FA-30 (FAMA-59, D1225): debt restructuring (CAS 12, 2019). 乙公司 owes 甲公司 1,000,000.00 on
// account; 甲 holds a bad debt allowance of 100,000.00. 乙 settles with inventory of carrying amount
// 700,000.00; the claim's fair value is 860,000.00 and 甲 pays 10,000.00 of related fees. 甲's
// inventory costs 860,000 + 10,000 = 870,000.00 and its investment loss is 900,000 − 860,000 =
// 40,000.00; 乙's other income (debt restructuring gains) is 1,000,000 − 700,000 = 300,000.00.
// VAT excluded. Own data in the style of textbook examples (CPA 会计's debt restructuring
// chapter); every expected value is a hand-calculated constant checked by an exact-fraction
// script, never computed by the system under test (D841).
import type {
  DebtRestructuringExpectation,
  DebtRestructuringFieldErrorCase,
  DebtRestructuringSampleAsset,
  DebtRestructuringSampleClaims,
  DebtRestructuringSampleDebtor,
  DebtRestructuringSampleEquity,
  DebtRestructuringScenario,
} from "./debt-restructuring-types.ts";

export const fa30Inputs = {
  method: "asset",
  balance: "1000000.00",
  allowance: "100000.00",
  fairValue: "860000.00",
  fees: "10000.00",
  inventoryCarrying: "700000.00",
} as const satisfies DebtRestructuringSampleAsset;

type AssetChange = Partial<Omit<DebtRestructuringSampleAsset, "method">>;
type EquityChange = Partial<Omit<DebtRestructuringSampleEquity, "method">>;

/** The sample with some fields changed; the contrasts and the tests change only what they say. */
export const withFa30 = (change: AssetChange): DebtRestructuringSampleAsset => ({
  ...fa30Inputs,
  ...change,
});

/** Case a: the sample's claim settled by 200,000 shares of par 1.00 at 4.30, then the changes. */
export function fa30Equity(change: EquityChange = {}): DebtRestructuringSampleEquity {
  const { balance, allowance, fairValue, fees } = fa30Inputs;
  const shares = { shares: "200000", parValue: "1.00", sharePrice: "4.30" };
  return { method: "equity", balance, allowance, fairValue, fees, ...shares, ...change };
}

/** The creditor as [carrying, cost, gain]. */
export type Fa30CreditorRow = readonly [string, string, string];
/** The debtor as [gain], or [fair value, share capital, premium, gain]. */
export type Fa30DebtorRow = readonly [string] | readonly [string, string, string, string];

const debtorOf = (row: Fa30DebtorRow): DebtRestructuringSampleDebtor => {
  if (row.length === 1) return { gain: row[0] };
  const [fairValue, shareCapital, premium, gain] = row;
  return { fairValue, shareCapital, premium, gain };
};

/** A result from its rows and the claims; the method follows from the debtor row's length. */
export function fa30Expectation(
  [carrying, cost, gain]: Fa30CreditorRow,
  debtor: Fa30DebtorRow,
  claims: DebtRestructuringSampleClaims,
): DebtRestructuringExpectation {
  return {
    status: "calculated",
    method: debtor.length === 1 ? "asset" : "equity",
    creditor: { carrying, cost, gain },
    debtor: debtorOf(debtor),
    claims,
  };
}

export const fa30DebtRestructuring: DebtRestructuringScenario = {
  id: "FA-30",
  title: "债务重组 / Debt restructuring",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["债务重组"] }],
  inputs: fa30Inputs,
  expected: fa30Expectation(["900000.00", "870000.00", "-40000.00"], ["300000.00"], {
    creditor: "loss",
    debtor: "gain",
  }),
  entries: {
    creditor: [
      ["inventory", "debit", "870000.00"],
      ["badDebtAllowance", "debit", "100000.00"],
      ["investmentIncome", "debit", "40000.00"],
      ["accountsReceivable", "credit", "1000000.00"],
      ["bankDeposits", "credit", "10000.00"],
    ],
    debtor: [
      ["accountsPayable", "debit", "1000000.00"],
      ["inventory", "credit", "700000.00"],
      ["otherIncome", "credit", "300000.00"],
    ],
  },
};

/** Cases n1–n5: the inputs and every issue they raise, in Tab order. */
export const fa30FieldErrors: readonly DebtRestructuringFieldErrorCase[] = [
  {
    inputs: withFa30({
      balance: "",
      allowance: "1.005",
      fairValue: "0",
      fees: "100000000.00",
      inventoryCarrying: "1000000000.00",
    }),
    issues: [
      "balance required",
      "allowance invalid",
      "fairValue out_of_range",
      "fees out_of_range",
      "inventoryCarrying out_of_range",
    ],
  },
  {
    inputs: withFa30({ allowance: "1000000.01", fairValue: "1000000.01" }),
    issues: ["allowance allowance_over_balance", "fairValue fair_value_over_balance"],
  },
  { inputs: fa30Equity({ parValue: "5.00" }), issues: ["parValue premium_negative"] },
  { inputs: withFa30({ balance: "800000.00" }), issues: ["fairValue fair_value_over_balance"] },
  {
    inputs: fa30Equity({ shares: "1.5", parValue: "100.01", sharePrice: "" }),
    issues: ["shares invalid", "parValue out_of_range", "sharePrice required"],
  },
];
