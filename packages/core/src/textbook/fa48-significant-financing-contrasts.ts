// FA-48 (FAMA-98, D1364): the contrasts, each changing only the fields it names; every figure is a
// constant from design/tasks/FAMA-98-evidence/recompute-fama98.out.txt, table 2 row by row.
import { type Fa48Year, fa48Contrast, fa48Schedule } from "./fa48-significant-financing.ts";
import type { SignificantFinancingContrast } from "./significant-financing-types.ts";

const advance = { timing: "advance", consideration: "1000000" } as const;
const flat = (balance: string): Fa48Year => [balance, "0.00", balance];
const atTenThirty = { years: "10", discountRate: "30" } as const;

const eYears: readonly Fa48Year[] = [
  ["385543.29", "38554.33", "424097.62"],
  ["424097.62", "42409.76", "466507.38"],
  ["466507.38", "46650.74", "513158.12"],
  ["513158.12", "51315.81", "564473.93"],
  ["564473.93", "56447.39", "620921.32"],
  ["620921.32", "62092.14", "683013.46"],
  ["683013.46", "68301.34", "751314.80"],
  ["751314.80", "75131.48", "826446.28"],
  ["826446.28", "82644.63", "909090.91"],
  ["909090.91", "90909.09", "1000000.00"],
];
const r3Years: readonly Fa48Year[] = [
  ...Array.from({ length: 7 }, () => flat("0.00")),
  ["0.00", "0.01", "0.01"],
  flat("0.01"),
  flat("0.01"),
];
const wYears: readonly Fa48Year[] = [
  ["9999999.99", "3000000.00", "12999999.99"],
  ["12999999.99", "3899999.99", "16899999.98"],
  ["16899999.98", "5070000.00", "21969999.98"],
  ["21969999.98", "6590999.99", "28560999.97"],
  ["28560999.97", "8568299.99", "37129299.96"],
  ["37129299.96", "11138789.99", "48268089.95"],
  ["48268089.95", "14480426.99", "62748516.94"],
  ["62748516.94", "18824555.08", "81573072.02"],
  ["81573072.02", "24471921.60", "106044993.62"],
  ["106044993.62", "31813498.09", "137858491.71"],
];
const wPrimeYears: readonly Fa48Year[] = [
  ["725381.50", "217614.45", "942995.95"],
  ["942995.95", "282898.79", "1225894.74"],
  ["1225894.74", "367768.42", "1593663.16"],
  ["1593663.16", "478098.95", "2071762.11"],
  ["2071762.11", "621528.63", "2693290.74"],
  ["2693290.74", "807987.22", "3501277.96"],
  ["3501277.96", "1050383.39", "4551661.35"],
  ["4551661.35", "1365498.41", "5917159.76"],
  ["5917159.76", "1775147.92", "7692307.68"],
  ["7692307.68", "2307692.31", "9999999.99"],
];

/** a, b, b′, c and c′ with the sample witness the six reachable claim combinations. */
export const fa48Contrasts: Readonly<Record<string, SignificantFinancingContrast>> = {
  // The sample's numbers the other way round: table 2 row for row, as a contract liability.
  a: fa48Contrast(advance, ["1000000.00", "1210000.00", "210000.00"], fa48Schedule, [
    "notApplied",
    "above",
  ]),
  b: fa48Contrast({ years: "1" }, ["1210000.00", "1210000.00", "0.00"], [], ["applied", "equal"]),
  "b′": fa48Contrast(
    { ...advance, years: "1" },
    ["1000000.00", "1000000.00", "0.00"],
    [],
    ["applied", "equal"],
  ),
  // A zero rate still lists every year, each with no interest.
  c: fa48Contrast(
    { discountRate: "0" },
    ["1210000.00", "1210000.00", "0.00"],
    [flat("1210000.00"), flat("1210000.00")],
    ["notApplied", "equal"],
  ),
  "c′": fa48Contrast(
    { ...advance, discountRate: "0" },
    ["1000000.00", "1000000.00", "0.00"],
    [flat("1000000.00"), flat("1000000.00")],
    ["notApplied", "equal"],
  ),
  // Not a whole number of cents: P is exactly 839,619.2830….
  d: fa48Contrast(
    { consideration: "1000000", years: "3", discountRate: "6" },
    ["1000000.00", "839619.28", "160380.72"],
    [
      ["839619.28", "50377.16", "889996.44"],
      ["889996.44", "53399.79", "943396.23"],
      ["943396.23", "56603.77", "1000000.00"],
    ],
    ["notApplied", "below"],
  ),
  "d′": fa48Contrast(
    { ...advance, years: "3", discountRate: "6" },
    ["1000000.00", "1191016.00", "191016.00"],
    [
      ["1000000.00", "60000.00", "1060000.00"],
      ["1060000.00", "63600.00", "1123600.00"],
      ["1123600.00", "67416.00", "1191016.00"],
    ],
    ["notApplied", "above"],
  ),
  // Years 6 and 7: each shown interest is 0.01 off its own rounding, the total still exact.
  e: fa48Contrast(
    { consideration: "1000000", years: "10" },
    ["1000000.00", "385543.29", "614456.71"],
    eYears,
    ["notApplied", "below"],
  ),
  // Year 1's exact interest 95,663.265… shows 95,663.26, the difference of the shown balances.
  r1: fa48Contrast(
    { consideration: "1000000", discountRate: "12" },
    ["1000000.00", "797193.88", "202806.12"],
    [
      ["797193.88", "95663.26", "892857.14"],
      ["892857.14", "107142.86", "1000000.00"],
    ],
    ["notApplied", "below"],
  ),
  // Both tables' shown values add up 0.01 off: 78.13 + 3.80 and 1.87 + 1.92 against 3.80.
  r2: fa48Contrast(
    { consideration: "81.92", discountRate: "2.4" },
    ["81.92", "78.13", "3.80"],
    [
      ["78.13", "1.87", "80.00"],
      ["80.00", "1.92", "81.92"],
    ],
    ["notApplied", "below"],
  ),
  // The price shows 0.00 but is judged exactly: still below.
  r3: fa48Contrast({ consideration: "0.01", ...atTenThirty }, ["0.01", "0.00", "0.01"], r3Years, [
    "notApplied",
    "below",
  ]),
  // The widest values (14 characters).
  w: fa48Contrast(
    { timing: "advance", consideration: "9999999.99", ...atTenThirty },
    ["9999999.99", "137858491.71", "127858491.72"],
    wYears,
    ["notApplied", "above"],
  ),
  "w′": fa48Contrast(
    { consideration: "9999999.99", ...atTenThirty },
    ["9999999.99", "725381.50", "9274618.49"],
    wPrimeYears,
    ["notApplied", "below"],
  ),
};
