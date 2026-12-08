import { describe, expect, it } from "vitest";
import {
  invoiceActionGross,
  invoiceActionTotals,
  invoiceLineSummary,
  invoiceSettlementTotals,
} from "../../src/application/ai-interpret-scopes/trade-invoice.ts";
import type {
  OpenItem,
  TradeActionRecord,
  TradeDocumentLine,
  TradeSettlementReceipt,
} from "../../src/domain/index.ts";

// AI-21 (D1038): the per-invoice sums of the tradeInvoice scope. Records carry only the fields the
// sums read; invoices A and B share one apply / reverse receipt (AC2a).
const [A, B, CREDIT] = ["item-a", "item-b", "item-credit"];
const item = (itemId: string, remainingGross: number) => ({ itemId, remainingGross }) as OpenItem;
const change = (itemId: string, before: number | null, after: number) => ({
  before: before === null ? null : item(itemId, before),
  after: item(itemId, after),
});
const action = (kind: string, gross: number, changes: ReturnType<typeof change>[] = []) =>
  ({ receipt: { kind, gross, changes } }) as unknown as TradeActionRecord;

// One apply of a 100.00 credit: 60.00 to A, 40.00 to B; one reversal restoring the same split.
const apply = action("apply", 10000, [
  change(CREDIT, 10000, 0),
  change(A, 16950, 10950),
  change(B, 9040, 5040),
]);
const reverse = action("reverse", 10000, [change(A, 10950, 16950), change(B, 5040, 9040)]);

describe("invoiceActionGross (AI-21, AC2a)", () => {
  it("counts only this invoice's balance change on an apply or reverse across two invoices", () => {
    expect([invoiceActionGross(apply, A), invoiceActionGross(apply, B)]).toEqual([6000, 4000]);
    expect([invoiceActionGross(reverse, A), invoiceActionGross(reverse, B)]).toEqual([6000, 4000]);
  });

  it("is 0 for an apply or reverse without a prior state of this invoice", () => {
    expect(invoiceActionGross(apply, "item-other")).toBe(0);
    expect(invoiceActionGross(action("reverse", 500, [change(A, null, 500)]), A)).toBe(0);
  });

  it("counts the whole receipt of an advance, credit or cancel", () => {
    for (const kind of ["advance", "credit", "cancel"])
      expect(invoiceActionGross(action(kind, 5650, [change(A, 16950, 11300)]), A)).toBe(5650);
  });
});

describe("invoiceActionTotals (AI-21)", () => {
  it("sums each kind for this invoice and reports kinds it never had as zero", () => {
    const totals = invoiceActionTotals([action("credit", 5650), apply, reverse], A, 2);
    expect(totals).toEqual({
      advance: { count: 0, gross: "0.00" },
      credit: { count: 1, gross: "56.50" },
      apply: { count: 1, gross: "60.00" },
      cancel: { count: 0, gross: "0.00" },
      reverse: { count: 1, gross: "60.00" },
    });
  });
});

describe("invoiceSettlementTotals (AI-21)", () => {
  const allocation = (itemId: string, gross: number, discount: number) => ({
    itemId,
    gross,
    cash: gross - discount,
    discount,
  });
  const settlements = [
    { allocations: [allocation(A, 6000, 90), allocation(B, 4000, 60)] },
    { allocations: [allocation(B, 1000, 0)] },
    { allocations: [allocation(A, 2000, 0)] },
  ] as unknown as TradeSettlementReceipt[];

  it("counts the settlements touching this invoice and sums only its allocations", () => {
    expect(invoiceSettlementTotals(settlements, A, 2)).toEqual({
      count: 2,
      gross: "80.00",
      cash: "79.10",
      discount: "0.90",
    });
    expect(invoiceSettlementTotals([], A, 2)).toEqual({
      count: 0,
      gross: "0.00",
      cash: "0.00",
      discount: "0.00",
    });
  });
});

describe("invoiceLineSummary (AI-21, AC3)", () => {
  const line = (lineNo: number) =>
    ({
      lineNo,
      lineId: `L${lineNo}`,
      product: "P",
      quantity: "1",
      unitPrice: "1.00",
      discountPercent: "0",
      ratePercent: "13",
      net: 100,
      tax: 13,
      gross: 113,
    }) as TradeDocumentLine;

  it("lists the first 10 lines by line number without ids or codes and counts the rest", () => {
    const lines = [12, 3, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11].map(line);
    const summary = invoiceLineSummary(lines, 2);
    expect(summary.lines.map(({ lineNo }) => lineNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(summary).toMatchObject({ lineCount: 12, omittedLines: 2 });
    expect(summary.lines[0]).toEqual({
      lineNo: 1,
      quantity: "1",
      unitPrice: "1.00",
      discountPercent: "0",
      ratePercent: "13",
      net: "1.00",
      tax: "0.13",
      gross: "1.13",
    });
  });
});
