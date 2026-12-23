// FAMA-88 (D1336): FA-43's result tables and claim sentences as the GUI tests expect them, each
// amount written by `money()` (D1228) and the annuity factor as the page shows it (four places).
// Shared by sale-leaseback-gui (the page) and the teaching-sample E2E and FA walk through it.
import {
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackFieldText,
} from "@erp/core/contracts/sale-leaseback";
import type {
  SaleLeasebackContrast,
  SaleLeasebackSaleExpectation,
  SaleLeasebackSampleInputs,
} from "@erp/core/textbook";
import type { Language } from "../../../web/src/ui/index.ts";
import { money } from "./textbook-walkthrough.ts";

/** A table's label key, in the order the page shows them for each branch. */
export type TableKey = "slb.leasebackValue" | "slb.rightOfUse" | "slb.assetKept" | "slb.journal";
export const SALE_TABLES = ["slb.leasebackValue", "slb.rightOfUse", "slb.journal"] as const;
export const NOT_SALE_TABLES = ["slb.assetKept", "slb.journal"] as const;

/** A typed amount to the cent, as the page echoes an input. */
const typed = (inputs: SaleLeasebackSampleInputs, name: "carryingAmount" | "fairValue" | "price") =>
  money(saleLeasebackFieldText(name, inputs[name]));

/** The two claim sentences, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: SaleLeasebackContrast) {
  const source = {
    ...(expected.transfer === "sale" ? expected : {}),
    carryingAmount: saleLeasebackFieldText("carryingAmount", inputs.carryingAmount),
    price: saleLeasebackFieldText("price", inputs.price),
  };
  return saleLeasebackClaimText(
    language,
    expected.claims,
    saleLeasebackClaimFigures(source, money),
  );
}

/** A sale's three tables: the off-market row and the long-term payable only where they apply. */
function saleCells(inputs: SaleLeasebackSampleInputs, e: SaleLeasebackSaleExpectation) {
  const above = e.claims.pricing === "aboveFair";
  const offMarket = e.claims.pricing === "atFair" ? [] : [money(e.offMarketAmount)];
  const leasebackValue = [
    e.annuityFactor,
    money(e.presentValue),
    ...offMarket,
    money(e.marketValue),
  ];
  const carrying = typed(inputs, "carryingAmount");
  const rightOfUse = [
    carrying,
    money(e.rightOfUseAsset),
    typed(inputs, "fairValue"),
    carrying,
    ...[e.totalGain, e.recognisedGain, e.retainedGain].map(money),
  ];
  const total = money(e.entryTotal);
  const journal = [
    [typed(inputs, "price"), ""],
    [money(e.rightOfUseAsset), ""],
    ["", carrying],
    ["", money(e.leaseLiability)],
    ...(above ? [["", money(e.extraFinancing)]] : []),
    ["", money(e.recognisedGain)],
    [total, total],
  ].flat();
  return [leasebackValue, rightOfUse, journal];
}

/** Each table's amount cells, top to bottom, left to right (an empty debit or credit is ""). */
export function tableCells({ inputs, expected }: SaleLeasebackContrast): string[][] {
  if (expected.transfer === "sale") return saleCells(inputs, expected);
  const liability = money(expected.financialLiability);
  const total = money(expected.entryTotal);
  const kept = [typed(inputs, "carryingAmount"), liability];
  return [kept, [typed(inputs, "price"), "", "", liability, total, total]];
}

/** The case's tables, by label key. */
export const tablesOf = ({ expected }: SaleLeasebackContrast): readonly TableKey[] =>
  expected.transfer === "sale" ? SALE_TABLES : NOT_SALE_TABLES;
