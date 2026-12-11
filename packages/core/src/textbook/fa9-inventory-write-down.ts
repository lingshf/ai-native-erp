// FA-9 (FAMA-22, D979): the year-end write-down of inventory to the lower of cost and net
// realizable value, item by item. Own data in the style of textbook examples; every expected value
// is a hand-calculated constant, never computed by the system under test (D841). The textbook
// layer cannot import contracts, so the shapes below mirror contracts/inventory-write-down.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

interface WriteDownItem {
  readonly label: string;
  readonly cost: string;
  readonly sellingPrice: string;
  readonly costToComplete: string;
  readonly sellingCosts: string;
  readonly existingAllowance: string;
}
export interface InventoryWriteDownSampleInputs {
  readonly items: readonly WriteDownItem[];
}
interface Adjustment {
  readonly direction: "provision" | "reversal" | "none";
  readonly amount: string;
}
interface ItemExpectation {
  readonly label: string;
  readonly cost: string;
  readonly netRealizableValue: string;
  readonly requiredAllowance: string;
  readonly existingAllowance: string;
  readonly adjustment: Adjustment;
  readonly carryingAmount: string;
  readonly nrvBelowZero: boolean;
}
/** Keys and order as the scope's `result`; two-place strings without separators. */
export interface InventoryWriteDownExpectation {
  readonly status: "value";
  readonly items: readonly ItemExpectation[];
  readonly totals: Omit<ItemExpectation, "label" | "nrvBelowZero">;
  readonly aggregateShortfall: string;
}
export interface InventoryWriteDownScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's rows and the `inventoryWriteDown` scope's inputs, as decimal strings. */
  readonly inputs: InventoryWriteDownSampleInputs;
  readonly expected: InventoryWriteDownExpectation;
}

const pens = {
  label: "钢笔礼盒",
  cost: "48000.00",
  sellingPrice: "60000.00",
  costToComplete: "0.00",
  sellingCosts: "3000.00",
  existingAllowance: "0.00",
};
const calendars = {
  label: "过季台历",
  cost: "36000.00",
  sellingPrice: "30000.00",
  costToComplete: "0.00",
  sellingCosts: "1836.45",
  existingAllowance: "2000.00",
};
const notebooks = {
  label: "待装订笔记本",
  cost: "25000.00",
  sellingPrice: "32000.00",
  costToComplete: "4500.00",
  sellingCosts: "1600.00",
  existingAllowance: "3000.00",
};
const none = { direction: "none", amount: "0.00" } as const;
// 60,000 − 0 − 3,000 = 57,000 ≥ 48,000: no allowance needed.
const pensExpected = {
  label: "钢笔礼盒",
  cost: "48000.00",
  netRealizableValue: "57000.00",
  requiredAllowance: "0.00",
  existingAllowance: "0.00",
  adjustment: none,
  carryingAmount: "48000.00",
  nrvBelowZero: false,
};
// 30,000 − 0 − 1,836.45 = 28,163.55; 36,000 − 28,163.55 = 7,836.45; less 2,000 held = 5,836.45.
const calendarsExpected = {
  label: "过季台历",
  cost: "36000.00",
  netRealizableValue: "28163.55",
  requiredAllowance: "7836.45",
  existingAllowance: "2000.00",
  adjustment: { direction: "provision", amount: "5836.45" },
  carryingAmount: "28163.55",
  nrvBelowZero: false,
} as const;
// 32,000 − 4,500 − 1,600 = 25,900 ≥ 25,000: the 3,000 held is reversed in full.
const notebooksExpected = {
  label: "待装订笔记本",
  cost: "25000.00",
  netRealizableValue: "25900.00",
  requiredAllowance: "0.00",
  existingAllowance: "3000.00",
  adjustment: { direction: "reversal", amount: "3000.00" },
  carryingAmount: "25000.00",
  nrvBelowZero: false,
} as const;

export const fa9InventoryWriteDown: InventoryWriteDownScenario = {
  id: "FA-9",
  title: "存货跌价准备（成本与可变现净值孰低） / Inventory write-down (lower of cost and NRV)",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["10 Inventory"] },
    { book: "chuji-shiwu", chapters: ["流动资产（存货期末计量）"] },
    { book: "cpa-kuaiji", chapters: ["第二章 存货（期末计量）"] },
  ],
  inputs: { items: [pens, calendars, notebooks] },
  expected: {
    status: "value",
    items: [pensExpected, calendarsExpected, notebooksExpected],
    totals: {
      cost: "109000.00",
      netRealizableValue: "111063.55",
      requiredAllowance: "7836.45",
      existingAllowance: "5000.00",
      // 7,836.45 − 5,000.00
      adjustment: { direction: "provision", amount: "2836.45" },
      carryingAmount: "101163.55",
    },
    // 109,000.00 < 111,063.55: the totals alone would show no shortfall.
    aggregateShortfall: "0.00",
  },
};

/** The two journal previews of FA-9 (preview only; nothing is posted). */
export const fa9JournalPreview = [
  { label: "过季台历", debit: "资产减值损失", credit: "存货跌价准备", amount: "5836.45" },
  { label: "待装订笔记本", debit: "存货跌价准备", credit: "资产减值损失", amount: "3000.00" },
] as const;

type Contrast = { inputs: InventoryWriteDownSampleInputs; expected: InventoryWriteDownExpectation };
const base = fa9InventoryWriteDown.expected;
const damaged = {
  label: "残损样品",
  cost: "5000.00",
  sellingPrice: "1000.00",
  costToComplete: "800.00",
  sellingCosts: "400.00",
  existingAllowance: "0.00",
};
/** What the netOffset contrast's two items share; they differ in selling price and allowance. */
const offsetItem = { cost: "100000.00", costToComplete: "0.00", sellingCosts: "0.00" };

/** The task book's four contrasts, each changing one thing, and D1145's netOffset (shown layer). */
export const fa9Contrasts = {
  // Calendars sell for 40,000.00: 40,000 − 1,836.45 = 38,163.55 ≥ 36,000, so the 2,000 reverses.
  fullReversal: {
    inputs: { items: [pens, { ...calendars, sellingPrice: "40000.00" }, notebooks] },
    expected: {
      ...base,
      items: [
        pensExpected,
        {
          ...calendarsExpected,
          netRealizableValue: "38163.55",
          requiredAllowance: "0.00",
          adjustment: { direction: "reversal", amount: "2000.00" },
          carryingAmount: "36000.00",
        },
        notebooksExpected,
      ],
      totals: {
        ...base.totals,
        netRealizableValue: "121063.55",
        requiredAllowance: "0.00",
        adjustment: { direction: "reversal", amount: "5000.00" },
        carryingAmount: "109000.00",
      },
    },
  },
  // 1,000 − 800 − 400 = −200: written down by its whole cost, 5,000, to zero.
  nrvBelowZero: {
    inputs: { items: [pens, calendars, notebooks, damaged] },
    expected: {
      ...base,
      items: [
        pensExpected,
        calendarsExpected,
        notebooksExpected,
        {
          label: "残损样品",
          cost: "5000.00",
          netRealizableValue: "-200.00",
          requiredAllowance: "5000.00",
          existingAllowance: "0.00",
          adjustment: { direction: "provision", amount: "5000.00" },
          carryingAmount: "0.00",
          nrvBelowZero: true,
        },
      ],
      totals: {
        cost: "114000.00",
        netRealizableValue: "110863.55",
        requiredAllowance: "12836.45",
        existingAllowance: "5000.00",
        adjustment: { direction: "provision", amount: "7836.45" },
        carryingAmount: "101163.55",
      },
      // 114,000.00 − 110,863.55
      aggregateShortfall: "3136.45",
    },
  },
  // Calendars alone, already holding the 7,836.45 they need.
  noAdjustment: {
    inputs: { items: [{ ...calendars, existingAllowance: "7836.45" }] },
    expected: {
      status: "value",
      items: [{ ...calendarsExpected, existingAllowance: "7836.45", adjustment: none }],
      totals: {
        cost: "36000.00",
        netRealizableValue: "28163.55",
        requiredAllowance: "7836.45",
        existingAllowance: "7836.45",
        adjustment: none,
        carryingAmount: "28163.55",
      },
      aggregateShortfall: "7836.45",
    },
  },
  // D1145 ②: 甲 needs a 10,000 provision and 乙 reverses its 10,000, so the totals need nothing
  // while each item still has its entry.
  netOffset: {
    inputs: {
      items: [
        { label: "甲", ...offsetItem, sellingPrice: "90000.00", existingAllowance: "0.00" },
        { label: "乙", ...offsetItem, sellingPrice: "100000.00", existingAllowance: "10000.00" },
      ],
    },
    expected: {
      status: "value",
      items: [
        {
          label: "甲",
          cost: "100000.00",
          netRealizableValue: "90000.00",
          requiredAllowance: "10000.00",
          existingAllowance: "0.00",
          adjustment: { direction: "provision", amount: "10000.00" },
          carryingAmount: "90000.00",
          nrvBelowZero: false,
        },
        {
          label: "乙",
          cost: "100000.00",
          netRealizableValue: "100000.00",
          requiredAllowance: "0.00",
          existingAllowance: "10000.00",
          adjustment: { direction: "reversal", amount: "10000.00" },
          carryingAmount: "100000.00",
          nrvBelowZero: false,
        },
      ],
      totals: {
        cost: "200000.00",
        netRealizableValue: "190000.00",
        requiredAllowance: "10000.00",
        existingAllowance: "10000.00",
        adjustment: none,
        carryingAmount: "190000.00",
      },
      // 200,000.00 − 190,000.00
      aggregateShortfall: "10000.00",
    },
  },
} as const satisfies Record<string, Contrast>;

/** The row rule: the calendars' allowance one cent above their cost. */
export const fa9AllowanceAboveCost = {
  inputs: { items: [pens, { ...calendars, existingAllowance: "36000.01" }, notebooks] },
  expected: {
    status: "invalid",
    issues: [{ row: 2, field: "existingAllowance", code: "allowance_exceeds_cost" }],
  },
} as const;
