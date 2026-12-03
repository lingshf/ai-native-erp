// AI-06 (D864) AC3: the payload each scope must carry, derived field for field from the trade
// report endpoints the pages show (scale 2 for every currency of the hand fixture).
import type {
  TradeItemDetailDto,
  TradeReconciliationDto,
  TradeReportDto,
} from "@erp/core/contracts/trade-reporting";
import { formatMinor } from "@erp/core/domain";

const money = (minor: number) => formatMinor(minor, 2);

/** `ageing`: every per-currency total and the overdue items, most overdue first. */
export function ageingFromReport(report: TradeReportDto) {
  return {
    currencies: report.totals.map((t) => ({
      currency: t.currency,
      invoiceGross: money(t.invoiceGrossMinor),
      notDue: money(t.notDue),
      overdue1_30: money(t.overdue1_30),
      overdue31_60: money(t.overdue31_60),
      overdue61_90: money(t.overdue61_90),
      overdue91Plus: money(t.overdue91Plus),
      creditGross: money(t.creditGrossMinor),
      advanceGross: money(t.advanceGrossMinor),
      accGross: money(t.accGrossMinor),
    })),
    overdue: report.items
      .filter((item) => (item.overdueDays ?? 0) > 0)
      .sort(
        (a, b) =>
          (b.overdueDays ?? 0) - (a.overdueDays ?? 0) || (a.documentId < b.documentId ? -1 : 1),
      )
      .slice(0, 10)
      .map((item) => ({
        currency: item.currency,
        remaining: money(item.remainingGrossMinor),
        dueDate: item.dueDate,
        overdueDays: item.overdueDays,
        bucket: item.ageingBucket,
      })),
  };
}

/** `reconciliation`: each row's seven signed amounts in the accounting currency (names aside). */
export function reconciliationFromReport(report: TradeReconciliationDto, currency: string) {
  return report.rows.map((row) => ({
    code: row.account,
    currency,
    subledger: money(row.subledgerMinor),
    tradeGl: money(row.tradeGlMinor),
    openingGl: money(row.openingGlMinor),
    otherSource: money(row.otherSourceMinor),
    gl: money(row.glMinor),
    tradeDifference: money(row.tradeDifferenceMinor),
    difference: money(row.differenceMinor),
  }));
}

/** `tradeItem`: the detail endpoint's item, its amounts and its own settlement allocations. */
export function tradeItemFromDetail(detail: TradeItemDetailDto) {
  const { selected, current, document } = detail;
  const settled = detail.settlements
    .flatMap((settlement) => settlement.allocations)
    .filter((allocation) => allocation.itemId === selected.documentId);
  return {
    kind: selected.kind,
    side: selected.side,
    currency: selected.currency,
    documentDate: selected.documentDate,
    dueDate: selected.dueDate,
    discountDate: current.discountDate || null,
    original: { gross: money(current.gross), net: money(current.net), tax: money(current.tax) },
    remaining: {
      gross: money(selected.remainingGrossMinor),
      net: money(selected.remainingNetMinor),
      tax: money(selected.remainingTaxMinor),
    },
    bucket: selected.ageingBucket,
    overdueDays: selected.overdueDays,
    settlementCount: detail.settlements.length,
    settledGross: money(settled.reduce((sum, allocation) => sum + allocation.gross, 0)),
    lines: document && {
      count: document.lines.length,
      taxCodes: [...new Set(document.lines.map((line) => line.taxCode))].sort(),
    },
  };
}
