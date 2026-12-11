import {
  fa8InventoryCosting,
  fa9InventoryWriteDown,
  fa10ProfitAppropriation,
} from "@erp/core/textbook";

// AUDIT-10 (D1159): the task book's own counterexamples, one per state that gets a new sentence.
// The demo tests, the claims tests and the answer length guard (D990) share them; the textbook
// files stay unchanged.

/** FA6-1: the book and the bank agree with no reconciling item at all. */
export const noItemsBalanced = {
  bookBalance: "50000.00",
  bankBalance: "50000.00",
  bankCreditsNotBooked: [],
  bankDebitsNotBooked: [],
  depositsInTransit: [],
  outstandingPayments: [],
};

/** FA7-4: a single ageing bucket, so there are no rates to compare across ages. */
export const singleBucket = {
  buckets: [{ label: "全部应收账款", balance: "100000.00", rate: "5.00" }],
  existingAllowance: "3000.00",
};

/** FA8-1: opening 200 @ 50.00 and a purchase of 300 @ 52.00, nothing issued. */
export const noIssue = {
  ...fa8InventoryCosting.inputs,
  movements: [{ label: "3/5", kind: "purchase" as const, quantity: "300", unitCost: "52.00" }],
};

/** FA8-1: one unit cost throughout with issues, so the three costs are equal but not 0. */
export const constantPrice = {
  ...fa8InventoryCosting.inputs,
  movements: fa8InventoryCosting.inputs.movements.map((movement) =>
    movement.kind === "purchase" ? { ...movement, unitCost: "50.00" } : movement,
  ),
};

const [pens] = fa9InventoryWriteDown.inputs.items;
/** FA9-2: only the pens, NRV 57000.00 above cost 48000.00, no allowance held. */
export const noImpairment = { items: [pens] };

/** FA9-2: a zero-cost item with NRV −1.00; the allowance is capped at cost, so both are 0.00. */
export const zeroCostNegativeNrv = {
  items: [
    {
      label: "零成本样品",
      cost: "0.00",
      sellingPrice: "1.00",
      costToComplete: "0.00",
      sellingCosts: "2.00",
      existingAllowance: "0.00",
    },
  ],
};

/** FA10-3: the room 200000.00 − 187000.00 = 13000.00 is exactly the 10% of the base drawn. */
export const capExact = {
  ...fa10ProfitAppropriation.inputs,
  statutoryReserveBalance: "187000.00",
};

/** FA10-3 boundary: the balance already at the cap and no rate, so room and reserve are both 0. */
export const capAlreadyFull = {
  ...fa10ProfitAppropriation.inputs,
  statutoryReserveBalance: "200000.00",
  statutoryRate: "0",
};

const deferredTaxBase = {
  taxRate: "25.00",
  accountingProfit: "100000.00",
  nonDeductibleExpenses: "0.00",
  exemptIncome: "0.00",
};

/**
 * FA11-3: two asset items move by −5000.00 and +5000.00, so the asset total does not move although
 * each item does; the liability total is 0.00 throughout.
 */
export const sameSideOffset = {
  ...deferredTaxBase,
  items: [
    {
      item: "receivable" as const,
      openingCarrying: "10000.00",
      openingTaxBase: "30000.00",
      closingCarrying: "10000.00",
      closingTaxBase: "10000.00",
    },
    {
      item: "inventory" as const,
      openingCarrying: "10000.00",
      openingTaxBase: "10000.00",
      closingCarrying: "10000.00",
      closingTaxBase: "30000.00",
    },
  ],
};

/** FA11-3: a deductible and a taxable difference each grow by 20000, both totals move by 5000.00. */
export const offsetZero = {
  ...deferredTaxBase,
  items: [
    {
      item: "receivable" as const,
      openingCarrying: "100000.00",
      openingTaxBase: "100000.00",
      closingCarrying: "100000.00",
      closingTaxBase: "120000.00",
    },
    {
      item: "fixedAsset" as const,
      openingCarrying: "100000.00",
      openingTaxBase: "100000.00",
      closingCarrying: "120000.00",
      closingTaxBase: "100000.00",
    },
  ],
};
