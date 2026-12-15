// FA-30 (FAMA-59, D1225): the task book's contrasts a–i, w1 and w2 (n1–n5 are the field errors in
// fa30-debt-restructuring.ts) and the 18-cell grid, every figure by hand and checked by an
// exact-fraction script (D841, rule 34). The grid alone witnesses all 18 combinations of method ×
// creditor claim × debtor claim; each cell is a hand-written creditor row crossed with a
// hand-written debtor row, so nothing is computed by the system under test.
import type { DebtRestructuringContrast } from "./debt-restructuring-types.ts";
import {
  type Fa30CreditorRow,
  type Fa30DebtorRow,
  fa30Expectation as expect,
  fa30Equity,
  withFa30,
} from "./fa30-debt-restructuring.ts";

const sampleCreditor: Fa30CreditorRow = ["900000.00", "870000.00", "-40000.00"];
const sampleDebtor: Fa30DebtorRow = ["300000.00"];
const caseADebtor: Fa30DebtorRow = ["860000.00", "200000.00", "660000.00", "140000.00"];
const MAX_AMOUNT = "999999999.99";
const MAX_FEES = "99999999.99";

export const fa30Contrasts = {
  // a. Debt to equity: 200,000 shares of par 1.00 at 4.30; the debtor credits investment income.
  equity: {
    inputs: fa30Equity(),
    expected: expect(sampleCreditor, caseADebtor, { creditor: "loss", debtor: "gain" }),
  },
  // b. A larger allowance turns the creditor's loss into a gain of 20,000.00.
  creditorGain: {
    inputs: withFa30({ allowance: "160000.00" }),
    expected: expect(["840000.00", "870000.00", "20000.00"], sampleDebtor, {
      creditor: "gain",
      debtor: "gain",
    }),
  },
  // c. Fair value equals the carrying amount: no investment income.
  creditorNone: {
    inputs: withFa30({ allowance: "140000.00" }),
    expected: expect(["860000.00", "870000.00", "0.00"], sampleDebtor, {
      creditor: "none",
      debtor: "gain",
    }),
  },
  // d. Inventory carried at the debt's amount: the debtor has no gain or loss.
  debtorNone: {
    inputs: withFa30({ inventoryCarrying: "1000000.00" }),
    expected: expect(sampleCreditor, ["0.00"], { creditor: "loss", debtor: "none" }),
  },
  // e. Inventory carried above the debt: the debtor loses 50,000.00.
  debtorLoss: {
    inputs: withFa30({ inventoryCarrying: "1050000.00" }),
    expected: expect(sampleCreditor, ["-50000.00"], { creditor: "loss", debtor: "loss" }),
  },
  // f. Shares worth more than the debt: the debtor debits investment income 60,000.00.
  equityLoss: {
    inputs: fa30Equity({ sharePrice: "5.30" }),
    expected: expect(sampleCreditor, ["1060000.00", "200000.00", "860000.00", "-60000.00"], {
      creditor: "loss",
      debtor: "loss",
    }),
  },
  // g. Shares worth exactly the debt.
  equityNone: {
    inputs: fa30Equity({ sharePrice: "5.00" }),
    expected: expect(sampleCreditor, ["1000000.00", "200000.00", "800000.00", "0.00"], {
      creditor: "loss",
      debtor: "none",
    }),
  },
  // h. No fees: the cost is the claim's fair value alone.
  noFees: {
    inputs: withFa30({ fees: "0" }),
    expected: expect(["900000.00", "860000.00", "-40000.00"], sampleDebtor, {
      creditor: "loss",
      debtor: "gain",
    }),
  },
  // i. No allowance: the whole 140,000.00 is the creditor's loss.
  noAllowance: {
    inputs: withFa30({ allowance: "0" }),
    expected: expect(["1000000.00", "870000.00", "-140000.00"], sampleDebtor, {
      creditor: "loss",
      debtor: "gain",
    }),
  },
  // w1. The widest equity figures: N × S reaches 10^16 cents, beyond 2^53.
  widestEquity: {
    inputs: fa30Equity({
      balance: "0.01",
      allowance: "0",
      fairValue: "0.01",
      fees: MAX_FEES,
      shares: "1000000000",
      parValue: "0.01",
      sharePrice: "99999.99",
    }),
    expected: expect(
      ["0.01", "100000000.00", "0.00"],
      ["99999990000000.00", "10000000.00", "99999980000000.00", "-99999989999999.99"],
      { creditor: "none", debtor: "loss" },
    ),
  },
  // w2. The widest asset figures: a fully provided claim at its full fair value.
  widestAsset: {
    inputs: withFa30({
      balance: MAX_AMOUNT,
      allowance: MAX_AMOUNT,
      fairValue: MAX_AMOUNT,
      fees: MAX_FEES,
      inventoryCarrying: "0.01",
    }),
    expected: expect(["0.00", "1099999999.98", MAX_AMOUNT], ["999999999.98"], {
      creditor: "gain",
      debtor: "gain",
    }),
  },
} as const satisfies Record<string, DebtRestructuringContrast>;

type Outcome = "loss" | "none" | "gain";
/** The grid's creditor rows: A with the creditor row it gives. */
const creditorRows: readonly (readonly [string, Fa30CreditorRow, Outcome])[] = [
  ["100000.00", sampleCreditor, "loss"],
  ["140000.00", ["860000.00", "870000.00", "0.00"], "none"],
  ["160000.00", ["840000.00", "870000.00", "20000.00"], "gain"],
];
type DebtorCell = readonly [DebtRestructuringContrast["inputs"], Fa30DebtorRow, Outcome];
/** The grid's debtor columns: three of each method, by K or S. */
const debtorColumns: readonly DebtorCell[] = [
  [withFa30({}), sampleDebtor, "gain"],
  [withFa30({ inventoryCarrying: "1000000.00" }), ["0.00"], "none"],
  [withFa30({ inventoryCarrying: "1050000.00" }), ["-50000.00"], "loss"],
  [fa30Equity(), caseADebtor, "gain"],
  [fa30Equity({ sharePrice: "5.00" }), ["1000000.00", "200000.00", "800000.00", "0.00"], "none"],
  [
    fa30Equity({ sharePrice: "5.30" }),
    ["1060000.00", "200000.00", "860000.00", "-60000.00"],
    "loss",
  ],
];

/** The 18-cell grid (D1225 ②): every creditor row with every debtor column. */
export const fa30Grid: readonly DebtRestructuringContrast[] = creditorRows.flatMap(
  ([allowance, creditor, creditorClaim]) =>
    debtorColumns.map(([inputs, debtor, debtorClaim]) => ({
      inputs: { ...inputs, allowance },
      expected: expect(creditor, debtor, { creditor: creditorClaim, debtor: debtorClaim }),
    })),
);
