// MA-18 (FAMA-44, D1130): the task book's contrasts 2–8 (case 1 is the sample) with every key by
// hand (D841), and case 9's field errors. Each one is the counterexample to some sentence of the
// claim list: a negative increment (2), a doubled joint cost that keeps the decision (3), three
// equal methods (4), rounding that is not an even split (5), a zero increment (6), past 2⁵³ (7)
// and three products whose largest share moves with the method (8).
import type { JointProductsContrast, JointProductsSampleInputs } from "./joint-products-types.ts";
import {
  decision,
  echo,
  ma18EchoA,
  ma18EchoB,
  ma18ProductA,
  ma18ProductB,
  product,
} from "./ma18-joint-products.ts";

const noneSame = { physicalSales: false, salesNrv: false, physicalNrv: false };
const allSame = { physicalSales: true, salesNrv: true, physicalNrv: true };
const salesNrvOnly = { physicalSales: false, salesNrv: true, physicalNrv: false };
const maxPrice = "999999.99";
const maxQuantity = "99999999";
const bigSales = "99999998000000.01";

export const ma18Contrasts: Record<
  | "bothProcessed"
  | "doubledJointCost"
  | "allSame"
  | "rounding"
  | "indifferent"
  | "large"
  | "threeProducts",
  JointProductsContrast
> = {
  // 2. B is processed too: NRV 4,000 × 19 − 20,000 = 56,000; its increment is −4,000.
  bothProcessed: {
    inputs: {
      jointCost: "120000.00",
      products: [ma18ProductA, product("4000", "15.00", "20000.00", "19.00")],
    },
    expected: {
      status: "ok",
      jointCost: "120000.00",
      products: [
        ma18EchoA,
        echo(2, ["4000", "15.00", "60000.00"], ["20000.00", "19.00"], "56000.00"),
      ],
      physical: ["72000.00", "48000.00"],
      salesValue: ["80000.00", "40000.00"],
      // 120,000 × 138 / 194 = 85,360.824… and × 56 / 194 = 34,639.175….
      netRealisable: ["85360.82", "34639.18"],
      same: noneSame,
      decisions: [decision(1, "18000.00", "process"), decision(2, "-4000.00", "sell")],
      unitCosts: {
        physical: ["12.00", "12.00"],
        salesValue: ["13.33", "10.00"],
        netRealisable: ["14.23", "8.66"],
      },
    },
  },
  // 3. Twice the joint cost: every allocation doubles, A's decision is the same +18,000.
  doubledJointCost: {
    inputs: { jointCost: "240000.00", products: [ma18ProductA, ma18ProductB] },
    expected: {
      status: "ok",
      jointCost: "240000.00",
      products: [ma18EchoA, ma18EchoB],
      physical: ["144000.00", "96000.00"],
      salesValue: ["160000.00", "80000.00"],
      // 240,000 × 138 / 198 = 167,272.727… and × 60 / 198 = 72,727.272….
      netRealisable: ["167272.73", "72727.27"],
      same: noneSame,
      decisions: [decision(1, "18000.00", "process")],
      unitCosts: {
        physical: ["24.00", "24.00"],
        salesValue: ["26.67", "20.00"],
        netRealisable: ["27.88", "18.18"],
      },
    },
  },
  // 4. One price, no processing: units, sales value and NRV are all 6 : 4.
  allSame: {
    inputs: {
      jointCost: "120000.00",
      products: [product("6000", "18.00"), product("4000", "18.00")],
    },
    expected: {
      status: "ok",
      jointCost: "120000.00",
      products: [
        echo(1, ["6000", "18.00", "108000.00"], null, "108000.00"),
        echo(2, ["4000", "18.00", "72000.00"], null, "72000.00"),
      ],
      physical: ["72000.00", "48000.00"],
      salesValue: ["72000.00", "48000.00"],
      netRealisable: ["72000.00", "48000.00"],
      same: allSame,
      decisions: [],
      unitCosts: {
        physical: ["12.00", "12.00"],
        salesValue: ["12.00", "12.00"],
        netRealisable: ["12.00", "12.00"],
      },
    },
  },
  // 5. Two cents over three equal products: the cents go to J1 and J2 in input order.
  rounding: {
    inputs: { jointCost: "0.02", products: [1, 2, 3].map(() => product("1", "1.00")) },
    expected: {
      status: "ok",
      jointCost: "0.02",
      products: [1, 2, 3].map((seq) => echo(seq, ["1", "1.00", "1.00"], null, "1.00")),
      physical: ["0.01", "0.01", "0.00"],
      salesValue: ["0.01", "0.01", "0.00"],
      netRealisable: ["0.01", "0.01", "0.00"],
      same: allSame,
      decisions: [],
      unitCosts: {
        physical: ["0.01", "0.01", "0.00"],
        salesValue: ["0.01", "0.01", "0.00"],
        netRealisable: ["0.01", "0.01", "0.00"],
      },
    },
  },
  // 6. A processed for 24,000 to sell at 24: NRV 120,000 equals its sales value; Δ = 0.
  indifferent: {
    inputs: {
      jointCost: "120000.00",
      products: [product("6000", "20.00", "24000.00", "24.00"), ma18ProductB],
    },
    expected: {
      status: "ok",
      jointCost: "120000.00",
      products: [
        echo(1, ["6000", "20.00", "120000.00"], ["24000.00", "24.00"], "120000.00"),
        ma18EchoB,
      ],
      physical: ["72000.00", "48000.00"],
      salesValue: ["80000.00", "40000.00"],
      netRealisable: ["80000.00", "40000.00"],
      same: salesNrvOnly,
      decisions: [decision(1, "0.00", "indifferent")],
      unitCosts: {
        physical: ["12.00", "12.00"],
        salesValue: ["13.33", "10.00"],
        netRealisable: ["13.33", "10.00"],
      },
    },
  },
  // 7. Each large sales value is 99,999,999 × 999,999.99 = 99,999,998,000,000.01, past 2⁵³ cents.
  large: {
    inputs: {
      jointCost: "999999999.99",
      products: [
        product(maxQuantity, maxPrice),
        product(maxQuantity, maxPrice),
        product("1", "0.01"),
      ],
    },
    expected: {
      status: "ok",
      jointCost: "999999999.99",
      products: [
        echo(1, [maxQuantity, maxPrice, bigSales], null, bigSales),
        echo(2, [maxQuantity, maxPrice, bigSales], null, bigSales),
        echo(3, ["1", "0.01", "0.01"], null, "0.01"),
      ],
      physical: ["499999997.50", "499999997.49", "5.00"],
      salesValue: ["500000000.00", "499999999.99", "0.00"],
      netRealisable: ["500000000.00", "499999999.99", "0.00"],
      same: salesNrvOnly,
      decisions: [],
      unitCosts: {
        physical: ["5.00", "5.00", "5.00"],
        salesValue: ["5.00", "5.00", "0.00"],
        netRealisable: ["5.00", "5.00", "0.00"],
      },
    },
  },
  // 8. Units 5 : 3 : 2, sales value 50 : 60 : 10, NRV 60 : 60 : 12 (thousands).
  threeProducts: {
    inputs: {
      jointCost: "90000.00",
      products: [
        product("5000", "10.00", "10000.00", "14.00"),
        product("3000", "20.00"),
        product("2000", "5.00", "4000.00", "8.00"),
      ],
    },
    expected: {
      status: "ok",
      jointCost: "90000.00",
      products: [
        echo(1, ["5000", "10.00", "50000.00"], ["10000.00", "14.00"], "60000.00"),
        echo(2, ["3000", "20.00", "60000.00"], null, "60000.00"),
        echo(3, ["2000", "5.00", "10000.00"], ["4000.00", "8.00"], "12000.00"),
      ],
      physical: ["45000.00", "27000.00", "18000.00"],
      salesValue: ["37500.00", "45000.00", "7500.00"],
      // 90,000 × 60 / 132 = 40,909.0909… twice and × 12 / 132 = 8,181.818…; the cent goes to J3.
      netRealisable: ["40909.09", "40909.09", "8181.82"],
      same: noneSame,
      decisions: [decision(1, "10000.00", "process"), decision(3, "2000.00", "process")],
      unitCosts: {
        physical: ["9.00", "9.00", "9.00"],
        salesValue: ["7.50", "15.00", "3.75"],
        netRealisable: ["8.18", "13.64", "4.09"],
      },
    },
  },
};

const withA = (a: ReturnType<typeof product>): JointProductsSampleInputs => ({
  jointCost: "120000.00",
  products: [a, ma18ProductB],
});

/** Case 9: only the further cost; a plan worth nothing; no units. */
export const ma18FieldErrors = {
  furtherIncomplete: withA(product("6000", "20.00", "30000.00", "")),
  nrvNotPositive: withA(product("6000", "20.00", "168000.00", "28.00")),
  noQuantity: { jointCost: "120000.00", products: [ma18ProductA, product("0", "15.00")] },
} satisfies Record<string, JointProductsSampleInputs>;
