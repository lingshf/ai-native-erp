// FAMA-94 (D1352): FA-46's teaching sample, its contrasts and its field and rule cases as the
// task book lists them, for the core tests. Each contrast changes only the fields named; its
// expected figures are the task book's 16 distinct values in the order of `figureOrder`.
import type {
  SalesWithRightOfReturnFigures,
  SalesWithRightOfReturnInput,
} from "@erp/core/contracts/sales-with-right-of-return";

export const fa46Sample: SalesWithRightOfReturnInput = {
  quantitySold: "5000",
  unitPrice: "500",
  unitCost: "400",
  expectedReturnRate: "20",
  revisedReturnRate: "15",
  unitsReturned: "600",
};

export const withFa46 = (
  change: Partial<SalesWithRightOfReturnInput>,
): SalesWithRightOfReturnInput => ({ ...fa46Sample, ...change });

/** Table 1 row by row (liability, asset), then table 2's rows at sale, adjustment and total. */
export const figureOrder = [
  "refundLiabilityAtSale",
  "returnAssetAtSale",
  "refundLiabilityChange",
  "returnAssetChange",
  "refundLiability",
  "returnAsset",
  "refundsPaid",
  "returnedGoodsCost",
  "refundLiabilityLeft",
  "returnAssetLeft",
  "revenueAtSale",
  "costAtSale",
  "revenueChange",
  "costChange",
  "cumulativeRevenue",
  "cumulativeCost",
] as const;

/** The 16 grouped values, blank-separated, and the two claims, as a calculated result. */
function figures(values: string, claims: string): SalesWithRightOfReturnFigures {
  const shown = values.trim().split(/\s+/u);
  if (shown.length !== figureOrder.length) throw new Error(`16 values expected: ${values}`);
  const entries = figureOrder.map((key, index) => [key, shown[index]?.replaceAll(",", "")]);
  const [reestimate, settlement] = claims.split(" ");
  return {
    status: "calculated",
    ...Object.fromEntries(entries),
    claims: { reestimate, settlement },
  } as SalesWithRightOfReturnFigures;
}

const AT_SALE = "500,000.00 400,000.00";
const SALE_REVENUE = "2,000,000.00 1,600,000.00";
const LOWER = `${AT_SALE} -125,000.00 -100,000.00 375,000.00 300,000.00`;
const SAME = `${AT_SALE} 0.00 0.00 500,000.00 400,000.00`;
const HIGHER = `${AT_SALE} 125,000.00 100,000.00 625,000.00 500,000.00`;
const ZEROS = "0.00 0.00 0.00 0.00 0.00 0.00";
const CENT = "0.01 0.01";
const SMALL = { quantitySold: "1", unitPrice: "0.01", unitCost: "0.01", unitsReturned: "0" };
const W = "999,989,000.01";

interface Contrast {
  readonly inputs: SalesWithRightOfReturnInput;
  readonly expected: SalesWithRightOfReturnFigures;
}
const contrast = (
  change: Partial<SalesWithRightOfReturnInput>,
  values: string,
  claims: string,
): Contrast => ({ inputs: withFa46(change), expected: figures(values, claims) });

export const fa46Expected = figures(
  `${LOWER} 300,000.00 240,000.00 75,000.00 60,000.00 ${SALE_REVENUE} 125,000.00 100,000.00 2,200,000.00 1,760,000.00`,
  "lower fewer",
);

/** The task book's contrasts: the sample, a–h, z, z2, all, x1′, r1–r3, u and w. */
export const fa46Contrasts: Readonly<Record<string, Contrast>> = {
  sample: { inputs: fa46Sample, expected: fa46Expected },
  a: contrast(
    { unitsReturned: "750" },
    `${LOWER} 375,000.00 300,000.00 0.00 0.00 ${SALE_REVENUE} 125,000.00 100,000.00 2,125,000.00 1,700,000.00`,
    "lower asExpected",
  ),
  b: contrast(
    { unitsReturned: "900" },
    `${LOWER} 450,000.00 360,000.00 -75,000.00 -60,000.00 ${SALE_REVENUE} 125,000.00 100,000.00 2,050,000.00 1,640,000.00`,
    "lower more",
  ),
  c: contrast(
    { revisedReturnRate: "20" },
    `${SAME} 300,000.00 240,000.00 200,000.00 160,000.00 ${SALE_REVENUE} 0.00 0.00 2,200,000.00 1,760,000.00`,
    "unchanged fewer",
  ),
  d: contrast(
    { revisedReturnRate: "20", unitsReturned: "1000" },
    `${SAME} 500,000.00 400,000.00 0.00 0.00 ${SALE_REVENUE} 0.00 0.00 ${SALE_REVENUE}`,
    "unchanged asExpected",
  ),
  e: contrast(
    { revisedReturnRate: "20", unitsReturned: "1200" },
    `${SAME} 600,000.00 480,000.00 -100,000.00 -80,000.00 ${SALE_REVENUE} 0.00 0.00 1,900,000.00 1,520,000.00`,
    "unchanged more",
  ),
  f: contrast(
    { revisedReturnRate: "25" },
    `${HIGHER} 300,000.00 240,000.00 325,000.00 260,000.00 ${SALE_REVENUE} -125,000.00 -100,000.00 2,200,000.00 1,760,000.00`,
    "higher fewer",
  ),
  g: contrast(
    { revisedReturnRate: "25", unitsReturned: "1250" },
    `${HIGHER} 625,000.00 500,000.00 0.00 0.00 ${SALE_REVENUE} -125,000.00 -100,000.00 1,875,000.00 1,500,000.00`,
    "higher asExpected",
  ),
  h: contrast(
    { revisedReturnRate: "25", unitsReturned: "1400" },
    `${HIGHER} 700,000.00 560,000.00 -75,000.00 -60,000.00 ${SALE_REVENUE} -125,000.00 -100,000.00 1,800,000.00 1,440,000.00`,
    "higher more",
  ),
  z: contrast(
    { expectedReturnRate: "0", revisedReturnRate: "0", unitsReturned: "0" },
    `${ZEROS} 0.00 0.00 0.00 0.00 2,500,000.00 2,000,000.00 0.00 0.00 2,500,000.00 2,000,000.00`,
    "unchanged asExpected",
  ),
  z2: contrast(
    { expectedReturnRate: "0", revisedReturnRate: "0" },
    `${ZEROS} 300,000.00 240,000.00 -300,000.00 -240,000.00 2,500,000.00 2,000,000.00 0.00 0.00 2,200,000.00 1,760,000.00`,
    "unchanged more",
  ),
  all: contrast(
    { expectedReturnRate: "100", revisedReturnRate: "100", unitsReturned: "5000" },
    `2,500,000.00 2,000,000.00 0.00 0.00 2,500,000.00 2,000,000.00 2,500,000.00 2,000,000.00 ${ZEROS} 0.00 0.00`,
    "unchanged asExpected",
  ),
  "x1′": contrast(
    { unitsReturned: "5000" },
    `${LOWER} 2,500,000.00 2,000,000.00 -2,125,000.00 -1,700,000.00 ${SALE_REVENUE} 125,000.00 100,000.00 0.00 0.00`,
    "lower more",
  ),
  r1: contrast(
    { ...SMALL, expectedReturnRate: "50", revisedReturnRate: "50" },
    `${CENT} 0.00 0.00 ${CENT} 0.00 0.00 ${CENT} ${CENT} 0.00 0.00 ${CENT}`,
    "unchanged fewer",
  ),
  r2: contrast(
    { ...SMALL, expectedReturnRate: "40", revisedReturnRate: "60" },
    `0.00 0.00 0.00 0.00 ${CENT} 0.00 0.00 ${CENT} ${CENT} 0.00 0.00 ${CENT}`,
    "higher fewer",
  ),
  r3: contrast(
    {
      ...SMALL,
      quantitySold: "2",
      unitsReturned: "2",
      expectedReturnRate: "75",
      revisedReturnRate: "75",
    },
    `0.02 0.02 0.00 0.00 0.02 0.02 0.02 0.02 -0.01 -0.01 ${CENT} 0.00 0.00 0.00 0.00`,
    "unchanged more",
  ),
  u: contrast(
    { ...SMALL, expectedReturnRate: "0", revisedReturnRate: "0" },
    `${ZEROS} 0.00 0.00 0.00 0.00 ${CENT} 0.00 0.00 ${CENT}`,
    "unchanged asExpected",
  ),
  w: contrast(
    {
      quantitySold: "99999",
      unitPrice: "9999.99",
      unitCost: "9999.99",
      expectedReturnRate: "100",
      revisedReturnRate: "0",
      unitsReturned: "99999",
    },
    `${W} ${W} -${W} -${W} 0.00 0.00 ${W} ${W} -${W} -${W} 0.00 0.00 ${W} ${W} 0.00 0.00`,
    "lower more",
  ),
};

/** n1–n10: one change each, and the one field at fault with its code. */
const fieldErrors: readonly [Partial<SalesWithRightOfReturnInput>, string][] = [
  [{ quantitySold: "" }, "quantitySold required"],
  [{ unitPrice: "   " }, "unitPrice required"],
  [{ quantitySold: "5000.5" }, "quantitySold invalid"],
  [{ unitCost: "-0" }, "unitCost invalid"],
  [{ expectedReturnRate: "1e3" }, "expectedReturnRate invalid"],
  [{ unitPrice: "1".repeat(21) }, "unitPrice invalid"],
  [{ revisedReturnRate: "100.01" }, "revisedReturnRate out_of_range"],
  [{ quantitySold: "0" }, "quantitySold out_of_range"],
  [{ unitsReturned: "100000" }, "unitsReturned out_of_range"],
  [{ unitPrice: "0" }, "unitPrice out_of_range"],
];
export const fa46FieldErrors = fieldErrors.map(([change, issue]) => ({
  inputs: withFa46(change),
  issues: [issue],
}));

/** x1, x1″ and x1‴: more units returned than sold. */
export const fa46RuleBreaks: readonly SalesWithRightOfReturnInput[] = [
  withFa46({ unitsReturned: "5001" }),
  withFa46({ quantitySold: "1", unitsReturned: "2" }),
  withFa46({ unitsReturned: "99999" }),
];
