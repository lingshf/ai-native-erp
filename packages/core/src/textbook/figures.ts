// FAMA-09 (D880): the hand-calculated numbers each sample's ✦ explanation quotes, picked from
// the sample files' constants. Pure functions, shared by the `scenario` scope and the tests.
import type { fa4IndirectCashFlow } from "./fa4-indirect-cash-flow.ts";
import type { RatioAnalysisScenario } from "./fa5-ratio-analysis.ts";
import type { BudgetScenario } from "./ma4-budget.ts";
import type { FlexibleBudgetScenario } from "./ma5-flexible-budget.ts";
import type { CapitalBudgetingScenario } from "./ma6-capital-budgeting.ts";
import type { ActivityCostingScenario } from "./ma7-activity-costing.ts";
import type { BankReconciliationScenario } from "./fa6-bank-reconciliation.ts";
import type { ProcessCostingScenario } from "./ma8-process-costing.ts";
import type { BadDebtAllowanceScenario } from "./fa7-bad-debt-allowance.ts";
import type { SpecialOrderScenario } from "./ma9-special-order.ts";
import type { InventoryCostingScenario } from "./fa8-inventory-costing.ts";
import type { StandardCostScenario } from "./ma2-standard-cost.ts";
import type { SegmentReport, SegmentScenario } from "./segment-types.ts";
import type { TradeCycleScenario } from "./trade-types.ts";
import type { CvpScenario, JournalCycleScenario, TextbookFigure } from "./types.ts";

const listed = (values: Readonly<Record<string, string>>): TextbookFigure[] =>
  Object.entries(values).map(([key, value]) => ({ key, value }));

/** FA-1: the three trial stages (debits equal credits) and the statements. */
export function fa1Figures({ expected }: JournalCycleScenario): TextbookFigure[] {
  const { revenue, expense, profit, assets, liabilities, equity } = expected.statements;
  return listed({
    unadjustedTrial: expected.unadjusted.debit,
    adjustedTrial: expected.adjusted.debit,
    postClosingTrial: expected.postClosing.debit,
    revenue,
    expense,
    profit,
    assets,
    liabilities,
    equity,
  });
}

/** FA-2: gross profit, stock, VAT, cash, the open receivable and the adjusted trial. */
export function fa2Figures({ expected }: TradeCycleScenario): TextbookFigure[] {
  return listed({
    netSales: expected.netSales,
    costOfSales: expected.costOfSales,
    grossProfit: expected.grossProfit,
    inventory: expected.inventory.value,
    vatPayable: expected.vat.payable,
    bank: expected.bank,
    ...Object.fromEntries(
      expected.openItems.AR.map(({ invoice, remaining }) => [`receivable:${invoice}`, remaining]),
    ),
    adjustedTrial: expected.adjusted.debit,
  });
}

/** FA-3: the net of each cash flow class and the change in cash, from FA-1. */
export function fa3Figures({ expected }: JournalCycleScenario): TextbookFigure[] {
  const cash = expected.cashFlow;
  if (!cash) return [];
  return listed({
    operating: cash.operating.net,
    investing: cash.investing.net,
    financing: cash.financing.net,
    cashChange: cash.change,
  });
}

/** MA-1: contribution, break-even, margin of safety and operating leverage. */
export function ma1Figures({ expected }: CvpScenario): TextbookFigure[] {
  return listed({
    unitContribution: expected.unitContribution,
    contributionRatio: expected.contributionRatio,
    breakEvenVolume: expected.breakEvenVolume,
    breakEvenSales: expected.breakEvenSales,
    marginOfSafetyRatio: expected.marginOfSafety.ratio,
    operatingLeverage: expected.operatingLeverage,
  });
}

/** MA-2: standard and actual cost, and the four variances. */
export function ma2Figures({ expected }: StandardCostScenario): TextbookFigure[] {
  return listed({
    standardCost: expected.standard.total,
    actualCost: expected.actual.total,
    ...expected.variances,
  });
}

/** MA-3: the cost allocated, and the two business departments' profit before and after. */
export function ma3Figures({ expected }: SegmentScenario): TextbookFigure[] {
  const { before, after } = expected;
  const column = (report: SegmentReport, code: string) => {
    const amounts = report.columns[code];
    if (!amounts) throw new Error(`MA-3 has no ${code} column`);
    return amounts;
  };
  return listed({
    allocatedCost: column(before, "ADMIN").expense,
    salesProfitBefore: column(before, "SALES").profit,
    designProfitBefore: column(before, "DESIGN").profit,
    salesProfitAfter: column(after, "SALES").profit,
    designProfitAfter: column(after, "DESIGN").profit,
    totalProfit: before.total.profit,
  });
}

/** MA-4: the three budget variances and the budgeted and actual profit. */
export function ma4Figures({ expected }: BudgetScenario): TextbookFigure[] {
  return listed({
    revenueVariance: expected.revenue.variance,
    expenseVariance: expected.expense.variance,
    budgetProfit: expected.profit.budget,
    actualProfit: expected.profit.actual,
    profitVariance: expected.profit.variance,
  });
}

/** FA-4: the adjusted stage's indirect reconciliation and its tie to the direct method. */
export function fa4Figures({ expected }: typeof fa4IndirectCashFlow): TextbookFigure[] {
  const { netIncome, nonCashAdjustments, operating, directOperating, difference } =
    expected.adjusted;
  return listed({ netIncome, nonCashAdjustments, operating, directOperating, difference });
}

/** MA-5: the operating profit gap, its flexible and volume parts, and the overhead variances. */
export function ma5Figures({ expected }: FlexibleBudgetScenario): TextbookFigure[] {
  const profit = expected.rows.find((row) => row.key === "operatingProfit");
  if (!profit) throw new Error("MA-5 has no operating profit row");
  return listed({
    actualProfit: profit.actual,
    staticProfit: profit.static,
    flexibleBudgetVariance: profit.flexibleVariance.amount,
    salesVolumeVariance: profit.volumeVariance.amount,
    overheadVariance: expected.overhead.total.amount,
    ...Object.fromEntries(expected.overhead.variances.map(({ kind, amount }) => [kind, amount])),
  });
}

/** MA-6: the five measures and the total present value. */
export function ma6Figures({ expected }: CapitalBudgetingScenario): TextbookFigure[] {
  const { presentValueTotal, npv, profitabilityIndex, payback, discountedPayback, irr } = expected;
  return listed({ presentValueTotal, npv, profitabilityIndex, payback, discountedPayback, irr });
}

/** FA-5: each ratio's display value and the DuPont product. */
export function fa5Figures({ expected }: RatioAnalysisScenario): TextbookFigure[] {
  const { ratios, dupont } = expected;
  return listed({
    ...Object.fromEntries(Object.entries(ratios).map(([key, { display }]) => [key, display])),
    dupontProduct: dupont.product,
  });
}

/** MA-7: the activity rates, the plant-wide rate and both products' unit costs under each method. */
export function ma7Figures({ expected }: ActivityCostingScenario): TextbookFigure[] {
  const [setup, inspection, machine] = expected.activities;
  const [a, b] = expected.products;
  if (!setup || !inspection || !machine || !a || !b) throw new Error("MA-7 is incomplete");
  return listed({
    setupRate: setup.rate,
    inspectionRate: inspection.rate,
    machineRate: machine.rate,
    traditionalRate: expected.traditionalRate.display,
    productAAbcUnitCost: a.abcUnitCost,
    productATraditionalUnitCost: a.traditional.unitCost,
    productADifference: a.traditional.difference,
    productBAbcUnitCost: b.abcUnitCost,
    productBTraditionalUnitCost: b.traditional.unitCost,
    productBDifference: b.traditional.difference,
  });
}

/** FA-6: both sides' balances, additions, deductions and adjusted balances, and the difference. */
export function fa6Figures({ expected }: BankReconciliationScenario): TextbookFigure[] {
  const { book, bank, difference } = expected;
  return listed({
    bookBalance: book.balance,
    bookAdd: book.add,
    bookLess: book.less,
    bookAdjusted: book.adjusted,
    bankBalance: bank.balance,
    bankAdd: bank.add,
    bankLess: bank.less,
    bankAdjusted: bank.adjusted,
    difference,
  });
}

/** MA-8: both methods' unit costs, costs completed and in process, and the differences. */
export function ma8Figures({ expected }: ProcessCostingScenario): TextbookFigure[] {
  const { weightedAverage: average, fifo, difference } = expected;
  const shown = (cost: typeof average.completed.averageUnitCost) =>
    cost.status === "value" ? cost.value : "—";
  return listed({
    totalCost: expected.totalCost,
    averageUnitCost: average.unitCost.total,
    averageCompleted: average.completed.total,
    averageCompletedUnitCost: shown(average.completed.averageUnitCost),
    averageEndingWip: average.endingWip.total,
    fifoUnitCost: fifo.unitCost.total,
    fifoCompleted: fifo.completed.total,
    fifoCompletedUnitCost: shown(fifo.completed.averageUnitCost),
    fifoEndingWip: fifo.endingWip.total,
    completedDifference: difference.completed,
    endingWipDifference: difference.endingWip,
  });
}

/** FA-7: receivables, the required allowance, this period's adjustment, net value and ratio. */
export function fa7Figures({ expected }: BadDebtAllowanceScenario): TextbookFigure[] {
  const { allowanceRatio } = expected;
  return listed({
    totalReceivables: expected.totalReceivables,
    requiredAllowance: expected.requiredAllowance,
    existingAllowance: expected.existingAllowance,
    adjustment: expected.adjustment.amount,
    netReceivables: expected.netReceivables,
    allowanceRatio: allowanceRatio.status === "value" ? allowanceRatio.value : "—",
  });
}

/** MA-9: the incremental profit and its parts, the decision's minimum price and both profits. */
export function ma9Figures({ expected }: SpecialOrderScenario): TextbookFigure[] {
  const { incremental, profit } = expected;
  return listed({
    displacedUnits: expected.displacedUnits,
    incrementalRevenue: incremental.revenue,
    opportunityCost: incremental.opportunityCost,
    incrementalProfit: incremental.profit,
    minimumPrice: expected.minimumPrice,
    profitWithoutOrder: profit.withoutOrder,
    profitWithOrder: profit.withOrder,
  });
}

/** FA-8: the available cost and each method's cost of goods sold. */
export function fa8Figures({ expected }: InventoryCostingScenario): TextbookFigure[] {
  return listed({
    availableCost: expected.available.cost,
    fifoCostOfGoodsSold: expected.fifo.costOfGoodsSold,
    weightedAverageCostOfGoodsSold: expected.weightedAverage.costOfGoodsSold,
    movingAverageCostOfGoodsSold: expected.movingAverage.costOfGoodsSold,
    fifoGrossProfit: expected.fifo.grossProfit,
  });
}
