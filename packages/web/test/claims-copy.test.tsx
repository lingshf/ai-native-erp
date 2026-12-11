// AUDIT-03 (D1145) AC4: every FA sentence that states a claim appears on the page exactly when the
// claim holds, in both languages. Each case renders the result block from the core's own figures.
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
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
import { bondPayableText } from "../src/financial-instruments/bond-payable-labels.ts";
import { intangibleAssetsText } from "../src/intangible/intangible-assets-labels.ts";
import { inventoryCostingText } from "../src/inventory/inventory-costing-labels.ts";
import { inventoryWriteDownText } from "../src/inventory/inventory-write-down-labels.ts";
import { equityMethodText } from "../src/long-term-investment/equity-method-labels.ts";
import { revenueRecognitionText } from "../src/revenue/revenue-recognition-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  allEqual,
  appropriation,
  bond,
  costing,
  equityMethod,
  intangible,
  revenue,
  writeDown,
} from "./support/claims-copy-pages.tsx";

afterEach(cleanup);

type Page = (language: Language) => ReactElement;
type Text = (language: Language) => (key: string) => string;
/** A label key whose sentence states a claim, an input where it holds and one where it does not. */
type Claim = readonly [key: string, holds: Page, fails: Page];
type Calculator = {
  text: (language: Language) => (key: never) => string;
  claims: readonly Claim[];
  /** Where the sentence would appear, when other copy shares its words. */
  within?: string;
};

const calculators: Record<string, Calculator> = {
  "FA-8": {
    text: inventoryCostingText,
    within: ".inventory-costing-rank",
    claims: [
      ["costing.lowest", costing(fa8.inputs), costing(allEqual)],
      ["costing.highest", costing(fa8Contrasts.fallingPrices.inputs), costing(allEqual)],
    ],
  },
  "FA-9": {
    text: inventoryWriteDownText,
    // 甲 provides and 乙 reverses the same amount: the totals net to 0, yet two items move.
    claims: [
      [
        "writeDown.journalNone",
        writeDown(fa9Contrasts.noAdjustment.inputs),
        writeDown(fa9Contrasts.netOffset.inputs),
      ],
    ],
  },
  "FA-10": {
    text: profitAppropriationText,
    claims: [
      [
        "appropriation.flag.lossRecovered",
        appropriation(fa10.inputs),
        appropriation(fa10Contrasts.profitForward.inputs),
      ],
      [
        "appropriation.flag.unrecovered",
        appropriation(fa10Contrasts.lossForward.inputs),
        appropriation(fa10.inputs),
      ],
    ],
  },
  "FA-12": {
    text: equityMethodText,
    claims: ["equityMethod.memorandum", "equityMethod.excessLoss"].map(
      (key) =>
        [key, equityMethod(fa12Contrasts.excessLoss.inputs), equityMethod(fa12.inputs)] as const,
    ),
  },
  "FA-19": {
    text: bondPayableText,
    claims: [
      ["bondPayable.side.debit", bond(fa19.inputs), bond(fa19Contrasts.couponAtMarket.inputs)],
      [
        "bondPayable.side.credit",
        bond(fa19Contrasts.premium.inputs),
        bond(fa19Contrasts.couponAtMarket.inputs),
      ],
      [
        "bondPayable.refusal.noEquity",
        bond(fa19Refusals.noEquity.inputs),
        bond(fa19Refusals.splitFails.inputs),
      ],
      [
        "bondPayable.refusal.splitFails",
        bond(fa19Refusals.splitFails.inputs),
        bond(fa19Refusals.noEquity.inputs),
      ],
    ],
  },
  "FA-21": {
    text: revenueRecognitionText,
    claims: [
      ["revenue.discount", revenue(fa21.inputs), revenue(fa21Contrasts.noDiscount.inputs)],
      [
        "revenue.premium",
        revenue(fa21Contrasts.premium.inputs),
        revenue(fa21Contrasts.noDiscount.inputs),
      ],
    ],
  },
  "FA-22": {
    text: intangibleAssetsText,
    // A recoverable amount equal to the carrying amount tests with a loss of 0.00: no impairment.
    claims: [
      [
        "intangible.asset",
        intangible(fa22.inputs),
        intangible(fa22Contrasts.nothingCapitalised.inputs),
      ],
      [
        "intangible.noAsset",
        intangible(fa22Contrasts.nothingCapitalised.inputs),
        intangible(fa22.inputs),
      ],
      [
        "intangible.loss",
        intangible(fa22.inputs),
        intangible(fa22Contrasts.recoverableEqual.inputs),
      ],
      [
        "intangible.noLoss",
        intangible(fa22Contrasts.recoverableEqual.inputs),
        intangible(fa22.inputs),
      ],
    ],
  },
};

const cases = Object.entries(calculators).flatMap(([page, { text, claims, within }]) =>
  claims.map(([key, holds, fails]) => ({
    name: `${page} ${key}`,
    key,
    text: text as Text,
    holds,
    fails,
    within,
  })),
);

/** The whole sentence, any figure standing in for each placeholder. */
const sentence = (template: string) => {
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
    it.each(cases)("$name", ({ key, text, holds, fails, within }) => {
      const pattern = sentence(text(language)(key));
      expect(shownText(holds(language), within)).toMatch(pattern);
      expect(shownText(fails(language), within)).not.toMatch(pattern);
    });
  });

  it("lists both offsetting entries when the net total is 0 (FA-9 netOffset)", () => {
    const { container } = render(writeDown(fa9Contrasts.netOffset.inputs)("zh"));
    expect(container.querySelectorAll(".write-down-journal dl").length).toBe(2);
  });
});
