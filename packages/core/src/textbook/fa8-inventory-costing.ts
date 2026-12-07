// FA-8 (FAMA-20, D958): the cost of inventory issued, by first in first out, the monthly weighted
// average and the moving average. Own data in the style of textbook examples; every expected value
// is a hand-calculated constant, never computed by the system under test (D841). The textbook
// layer cannot import contracts, so the shapes below mirror contracts/inventory-costing.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

interface Movement {
  readonly label: string;
  readonly kind: "purchase" | "issue";
  readonly quantity: string;
  readonly unitCost: string;
}
export interface InventoryCostingSampleInputs {
  readonly openingQuantity: string;
  readonly openingUnitCost: string;
  readonly movements: readonly Movement[];
  readonly salesRevenue: string;
}
interface MethodFigures {
  readonly costOfGoodsSold: string;
  readonly endingInventory: string;
  readonly grossProfit: string;
}
type IssueCost = { readonly label: string; readonly cost: string };
/** Keys and order as the scope's `result`; shown-layer strings, each rounded once. */
export interface InventoryCostingExpectation {
  readonly status: "value";
  readonly available: { readonly quantity: string; readonly cost: string };
  readonly salesRevenue: string;
  readonly issuedQuantity: string;
  readonly endingQuantity: string;
  readonly fifo: { readonly issues: readonly IssueCost[] } & MethodFigures;
  readonly weightedAverage: { readonly unitCost: string } & MethodFigures;
  readonly movingAverage: {
    readonly issues: readonly (IssueCost & { readonly unitCost: string })[];
  } & MethodFigures;
}
export interface InventoryCostingScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `inventoryCosting` scope's inputs, as decimal strings. */
  readonly inputs: InventoryCostingSampleInputs;
  readonly expected: InventoryCostingExpectation;
}

const purchase = (label: string, quantity: string, unitCost: string): Movement => ({
  label,
  kind: "purchase",
  quantity,
  unitCost,
});
const issue = (label: string, quantity: string): Movement => ({
  label,
  kind: "issue",
  quantity,
  unitCost: "",
});

export const fa8InventoryCosting: InventoryCostingScenario = {
  id: "FA-8",
  title: "存货发出计价（复印纸，三种方法对照） / Inventory costing methods compared",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["10 Inventory"] },
    { book: "chuji-shiwu", chapters: ["流动资产（存货）"] },
    { book: "cpa-kuaiji", chapters: ["存货"] },
  ],
  inputs: {
    openingQuantity: "200",
    openingUnitCost: "50.00",
    movements: [
      purchase("3/5", "300", "52.00"),
      issue("3/10", "400"),
      purchase("3/18", "480", "55.00"),
      issue("3/25", "350"),
    ],
    salesRevenue: "52500.00",
  },
  expected: {
    status: "value",
    available: { quantity: "980", cost: "52000.00" },
    salesRevenue: "52500.00",
    issuedQuantity: "750",
    endingQuantity: "230",
    fifo: {
      issues: [
        // 200 × 50 + 200 × 52; then 100 × 52 + 250 × 55.
        { label: "3/10", cost: "20400.00" },
        { label: "3/25", cost: "18950.00" },
      ],
      costOfGoodsSold: "39350.00",
      endingInventory: "12650.00",
      grossProfit: "13150.00",
    },
    // Exactly 2,600/49 a unit; 1,950,000/49 issued; 598,000/49 left. 53.06 × 750 = 39,795.00.
    weightedAverage: {
      unitCost: "53.06",
      costOfGoodsSold: "39795.92",
      endingInventory: "12204.08",
      grossProfit: "12704.08",
    },
    movingAverage: {
      issues: [
        { label: "3/10", unitCost: "51.20", cost: "20480.00" },
        // Exactly 31,520/580 a unit and 11,032,000/580 issued; 54.34 × 350 = 19,019.00.
        { label: "3/25", unitCost: "54.34", cost: "19020.69" },
      ],
      // Exactly 39,500 + 400/580; 7,249,600/580 left.
      costOfGoodsSold: "39500.69",
      endingInventory: "12499.31",
      grossProfit: "12999.31",
    },
  },
};

const { inputs, expected } = fa8InventoryCosting;
/** FA-8's movements with row `row` (from 1) replaced. */
const withRow = (row: number, movement: Movement): InventoryCostingSampleInputs => ({
  ...inputs,
  movements: inputs.movements.map((item, at) => (at === row - 1 ? movement : item)),
});

/** FA-8 with one figure changed (shown layer); the other inputs are FA-8's. */
export const fa8Contrasts = {
  // 3/18 at 48.00: FIFO's cost of goods sold becomes the highest and its gross profit the lowest.
  fallingPrices: {
    inputs: withRow(3, purchase("3/18", "480", "48.00")),
    expected: {
      ...expected,
      available: { quantity: "980", cost: "48640.00" },
      fifo: {
        issues: [
          { label: "3/10", cost: "20400.00" },
          { label: "3/25", cost: "17200.00" },
        ],
        costOfGoodsSold: "37600.00",
        endingInventory: "11040.00",
        grossProfit: "14900.00",
      },
      weightedAverage: {
        unitCost: "49.63",
        costOfGoodsSold: "37224.49",
        endingInventory: "11415.51",
        grossProfit: "15275.51",
      },
      movingAverage: {
        issues: [
          { label: "3/10", unitCost: "51.20", cost: "20480.00" },
          { label: "3/25", unitCost: "48.55", cost: "16993.10" },
        ],
        costOfGoodsSold: "37473.10",
        endingInventory: "11166.90",
        grossProfit: "15026.90",
      },
    },
  },
  // 3/10 issues all 500 in stock: valid; after 3/18 the moving average is 3/18's own 55.00.
  zeroBalance: {
    inputs: withRow(2, issue("3/10", "500")),
    expected: {
      ...expected,
      issuedQuantity: "850",
      endingQuantity: "130",
      fifo: {
        issues: [
          { label: "3/10", cost: "25600.00" },
          { label: "3/25", cost: "19250.00" },
        ],
        costOfGoodsSold: "44850.00",
        endingInventory: "7150.00",
        grossProfit: "7650.00",
      },
      weightedAverage: {
        unitCost: "53.06",
        costOfGoodsSold: "45102.04",
        endingInventory: "6897.96",
        grossProfit: "7397.96",
      },
      movingAverage: {
        issues: [
          { label: "3/10", unitCost: "51.20", cost: "25600.00" },
          { label: "3/25", unitCost: "55.00", cost: "19250.00" },
        ],
        costOfGoodsSold: "44850.00",
        endingInventory: "7150.00",
        grossProfit: "7650.00",
      },
    },
  },
} as const satisfies Record<
  string,
  { inputs: InventoryCostingSampleInputs; expected: InventoryCostingExpectation }
>;

/** 3/10 issues 501 of the 500 in stock: refused at row 2. */
export const fa8OverIssue = withRow(2, issue("3/10", "501"));
