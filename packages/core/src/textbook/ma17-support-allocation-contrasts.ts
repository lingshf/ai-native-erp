// MA-17 (FAMA-42, D1120): the task book's contrasts 2–7 and 9 (case 1 is the sample) with every
// key by hand (D841), and case 8's two field errors. Each one is the counterexample to some
// sentence of the claim list: the order moves only the step-down method (2), no services between
// support departments (3), rounding that is not an even split (4), three support departments (5),
// one-way service (6), past 2⁵³ (7) and an exact total cost above its cost that shows equal (9).
import { echo, ma17Maintenance, ma17Power, service } from "./ma17-support-allocation.ts";
import type {
  SupportAllocationContrast,
  SupportAllocationSampleInputs,
} from "./support-allocation-types.ts";

const allSame = { directStep: true, stepReciprocal: true, directReciprocal: true };
const noneSame = { directStep: false, stepReciprocal: false, directReciprocal: false };
const maxCost = "999999999.99";

export const ma17Contrasts: Record<
  "powerFirst" | "noMutual" | "rounding" | "threeServices" | "oneWay" | "large" | "shownEqual",
  SupportAllocationContrast
> = {
  // 2. Power first: 40,000 → maintenance 4,000, 16,000, 20,000; maintenance 64,000 by 50 : 30.
  powerFirst: {
    inputs: {
      services: [
        service("40000.00", ["", "10"], ["40", "50"]),
        service("60000.00", ["20", ""], ["50", "30"]),
      ],
      productionCount: 2,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, "40000.00", { S2: 1000, P1: 4000, P2: 5000 }),
        echo(2, "60000.00", { S1: 2000, P1: 5000, P2: 3000 }),
      ],
      productionCount: 2,
      direct: ["55277.78", "44722.22"],
      stepDown: {
        pools: ["40000.00", "64000.00"],
        ignoredBp: [0, 2000],
        totals: ["56000.00", "44000.00"],
      },
      reciprocal: { totalCosts: ["53061.22", "65306.12"], totals: ["53877.55", "46122.45"] },
      costTotal: "100000.00",
      mutualServices: true,
      same: noneSame,
      receivesService: [true, true],
    },
  },
  // 3. No service between support departments: 30,000 + 16,000 and 30,000 + 24,000 every way.
  noMutual: {
    inputs: {
      services: [
        service("60000.00", ["", "0"], ["50", "50"]),
        service("40000.00", ["0", ""], ["40", "60"]),
      ],
      productionCount: 2,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, "60000.00", { S2: 0, P1: 5000, P2: 5000 }),
        echo(2, "40000.00", { S1: 0, P1: 4000, P2: 6000 }),
      ],
      productionCount: 2,
      direct: ["46000.00", "54000.00"],
      stepDown: {
        pools: ["60000.00", "40000.00"],
        ignoredBp: [0, 0],
        totals: ["46000.00", "54000.00"],
      },
      reciprocal: { totalCosts: ["60000.00", "40000.00"], totals: ["46000.00", "54000.00"] },
      costTotal: "100000.00",
      mutualServices: false,
      same: allSame,
      receivesService: [false, false],
    },
  },
  // 4. 0.02 by 33.34 : 33.33 : 33.33: floors 0, 0, 0; the two cents to the two largest remainders.
  // Rounding each share (0.0067, 0.0067, 0.0067 → 0.01 each) would make 0.03.
  rounding: {
    inputs: {
      services: [
        service("0.02", ["", "0"], ["33.34", "33.33", "33.33"]),
        service("0.00", ["0", ""], ["33.34", "33.33", "33.33"]),
      ],
      productionCount: 3,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, "0.02", { S2: 0, P1: 3334, P2: 3333, P3: 3333 }),
        echo(2, "0.00", { S1: 0, P1: 3334, P2: 3333, P3: 3333 }),
      ],
      productionCount: 3,
      direct: ["0.01", "0.01", "0.00"],
      stepDown: {
        pools: ["0.02", "0.00"],
        ignoredBp: [0, 0],
        totals: ["0.01", "0.01", "0.00"],
      },
      reciprocal: { totalCosts: ["0.02", "0.00"], totals: ["0.01", "0.01", "0.00"] },
      costTotal: "0.02",
      mutualServices: false,
      same: allSame,
      receivesService: [false, false],
    },
  },
  // 5. Direct: 15,000 + 7,500 + 3,333.33 and 15,000 + 12,500 + 6,666.67. Step-down pools 30,000,
  // 20,000 + 3,000 and 10,000 + 3,000; S2's 20 % and S3's 25 % go back and are ignored.
  threeServices: {
    inputs: {
      services: [
        service("30000.00", ["", "10", "10"], ["40", "40"]),
        service("20000.00", ["20", "", "0"], ["30", "50"]),
        service("10000.00", ["0", "25", ""], ["25", "50"]),
      ],
      productionCount: 2,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, "30000.00", { S2: 1000, S3: 1000, P1: 4000, P2: 4000 }),
        echo(2, "20000.00", { S1: 2000, S3: 0, P1: 3000, P2: 5000 }),
        echo(3, "10000.00", { S1: 0, S2: 2500, P1: 2500, P2: 5000 }),
      ],
      productionCount: 2,
      direct: ["25833.33", "34166.67"],
      stepDown: {
        pools: ["30000.00", "23000.00", "13000.00"],
        ignoredBp: [0, 2000, 2500],
        totals: ["24958.33", "35041.67"],
      },
      reciprocal: {
        totalCosts: ["35384.62", "26923.08", "13538.46"],
        totals: ["25615.38", "34384.62"],
      },
      costTotal: "60000.00",
      mutualServices: true,
      same: noneSame,
      receivesService: [true, true, true],
    },
  },
  // 6. Power serves maintenance 0 %: step-down and reciprocal both give power 52,000.
  oneWay: {
    inputs: {
      services: [ma17Maintenance, service("40000.00", ["0", ""], ["40", "60"])],
      productionCount: 2,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, "60000.00", { S2: 2000, P1: 5000, P2: 3000 }),
        echo(2, "40000.00", { S1: 0, P1: 4000, P2: 6000 }),
      ],
      productionCount: 2,
      direct: ["53500.00", "46500.00"],
      stepDown: {
        pools: ["60000.00", "52000.00"],
        ignoredBp: [0, 0],
        totals: ["50800.00", "49200.00"],
      },
      reciprocal: { totalCosts: ["60000.00", "52000.00"], totals: ["50800.00", "49200.00"] },
      costTotal: "100000.00",
      mutualServices: true,
      same: { directStep: false, stepReciprocal: true, directReciprocal: false },
      receivesService: [false, true],
    },
  },
  // 7. Three costs of 999,999,999.99: products and the solve's numerators pass 2⁵³.
  large: {
    inputs: {
      services: [
        service(maxCost, ["", "33.33", "33.33"], ["0.01", "33.33"]),
        service(maxCost, ["33.33", "", "33.33"], ["33.33", "0.01"]),
        service(maxCost, ["33.33", "33.33", ""], ["16.67", "16.67"]),
      ],
      productionCount: 2,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, maxCost, { S2: 3333, S3: 3333, P1: 1, P2: 3333 }),
        echo(2, maxCost, { S1: 3333, S3: 3333, P1: 3333, P2: 1 }),
        echo(3, maxCost, { S1: 3333, S2: 3333, P1: 1667, P2: 1667 }),
      ],
      productionCount: 2,
      direct: ["1499999999.99", "1499999999.98"],
      stepDown: {
        pools: [maxCost, "1333299999.99", "1999850007.49"],
        ignoredBp: [0, 3333, 6666],
        totals: ["1666575011.24", "1333424988.73"],
      },
      reciprocal: {
        totalCosts: ["2999400119.95", "2999400119.95", "2999400119.95"],
        totals: ["1499999999.99", "1499999999.98"],
      },
      costTotal: "2999999999.97",
      mutualServices: true,
      same: { directStep: false, stepReciprocal: false, directReciprocal: true },
      receivesService: [true, true, true],
    },
  },
  // 9. Maintenance's exact T = 100,000,001 / 1,000,000 = 100.000001 shows as 100.00, its cost.
  shownEqual: {
    inputs: {
      services: [
        service("100.00", ["", "0"], ["50", "50"]),
        service("0.01", ["0.01", ""], ["49.99", "50"]),
      ],
      productionCount: 2,
    },
    expected: {
      status: "ok",
      services: [
        echo(1, "100.00", { S2: 0, P1: 5000, P2: 5000 }),
        echo(2, "0.01", { S1: 1, P1: 4999, P2: 5000 }),
      ],
      productionCount: 2,
      direct: ["50.00", "50.01"],
      stepDown: { pools: ["100.00", "0.01"], ignoredBp: [0, 1], totals: ["50.00", "50.01"] },
      reciprocal: { totalCosts: ["100.00", "0.01"], totals: ["50.00", "50.01"] },
      costTotal: "100.01",
      mutualServices: true,
      same: allSame,
      receivesService: [true, false],
    },
  },
};

/** 8. Maintenance gives all to power (`production_share_required`); power's row adds to 99.99 % (`sum_not_100`). */
export const ma17FieldErrors: Record<"noProduction" | "notFull", SupportAllocationSampleInputs> = {
  noProduction: {
    services: [service("60000.00", ["", "100"], ["0", "0"]), ma17Power],
    productionCount: 2,
  },
  notFull: {
    services: [ma17Maintenance, service("40000.00", ["10", ""], ["40", "49.99"])],
    productionCount: 2,
  },
};
