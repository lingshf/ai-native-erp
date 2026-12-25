// FAMA-09 (D880): the catalogue of all teaching samples in FAMA §2.1 order, with what the
// generator, the `scenario` scope and the companies page need: kind, page, steps and figures.
// FAMA-24 (D992): the entries live in catalogue-fa.ts and catalogue-ma.ts; this file orders them.
import { financialEntries } from "./catalogue-fa.ts";
import { managementEntries } from "./catalogue-ma.ts";
import type { TextbookFigure, TextbookReference } from "./types.ts";

export type TextbookRoute =
  | "/journals"
  | "/trade-reports"
  | "/reports"
  | "/management/cvp"
  | "/management/variance"
  | "/management/budget"
  | "/management/segments"
  // FAMA-12 (D905 ⑥): MA-5 and MA-6 join at once; FAMA-13 adds only its catalogue entry.
  | "/management/flexible-budget"
  | "/management/capital-budgeting"
  // FAMA-87 (D1332): MA-40 joins MA-6's capital budgeting group; after MA-6.
  | "/management/project-sensitivity"
  // FAMA-97 (D1362): MA-45 joins MA-40's group; after MA-40's page.
  | "/management/unequal-life-projects"
  // FAMA-14 (D922 ⑩): FA-5 and MA-7's pages join at once; FAMA-15 adds only its catalogue entry.
  | "/ledger-reports"
  | "/management/activity-costing"
  // FAMA-16 (D938): FA-6 and MA-8's pages join at once; FAMA-17 adds only its catalogue entry.
  | "/bank-reconciliation"
  | "/management/process-costing"
  // FAMA-18 (D946): FA-7 and MA-9's pages join at once; FAMA-19 adds only its catalogue entry.
  | "/bad-debt-allowance"
  | "/management/special-order"
  // FAMA-20 (D957): FA-8 and MA-10's pages join at once; FAMA-21 adds only its catalogue entry.
  | "/inventory-costing"
  | "/management/make-or-buy"
  // FAMA-22 (D978): FA-9 and MA-11's pages join at once; FAMA-23 adds only its catalogue entry.
  | "/inventory-write-down"
  | "/management/keep-or-drop"
  // FAMA-24 (D992): MA-12 and FA-10's pages join at once; FAMA-25 adds only its catalogue entry.
  | "/management/product-mix"
  | "/profit-appropriation"
  // FAMA-26 (D1007): MA-13 alone; FAMA-26 is the only editor in S46.
  | "/management/investment-center"
  // FAMA-27 (D1017): MA-14 alone; FAMA-27 is the only editor in S47.
  | "/management/transfer-pricing"
  // FAMA-28 (D1025): FA-11 alone; FAMA-28 is the only editor in S48.
  | "/deferred-tax"
  // FAMA-29 (D1031): MA-15 alone; FAMA-29 is the only editor after FAMA-28.
  | "/management/job-costing"
  // FAMA-30 (D1042): FA-12 alone; FAMA-30 holds the FA shared surface until it merges.
  | "/equity-method"
  // FAMA-31 (D1046): FA-13 alone; FAMA-31 holds the FA shared surface until it merges.
  | "/consolidation-elimination"
  // FAMA-32 (D1047): FA-14 alone; appended after FA-13.
  | "/lease-liability"
  // FAMA-33 (D1055): FA-15 alone; appended after FA-14.
  | "/debt-investment"
  // FAMA-34 (D1059): FA-16 alone; appended after FA-15.
  | "/fvoci-debt"
  // FAMA-35 (D1068): FA-17 alone; appended after FA-16.
  | "/fair-value-investment"
  // FAMA-36 (D1070): FA-18 alone; appended after FA-17.
  | "/expected-credit-loss"
  // FAMA-37 (D1077): FA-19 alone; appended after FA-18.
  | "/bond-payable"
  // FAMA-38 (D1086): FA-20 alone; appended after FA-19.
  | "/fixed-asset-depreciation"
  // FAMA-39 (D1090): MA-16 alone; appended after FA-20.
  | "/management/variable-costing"
  // FAMA-41 (D1103): FA-21 alone; appended after MA-16.
  | "/revenue-recognition"
  // FAMA-42 (D1120): MA-17 alone; appended after FA-21.
  | "/management/support-allocation"
  // FAMA-43 (D1129): FA-22 alone; appended after MA-17.
  | "/intangible-assets"
  // FAMA-44 (D1130): MA-18 alone; appended after FA-22.
  | "/management/joint-products"
  // FAMA-46 (D1135): FA-23 alone; appended after MA-18.
  | "/earnings-per-share"
  // FAMA-47 (D1136): MA-19 alone; appended after FA-23.
  | "/management/cash-budget"
  // FAMA-48 (D1141): FA-24 alone; appended after MA-19.
  | "/provisions"
  // FAMA-49 (D1142): MA-20 alone; appended after FA-24.
  | "/management/economic-order-quantity"
  // FAMA-93 (D1348): MA-43 joins MA-20's group; after MA-20's page.
  | "/management/safety-stock"
  // FAMA-95 (D1353): MA-44 joins MA-43's group; after MA-43's page.
  | "/management/gradual-supply"
  // FAMA-50 (D1149): FA-25 alone; appended after MA-20.
  | "/borrowing-costs"
  // FAMA-51 (D1166): MA-21 alone; appended after FA-25.
  | "/management/high-low"
  // FAMA-53 (D1174): MA-22 alone; appended after MA-21.
  | "/management/sales-mix"
  // FAMA-52 (D1173): FA-26 alone; appended after MA-22.
  | "/government-grants"
  // FAMA-54 (D1183): FA-27 alone; appended after FA-26.
  | "/investment-property"
  // FAMA-55 (D1192): FA-28 alone; appended after FA-27.
  | "/asset-group-impairment"
  // FAMA-56 (D1195): MA-23 alone; appended after FA-28.
  | "/management/cost-of-capital"
  // FAMA-57 (D1213): MA-24 alone; appended after MA-23.
  | "/management/economic-value-added"
  // FAMA-60 (D1232): MA-25 alone; appended after MA-24.
  | "/management/credit-policy"
  // FAMA-61 (D1233): MA-26 alone; appended after MA-25.
  | "/management/optimal-cash-balance"
  // FAMA-81 (D1319): MA-37 joins MA-26's group; after MA-26's page.
  | "/management/short-term-financing"
  // FAMA-91 (D1341): MA-42 joins MA-37's group; after MA-37's page.
  | "/management/working-capital-financing"
  // FAMA-65 (D1258): MA-27 alone; appended after MA-26.
  | "/management/financial-leverage"
  // FAMA-99 (D1365): MA-46 joins MA-27's group; after MA-27's page.
  | "/management/capital-structure"
  // FAMA-68 (D1265): MA-28 alone; appended after MA-27.
  | "/management/dividend-policy"
  // FAMA-70 (D1278): MA-29 alone; appended after MA-28.
  | "/management/funding-need-forecast"
  // FAMA-80 (D1316): MA-36 joins MA-29's group; after MA-29's page.
  | "/management/sustainable-growth"
  // FAMA-89 (D1337): MA-41 joins MA-29's group; after MA-36's page.
  | "/management/managerial-statement-analysis"
  // FAMA-83 (D1322): MA-38's page, the first of its own group; before bond valuation.
  | "/management/portfolio-risk"
  // FAMA-71 (D1285): MA-30 alone; appended after MA-29.
  | "/management/bond-valuation"
  // FAMA-72 (D1290): MA-31 alone; appended after MA-30.
  | "/management/stock-valuation"
  // FAMA-73 (D1299): MA-32 alone; appended after MA-31.
  | "/management/enterprise-valuation"
  // FAMA-76 (D1310): MA-33 joins the short-term decisions group; appended after MA-32.
  | "/management/product-pricing"
  // FAMA-58 (D1217): FA-29 alone; appended after MA-24.
  | "/share-based-payment"
  // FAMA-59 (D1225): FA-30 alone; appended after FA-29.
  | "/debt-restructuring"
  // FAMA-62 (D1240): FA-31 alone; appended after FA-30.
  | "/nonmonetary-exchange"
  // FAMA-63 (D1251): FA-32 alone; appended after FA-31.
  | "/fx-statement-translation"
  // FAMA-64 (D1256): FA-33 alone; appended after FA-32.
  | "/held-for-sale"
  // FAMA-66 (D1261): FA-34 alone; appended after FA-33.
  | "/subsequent-events"
  // FAMA-67 (D1263): FA-35 alone; appended after FA-34.
  | "/error-correction"
  // FAMA-69 (D1271): FA-36 alone; appended after FA-35.
  | "/accounting-policy-change"
  // FAMA-75 (D1309): FA-38 joins the lease group; appended after FA-36.
  | "/lessor-lease"
  // FAMA-77 (D1311): MA-34 opens the long-term financing group.
  | "/management/lease-or-buy"
  // FAMA-85 (D1327): MA-39 joins the long-term financing group; after MA-34.
  | "/management/convertible-bond"
  // FAMA-78 (D1312): MA-35 opens the option valuation group; appended after MA-34.
  | "/management/option-valuation"
  // FAMA-79 (D1315): FA-39 opens the business combination group.
  | "/business-combination"
  // FAMA-82 (D1321): FA-40 opens the fair value measurement group.
  | "/fair-value-measurement"
  // FAMA-84 (D1326): FA-41 joins the employee compensation group.
  | "/defined-benefit-plan"
  // FAMA-86 (D1331): FA-42 joins the long-term equity investment group with FA-12.
  | "/equity-method-transition"
  // FAMA-88 (D1336): FA-43 joins the lease group with FA-14 and FA-38.
  | "/sale-leaseback"
  // FAMA-90 (D1340): FA-44 joins FA-21's group 收入.
  | "/variable-consideration"
  // FAMA-92 (D1347): FA-45 joins group 收入 after FA-44.
  | "/customer-loyalty-points"
  // FAMA-94 (D1352): FA-46 joins group 收入 after FA-45.
  | "/sales-with-right-of-return"
  // FAMA-96 (D1361): FA-47 joins group 收入 after FA-46.
  | "/contract-costs"
  // FAMA-98 (D1364): FA-48 joins group 收入 after FA-47.
  | "/significant-financing";
/** The samples the generator posts, one company each (D880 table; FA-37 the fourth, D1304). */
export type TextbookHostSample = "FA-1" | "FA-2" | "MA-3" | "FA-37";
export interface TextbookStepSummary {
  readonly id: string;
  readonly description: string;
}
export interface TextbookCatalogueEntry {
  readonly id: string;
  readonly title: string;
  readonly references: readonly TextbookReference[];
  readonly month: string;
  /** `ledger` samples live in a company's books; `calculator` samples need no company data. */
  readonly kind: "ledger" | "calculator";
  readonly route: TextbookRoute;
  /** The ledger reports' view to open on: FA-5's ratios (D922 ⑩), FA-3 and FA-4's cash flow (D936). */
  readonly view?: "ratios" | "cash-flow";
  /** The posted sample whose company also hosts this one; null for a calculator. */
  readonly host: TextbookHostSample | null;
  readonly steps: readonly TextbookStepSummary[];
  readonly figures: readonly TextbookFigure[];
}

/** FAMA §2.1 order: each sample's place among both lists. */
const order = [
  "FA-1",
  "FA-2",
  "FA-3",
  "MA-1",
  "MA-2",
  "MA-3",
  "MA-4",
  "FA-4",
  "MA-5",
  "MA-6",
  "FA-5",
  "MA-7",
  "FA-6",
  "MA-8",
  "FA-7",
  "MA-9",
  "FA-8",
  "MA-10",
  "FA-9",
  "MA-11",
  "MA-12",
  "FA-10",
  "MA-13",
  "MA-14",
  "FA-11",
  "MA-15",
  "FA-12",
  "FA-13",
  "FA-14",
  "FA-15",
  "FA-16",
  "FA-17",
  "FA-18",
  "FA-19",
  "FA-20",
  "MA-16",
  "FA-21",
  "MA-17",
  "FA-22",
  "MA-18",
  "FA-23",
  "MA-19",
  "FA-24",
  "MA-20",
  "FA-25",
  "MA-21",
  "MA-22",
  "FA-26",
  "FA-27",
  "FA-28",
  "MA-23",
  "MA-24",
  "MA-25",
  "MA-26",
  "MA-27",
  "MA-28",
  "MA-29",
  "MA-30",
  "MA-31",
  "MA-32",
  "MA-33",
  "FA-29",
  "FA-30",
  "FA-31",
  "FA-32",
  "FA-33",
  "FA-34",
  "FA-35",
  "FA-36",
  "FA-38",
  "MA-34",
  "MA-35",
  "FA-39",
  "MA-36",
  "MA-37",
  "FA-40",
  "MA-38",
  "FA-41",
  "MA-39",
  "FA-42",
  "MA-40",
  "FA-43",
  "MA-41",
  "FA-44",
  "MA-42",
  "FA-45",
  "MA-43",
  "FA-46",
  "MA-44",
  "FA-47",
  "MA-45",
  "FA-48",
  "MA-46",
  "FA-37",
];
const entries = new Map([...financialEntries, ...managementEntries].map((e) => [e.id, e]));

/** Every sample in the order of FAMA §2.1. */
export const textbookCatalogue: readonly TextbookCatalogueEntry[] = order.map((id) => {
  const entry = entries.get(id);
  if (entry === undefined) throw new Error(`textbook catalogue: no entry for ${id}`);
  return entry;
});

/** The catalogue entry named `id`, or undefined when there is no such sample. */
export function textbookSample(id: unknown): TextbookCatalogueEntry | undefined {
  return textbookCatalogue.find((sample) => sample.id === id);
}
