// AUDIT-03 (D1145) AC4: every FA sentence that states a claim appears on the page exactly when the
// claim holds, in both languages. Each case renders the result block from the core's own figures.
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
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
import {
  fa8Contrasts,
  fa8InventoryCosting as fa8,
  fa9Contrasts,
  fa10Contrasts,
  fa10ProfitAppropriation as fa10,
  fa12Contrasts,
  fa12EquityMethod as fa12,
  fa19BondPayable as fa19,
  fa19Contrasts,
  fa19Refusals,
  fa21Contrasts,
  fa21RevenueRecognition as fa21,
  fa22Contrasts,
  fa22IntangibleAsset as fa22,
} from "@erp/core/textbook";
import { profitAppropriationText } from "../src/equity/profit-appropriation-labels.ts";
import { ProfitAppropriationResult } from "../src/equity/profit-appropriation-result.tsx";
import { bondPayableText } from "../src/financial-instruments/bond-payable-labels.ts";
import {
  BondPayableRefused,
  BondPayableResult,
} from "../src/financial-instruments/bond-payable-result.tsx";
import { intangibleAssetsText } from "../src/intangible/intangible-assets-labels.ts";
import { IntangibleAssetsResult } from "../src/intangible/intangible-assets-result.tsx";
import { inventoryCostingText } from "../src/inventory/inventory-costing-labels.ts";
import { InventoryCostingResult } from "../src/inventory/inventory-costing-result.tsx";
import { inventoryWriteDownText } from "../src/inventory/inventory-write-down-labels.ts";
import { InventoryWriteDownResult } from "../src/inventory/inventory-write-down-result.tsx";
import { equityMethodText } from "../src/long-term-investment/equity-method-labels.ts";
import { EquityMethodResult } from "../src/long-term-investment/equity-method-result.tsx";
import { revenueRecognitionText } from "../src/revenue/revenue-recognition-labels.ts";
import { RevenueRecognitionResult } from "../src/revenue/revenue-recognition-result.tsx";
import type { Language } from "../src/ui/labels.ts";

afterEach(cleanup);

/** The calculators' results for valid inputs; anything else is a broken fixture. */
function figures<R extends { status: string }, S extends R["status"]>(result: R, ...bad: S[]) {
  if (bad.includes(result.status as S)) throw new Error(JSON.stringify(result));
  return result as Exclude<R, { status: S }>;
}

const costing =
  (inputs: Parameters<typeof calculateInventoryCosting>[0]) => (language: Language) => (
    <InventoryCostingResult
      result={figures(calculateInventoryCosting(inputs), "invalid")}
      language={language}
      t={inventoryCostingText(language)}
      teaching={false}
    />
  );
const writeDown =
  (inputs: Parameters<typeof calculateInventoryWriteDown>[0]) => (language: Language) => (
    <InventoryWriteDownResult
      result={figures(calculateInventoryWriteDown(inputs), "invalid")}
      language={language}
      t={inventoryWriteDownText(language)}
      teaching={false}
    />
  );
const appropriation =
  (inputs: Parameters<typeof calculateProfitAppropriation>[0]) => (language: Language) => (
    <ProfitAppropriationResult
      result={figures(calculateProfitAppropriation(inputs), "invalid")}
      language={language}
      t={profitAppropriationText(language)}
      teaching={false}
    />
  );
const equityMethod =
  (inputs: Parameters<typeof calculateEquityMethod>[0]) => (language: Language) => (
    <EquityMethodResult
      result={figures(calculateEquityMethod(inputs), "invalid")}
      language={language}
      t={equityMethodText(language)}
      teaching={false}
    />
  );
const bond = (inputs: Parameters<typeof calculateBondPayable>[0]) => (language: Language) => {
  const result = calculateBondPayable(inputs);
  const shown = { language, t: bondPayableText(language) };
  if (result.status === "invalid") return <BondPayableRefused result={result} {...shown} />;
  return <BondPayableResult result={figures(result, "fieldIssues")} teaching={false} {...shown} />;
};
const revenue =
  (input: Parameters<typeof calculateRevenueRecognition>[0]) => (language: Language) => (
    <RevenueRecognitionResult
      result={figures(calculateRevenueRecognition(input), "fieldIssues")}
      names={input.obligations.map((_row, at) => `#${at + 1}`)}
      language={language}
      t={revenueRecognitionText(language)}
    />
  );
const intangible =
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
const allEqual = {
  ...fa8.inputs,
  openingQuantity: "0",
  movements: [movement("purchase", "10", "1.00"), movement("issue", "4")],
};

type Page = (language: Language) => ReactElement;
type Text = (language: Language) => (key: never) => string;
type Claim = {
  /** The label key whose sentence states the claim. */
  key: string;
  text: Text;
  holds: Page;
  fails: Page;
  /** Where the sentence would appear, when other copy shares its words. */
  within?: string;
};

const claims: Record<string, Claim> = {
  "FA-8 costing.lowest": {
    key: "costing.lowest",
    text: inventoryCostingText as Text,
    holds: costing(fa8.inputs),
    fails: costing(allEqual),
    within: ".inventory-costing-rank",
  },
  "FA-8 costing.highest": {
    key: "costing.highest",
    text: inventoryCostingText as Text,
    holds: costing(fa8Contrasts.fallingPrices.inputs),
    fails: costing(allEqual),
    within: ".inventory-costing-rank",
  },
  "FA-9 writeDown.journalNone": {
    key: "writeDown.journalNone",
    text: inventoryWriteDownText as Text,
    holds: writeDown(fa9Contrasts.noAdjustment.inputs),
    // 甲 provides and 乙 reverses the same amount: the totals net to 0, yet two items move.
    fails: writeDown(fa9Contrasts.netOffset.inputs),
  },
  "FA-10 appropriation.flag.lossRecovered": {
    key: "appropriation.flag.lossRecovered",
    text: profitAppropriationText as Text,
    holds: appropriation(fa10.inputs),
    fails: appropriation(fa10Contrasts.profitForward.inputs),
  },
  "FA-10 appropriation.flag.unrecovered": {
    key: "appropriation.flag.unrecovered",
    text: profitAppropriationText as Text,
    holds: appropriation(fa10Contrasts.lossForward.inputs),
    fails: appropriation(fa10.inputs),
  },
  "FA-12 equityMethod.memorandum": {
    key: "equityMethod.memorandum",
    text: equityMethodText as Text,
    holds: equityMethod(fa12Contrasts.excessLoss.inputs),
    fails: equityMethod(fa12.inputs),
  },
  "FA-12 equityMethod.excessLoss": {
    key: "equityMethod.excessLoss",
    text: equityMethodText as Text,
    holds: equityMethod(fa12Contrasts.excessLoss.inputs),
    fails: equityMethod(fa12.inputs),
  },
  "FA-19 bondPayable.side.debit": {
    key: "bondPayable.side.debit",
    text: bondPayableText as Text,
    holds: bond(fa19.inputs),
    fails: bond(fa19Contrasts.couponAtMarket.inputs),
  },
  "FA-19 bondPayable.side.credit": {
    key: "bondPayable.side.credit",
    text: bondPayableText as Text,
    holds: bond(fa19Contrasts.premium.inputs),
    fails: bond(fa19Contrasts.couponAtMarket.inputs),
  },
  "FA-19 bondPayable.refusal.noEquity": {
    key: "bondPayable.refusal.noEquity",
    text: bondPayableText as Text,
    holds: bond(fa19Refusals.noEquity.inputs),
    fails: bond(fa19Refusals.splitFails.inputs),
  },
  "FA-19 bondPayable.refusal.splitFails": {
    key: "bondPayable.refusal.splitFails",
    text: bondPayableText as Text,
    holds: bond(fa19Refusals.splitFails.inputs),
    fails: bond(fa19Refusals.noEquity.inputs),
  },
  "FA-21 revenue.discount": {
    key: "revenue.discount",
    text: revenueRecognitionText as Text,
    holds: revenue(fa21.inputs),
    fails: revenue(fa21Contrasts.noDiscount.inputs),
  },
  "FA-21 revenue.premium": {
    key: "revenue.premium",
    text: revenueRecognitionText as Text,
    holds: revenue(fa21Contrasts.premium.inputs),
    fails: revenue(fa21Contrasts.noDiscount.inputs),
  },
  "FA-22 intangible.asset": {
    key: "intangible.asset",
    text: intangibleAssetsText as Text,
    holds: intangible(fa22.inputs),
    fails: intangible(fa22Contrasts.nothingCapitalised.inputs),
  },
  "FA-22 intangible.noAsset": {
    key: "intangible.noAsset",
    text: intangibleAssetsText as Text,
    holds: intangible(fa22Contrasts.nothingCapitalised.inputs),
    fails: intangible(fa22.inputs),
  },
  "FA-22 intangible.loss": {
    key: "intangible.loss",
    text: intangibleAssetsText as Text,
    holds: intangible(fa22.inputs),
    // Tested with a loss of 0.00: no impairment is claimed.
    fails: intangible(fa22Contrasts.recoverableEqual.inputs),
  },
  "FA-22 intangible.noLoss": {
    key: "intangible.noLoss",
    text: intangibleAssetsText as Text,
    holds: intangible(fa22Contrasts.recoverableEqual.inputs),
    fails: intangible(fa22.inputs),
  },
};

/** The whole sentence, any figure standing in for each placeholder. */
const sentence = ({ key, text }: Claim, language: Language) => {
  const template = (text(language) as (key: string) => string)(key);
  const words = template
    .split(/\{[^{}]+\}/u)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"));
  return new RegExp(words.join(".+?"), "u");
};

const shownText = (page: ReactElement, within?: string) => {
  const { container } = render(page);
  const parts = within ? [...container.querySelectorAll(within)] : [container];
  const text = parts.map((part) => part.textContent ?? "").join("\n");
  cleanup();
  return text;
};

describe("FA claim sentences follow their claims (AUDIT-03 AC4)", () => {
  describe.each(["zh", "en"] as const)("%s", (language) => {
    it.each(Object.entries(claims))("%s", (_name, claim) => {
      const pattern = sentence(claim, language);
      expect(shownText(claim.holds(language), claim.within)).toMatch(pattern);
      expect(shownText(claim.fails(language), claim.within)).not.toMatch(pattern);
    });
  });

  it("lists both offsetting entries when the net total is 0 (FA-9 netOffset)", () => {
    const { container } = render(writeDown(fa9Contrasts.netOffset.inputs)("zh"));
    expect(container.querySelectorAll(".write-down-journal dl").length).toBe(2);
  });
});
