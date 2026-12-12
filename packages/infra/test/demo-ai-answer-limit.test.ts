import { aiInterpretLimits } from "@erp/core/application";
import { aiInterpretResultSchema, aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { textbookCatalogue } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { audit08AnswerCases } from "./support/demo-answer-cases-audit-08.ts";
import { calculatorAnswerCases } from "./support/demo-answer-cases-calculators.ts";
import { searchedOverrunAnswerCases } from "./support/demo-answer-cases-searched-overruns.ts";
import { inventoryAnswerCases } from "./support/demo-answer-cases-inventory.ts";
import { ledgerAnswerCases } from "./support/demo-answer-cases-ledger.ts";
import { tradeAnswerCases } from "./support/demo-answer-cases-trade.ts";
import { tradeOrderAnswerCases } from "./support/demo-answer-cases-trade-order.ts";
import { tradeQuoteAnswerCases } from "./support/demo-answer-cases-trade-quote.ts";
import { tradeInvoiceListAnswerCases } from "./support/demo-answer-cases-trade-invoice-list.ts";
import { tradeOrderListAnswerCases } from "./support/demo-answer-cases-trade-order-list.ts";
import { tradeQuoteListAnswerCases } from "./support/demo-answer-cases-trade-quote-list.ts";
import { tradeInvoiceAnswerCases } from "./support/demo-answer-cases-trade-invoice.ts";
import { equityMethodAnswerCases } from "./support/demo-answer-cases-equity-method.ts";
import { consolidationEliminationAnswerCases } from "./support/demo-answer-cases-consolidation-elimination.ts";
import { leaseLiabilityAnswerCases } from "./support/demo-answer-cases-lease-liability.ts";
import { costingPostingAnswerCases } from "./support/demo-answer-cases-costing-posting.ts";
import { debtInvestmentAnswerCases } from "./support/demo-answer-cases-debt-investment.ts";
import { fvociDebtAnswerCases } from "./support/demo-answer-cases-fvoci-debt.ts";
import { fairValueInvestmentAnswerCases } from "./support/demo-answer-cases-fair-value-investment.ts";
import { costingRunAnswerCases } from "./support/demo-answer-cases-costing-run.ts";
import { tradeSettlementAnswerCases } from "./support/demo-answer-cases-trade-settlement.ts";
import { tradeActionAnswerCases } from "./support/demo-answer-cases-trade-action.ts";
import { expectedCreditLossAnswerCases } from "./support/demo-answer-cases-expected-credit-loss.ts";
import { bondPayableAnswerCases } from "./support/demo-answer-cases-bond-payable.ts";
import { fixedAssetDepreciationAnswerCases } from "./support/demo-answer-cases-fixed-asset-depreciation.ts";
import { variableCostingAnswerCases } from "./support/demo-answer-cases-variable-costing.ts";
import { revenueRecognitionAnswerCases } from "./support/demo-answer-cases-revenue-recognition.ts";
import { supportAllocationAnswerCases } from "./support/demo-answer-cases-support-allocation.ts";
import { intangibleAssetAnswerCases } from "./support/demo-answer-cases-intangible-asset.ts";
import { jointProductsAnswerCases } from "./support/demo-answer-cases-joint-products.ts";
import { earningsPerShareAnswerCases } from "./support/demo-answer-cases-earnings-per-share.ts";
import { cashBudgetAnswerCases } from "./support/demo-answer-cases-cash-budget.ts";
import { provisionsAnswerCases } from "./support/demo-answer-cases-provisions.ts";
import { economicOrderQuantityAnswerCases } from "./support/demo-answer-cases-economic-order-quantity.ts";
import { borrowingCostsAnswerCases } from "./support/demo-answer-cases-borrowing-costs.ts";
import { highLowAnswerCases } from "./support/demo-answer-cases-high-low.ts";
import { ledgerAccountAnswerCases } from "./support/demo-answer-cases-ledger-account.ts";
import { businessEventAnswerCases } from "./support/demo-answer-cases-business-event.ts";
import { fxRateAnswerCases } from "./support/demo-answer-cases-fx-rate.ts";
import { chartAccountAnswerCases } from "./support/demo-answer-cases-chart-account.ts";
import { dimensionConfigAnswerCases } from "./support/demo-answer-cases-dimension-config.ts";
import { tradeConfigAnswerCases } from "./support/demo-answer-cases-trade-config.ts";

// The interpret service rejects an answer over `aiInterpretLimits.answer` characters as unusable
// (ai-interpret.ts), so every scope's demo answer must fit in both languages, with and without the
// accounting principles teaching mode appends: the v0.31.0 dry run's FA-8 en answer did not.
// AI-LEN-01 (D990) extends the guard from the calculator scopes to all of them, each with its
// samples and the widest context its reader can build.
const cases = [
  ...calculatorAnswerCases,
  ...searchedOverrunAnswerCases,
  ...audit08AnswerCases,
  ...ledgerAnswerCases,
  ...tradeAnswerCases,
  ...inventoryAnswerCases,
  ...tradeOrderAnswerCases,
  ...tradeQuoteAnswerCases,
  ...tradeInvoiceListAnswerCases,
  ...tradeOrderListAnswerCases,
  ...tradeQuoteListAnswerCases,
  ...tradeInvoiceAnswerCases,
  ...equityMethodAnswerCases,
  ...consolidationEliminationAnswerCases,
  ...leaseLiabilityAnswerCases,
  ...costingPostingAnswerCases,
  ...debtInvestmentAnswerCases,
  ...fvociDebtAnswerCases,
  ...fairValueInvestmentAnswerCases,
  ...costingRunAnswerCases,
  ...tradeSettlementAnswerCases,
  ...expectedCreditLossAnswerCases,
  ...bondPayableAnswerCases,
  ...tradeActionAnswerCases,
  ...fixedAssetDepreciationAnswerCases,
  ...variableCostingAnswerCases,
  ...revenueRecognitionAnswerCases,
  ...supportAllocationAnswerCases,
  ...intangibleAssetAnswerCases,
  ...jointProductsAnswerCases,
  ...earningsPerShareAnswerCases,
  ...cashBudgetAnswerCases,
  ...provisionsAnswerCases,
  ...economicOrderQuantityAnswerCases,
  ...borrowingCostsAnswerCases,
  ...highLowAnswerCases,
  ...ledgerAccountAnswerCases,
  ...businessEventAnswerCases,
  ...fxRateAnswerCases,
  ...chartAccountAnswerCases,
  ...dimensionConfigAnswerCases,
  ...tradeConfigAnswerCases,
];

describe("every demo interpret answer fits the interpret answer limit", () => {
  for (const { name, context } of cases)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false])
        it(`${name} (${context.scope}) ${language}, teaching ${teaching ? "on" : "off"}`, () => {
          const text = demoInterpretAnswer({ ...context, language, teaching });
          expect(text.length, `${text.length} characters`).toBeLessThanOrEqual(
            aiInterpretLimits.answer,
          );
          expect(aiInterpretResultSchema.safeParse({ status: "answer", text }).success).toBe(true);
        });

  it("covers every interpret scope", () => {
    const scopes = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
    expect(new Set(cases.map(({ context }) => context.scope))).toEqual(new Set(scopes));
  });

  it("covers every teaching sample", () => {
    const samples = ledgerAnswerCases.flatMap(({ context }) =>
      context.scope === "scenario" ? [context.sample] : [],
    );
    expect(samples).toEqual(textbookCatalogue.map(({ id }) => id));
  });
});
