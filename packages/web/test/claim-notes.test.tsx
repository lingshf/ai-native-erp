// AUDIT-02 (D1144) AC 5: every page note whose claim moved into contracts shows when the claim
// holds and not otherwise, in both languages. Each result component is rendered on its own with a
// textbook input; the note is found by the longest fixed part of its copy.
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { calculateCashBudget, type CashBudgetInput } from "@erp/core/contracts/cash-budget";
import {
  calculateEarningsPerShare,
  type EarningsPerShareInput,
} from "@erp/core/contracts/earnings-per-share";
import { calculateProductMix, type ProductMixInputs } from "@erp/core/contracts/product-mix";
import { calculateSpecialOrder, type SpecialOrderInputs } from "@erp/core/contracts/special-order";
import {
  fa23Contrasts,
  fa23EarningsPerShare as fa23,
  ma9Contrasts,
  ma9SpecialOrder as ma9,
  ma12Contrasts,
  ma12ProductMix as ma12,
  ma19CashBudget as ma19,
  ma19Contrasts,
} from "@erp/core/textbook";
import { EarningsPerShareResult } from "../src/earnings/earnings-per-share-result.tsx";
import {
  earningsPerShareText,
  earningsPerShareZh,
} from "../src/earnings/earnings-per-share-labels.ts";
import { earningsPerShareEn } from "../src/earnings/earnings-per-share-labels-en.ts";
import { CashBudgetResult } from "../src/management/cash-budget-result.tsx";
import { cashBudgetText, cashBudgetZh } from "../src/management/cash-budget-labels.ts";
import { cashBudgetEn } from "../src/management/cash-budget-labels-en.ts";
import { ProductMixResult } from "../src/management/product-mix-result.tsx";
import {
  productMixEn,
  productMixText,
  productMixZh,
} from "../src/management/product-mix-labels.ts";
import { SpecialOrderResult } from "../src/management/special-order-result.tsx";
import {
  specialOrderEn,
  specialOrderText,
  specialOrderZh,
} from "../src/management/special-order-labels.ts";
import type { Language } from "../src/ui/labels.ts";

afterEach(cleanup);

/** The figures of a valid result; the inputs here are all valid. */
function figuresOf<Result extends object>(
  result: Result,
): Exclude<Result, { readonly issues: unknown }> {
  if ("issues" in result) throw new Error("the inputs are valid");
  return result as Exclude<Result, { readonly issues: unknown }>;
}

interface Page<Inputs, Key extends string> {
  readonly copy: Record<Language, Record<Key, string>>;
  readonly show: (inputs: Inputs, language: Language) => ReactElement;
}

const eps: Page<EarningsPerShareInput, keyof typeof earningsPerShareEn> = {
  copy: { zh: earningsPerShareZh, en: earningsPerShareEn },
  show: (input, language) => (
    <EarningsPerShareResult
      result={figuresOf(calculateEarningsPerShare(input))}
      language={language}
      t={earningsPerShareText(language)}
    />
  ),
};
const cash: Page<CashBudgetInput, keyof typeof cashBudgetEn> = {
  copy: { zh: cashBudgetZh, en: cashBudgetEn },
  show: (input, language) => (
    <CashBudgetResult
      result={figuresOf(calculateCashBudget(input))}
      language={language}
      t={cashBudgetText(language)}
    />
  ),
};
const specialOrder: Page<SpecialOrderInputs, keyof typeof specialOrderEn> = {
  copy: { zh: specialOrderZh, en: specialOrderEn },
  show: (inputs, language) => (
    <SpecialOrderResult
      teaching={false}
      result={figuresOf(calculateSpecialOrder(inputs))}
      language={language}
      t={specialOrderText(language)}
    />
  ),
};
const productMix: Page<ProductMixInputs, keyof typeof productMixEn> = {
  copy: { zh: productMixZh, en: productMixEn },
  show: (inputs, language) => (
    <ProductMixResult
      teaching={false}
      result={figuresOf(calculateProductMix(inputs))}
      language={language}
      t={productMixText(language)}
    />
  ),
};

/** The longest part of a copy template outside its `{placeholders}`. */
const fixedPart = (template: string) =>
  template
    .split(/\{\w+\}/u)
    .reduce((longest, part) => (part.length > longest.length ? part : longest));

/** One note: whether it shows for `inputs` in `language`. */
function note<Inputs, Key extends string>(
  page: Page<Inputs, Key>,
  key: Key,
  holds: Inputs,
  fails: Inputs,
) {
  const shows = (inputs: Inputs, language: Language) => {
    cleanup();
    const { container } = render(page.show(inputs, language));
    return (container.textContent ?? "").includes(fixedPart(page.copy[language][key]));
  };
  return {
    key,
    holds: (language: Language) => shows(holds, language),
    fails: (language: Language) => shows(fails, language),
  };
}

const notes = [
  note(eps, "eps.lossNote", fa23Contrasts.loss.inputs, fa23.inputs),
  note(eps, "eps.noneDilutive", fa23Contrasts.equalIsNotDecrease.inputs, fa23.inputs),
  note(
    eps,
    "eps.noPotential",
    fa23Contrasts.noPotentialShares.inputs,
    fa23Contrasts.equalIsNotDecrease.inputs,
  ),
  note(cash, "cash.noOutstanding", ma19.inputs, ma19Contrasts.owedAtYearEnd.inputs),
  note(cash, "cash.noLoan", ma19Contrasts.noBorrowing.inputs, ma19.inputs),
  note(specialOrder, "specialOrder.spare", ma9Contrasts.noDisplacement.inputs, ma9.inputs),
  note(specialOrder, "specialOrder.displaced", ma9.inputs, ma9Contrasts.noDisplacement.inputs),
  note(
    specialOrder,
    "specialOrder.negativeOpportunity",
    ma9Contrasts.negativeMargin.inputs,
    ma9.inputs,
  ),
  note(productMix, "productMix.notOptimal", ma12Contrasts.rankingNotOptimal.inputs, ma12.inputs),
];

describe.each(["zh", "en"] as const)("claim notes in %s", (language) => {
  it.each(notes)("$key shows only when its claim holds", (claim) => {
    expect(claim.holds(language)).toBe(true);
    expect(claim.fails(language)).toBe(false);
  });
});
