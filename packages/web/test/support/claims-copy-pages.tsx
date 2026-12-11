import { calculateBondPayable } from "@erp/core/contracts/bond-payable";
import { calculateEquityMethod } from "@erp/core/contracts/equity-method";
import { calculateIntangibleAsset } from "@erp/core/contracts/intangible-asset";
import {
  calculateInventoryCosting,
  type InventoryMovement,
} from "@erp/core/contracts/inventory-costing";
import { calculateInventoryWriteDown } from "@erp/core/contracts/inventory-write-down";
import { calculateProfitAppropriation } from "@erp/core/contracts/profit-appropriation";
import { calculateRevenueRecognition } from "@erp/core/contracts/revenue-recognition";
import { fa8InventoryCosting as fa8 } from "@erp/core/textbook";
import { profitAppropriationText } from "../../src/equity/profit-appropriation-labels.ts";
import { ProfitAppropriationResult } from "../../src/equity/profit-appropriation-result.tsx";
import { bondPayableText } from "../../src/financial-instruments/bond-payable-labels.ts";
import {
  BondPayableRefused,
  BondPayableResult,
} from "../../src/financial-instruments/bond-payable-result.tsx";
import { intangibleAssetsText } from "../../src/intangible/intangible-assets-labels.ts";
import { IntangibleAssetsResult } from "../../src/intangible/intangible-assets-result.tsx";
import { inventoryCostingText } from "../../src/inventory/inventory-costing-labels.ts";
import { InventoryCostingResult } from "../../src/inventory/inventory-costing-result.tsx";
import { inventoryWriteDownText } from "../../src/inventory/inventory-write-down-labels.ts";
import { InventoryWriteDownResult } from "../../src/inventory/inventory-write-down-result.tsx";
import { equityMethodText } from "../../src/long-term-investment/equity-method-labels.ts";
import { EquityMethodResult } from "../../src/long-term-investment/equity-method-result.tsx";
import { revenueRecognitionText } from "../../src/revenue/revenue-recognition-labels.ts";
import { RevenueRecognitionResult } from "../../src/revenue/revenue-recognition-result.tsx";
import type { Language } from "../../src/ui/labels.ts";

/** The calculators' results for valid inputs; anything else is a broken fixture. */
function figures<R extends { status: string }, S extends R["status"]>(result: R, ...bad: S[]) {
  if (bad.includes(result.status as S)) throw new Error(JSON.stringify(result));
  return result as Exclude<R, { status: S }>;
}

export const costing =
  (inputs: Parameters<typeof calculateInventoryCosting>[0]) => (language: Language) => (
    <InventoryCostingResult
      result={figures(calculateInventoryCosting(inputs), "invalid")}
      language={language}
      t={inventoryCostingText(language)}
      teaching={false}
    />
  );
export const writeDown =
  (inputs: Parameters<typeof calculateInventoryWriteDown>[0]) => (language: Language) => (
    <InventoryWriteDownResult
      result={figures(calculateInventoryWriteDown(inputs), "invalid")}
      language={language}
      t={inventoryWriteDownText(language)}
      teaching={false}
    />
  );
export const appropriation =
  (inputs: Parameters<typeof calculateProfitAppropriation>[0]) => (language: Language) => (
    <ProfitAppropriationResult
      result={figures(calculateProfitAppropriation(inputs), "invalid")}
      language={language}
      t={profitAppropriationText(language)}
      teaching={false}
    />
  );
export const equityMethod =
  (inputs: Parameters<typeof calculateEquityMethod>[0]) => (language: Language) => (
    <EquityMethodResult
      result={figures(calculateEquityMethod(inputs), "invalid")}
      language={language}
      t={equityMethodText(language)}
      teaching={false}
    />
  );
export const bond =
  (inputs: Parameters<typeof calculateBondPayable>[0]) => (language: Language) => {
    const result = calculateBondPayable(inputs);
    const shown = { language, t: bondPayableText(language) };
    if (result.status === "invalid") return <BondPayableRefused result={result} {...shown} />;
    return (
      <BondPayableResult result={figures(result, "fieldIssues")} teaching={false} {...shown} />
    );
  };
export const revenue =
  (input: Parameters<typeof calculateRevenueRecognition>[0]) => (language: Language) => (
    <RevenueRecognitionResult
      result={figures(calculateRevenueRecognition(input), "fieldIssues")}
      names={input.obligations.map((_row, at) => `#${at + 1}`)}
      language={language}
      t={revenueRecognitionText(language)}
    />
  );
export const intangible =
  (input: Parameters<typeof calculateIntangibleAsset>[0]) => (language: Language) => (
    <IntangibleAssetsResult
      result={figures(calculateIntangibleAsset(input), "fieldIssues")}
      language={language}
      t={intangibleAssetsText(language)}
    />
  );

const movement = (
  kind: InventoryMovement["kind"],
  quantity: string,
  unitCost = "",
): InventoryMovement => ({
  label: kind,
  kind,
  quantity,
  unitCost,
});
/** Every method costs the same issue alike: no method is the lowest or the highest. */
export const allEqual = {
  ...fa8.inputs,
  openingQuantity: "0",
  movements: [movement("purchase", "10", "1.00"), movement("issue", "4")],
};
