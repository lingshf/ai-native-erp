import { describe, expect, it } from "vitest";
import {
  type FxOpenItem,
  nettingShares,
  settlementShares,
  type UnrealizedBucket,
} from "../../src/domain/fx-settlement.ts";

// Fictitious accounts: 6611/6612 unrealized gain, 6621 unrealized loss (fx design §6.6).
const bucket = (account: string, balanceMinor: bigint): UnrealizedBucket => ({
  account,
  dimensionKey: "dept=1",
  balanceMinor,
});

/** A fresh open item: nothing applied yet, all of it remaining. */
function openItem(
  side: FxOpenItem["side"],
  grossMinor: bigint,
  historicalMinor: bigint,
  buckets: UnrealizedBucket[] = [],
): FxOpenItem {
  return {
    side,
    grossMinor,
    historicalMinor,
    appliedBeforeMinor: 0n,
    historicalConsumedMinor: 0n,
    remainingMinor: grossMinor,
    buckets,
  };
}

/** 1,000.00 USD invoice at 0.90: H 90000. */
const invoice = (side: FxOpenItem["side"], buckets: UnrealizedBucket[] = []) =>
  openItem(side, 100_000n, 90_000n, buckets);
/** 500.00 USD advance or prepayment at 0.92: H 46000. */
const advance = (side: FxOpenItem["side"], buckets: UnrealizedBucket[] = []) =>
  openItem(side, 50_000n, 46_000n, buckets);

function settled(item: FxOpenItem, appliedMinor: bigint, paidAccountingMinor: bigint) {
  const result = settlementShares({ item, appliedMinor, paidAccountingMinor });
  if (!result.ok) throw new Error(`expected shares, got ${result.issue}`);
  return result;
}

const shareAmounts = (result: {
  bucketShares: readonly { account: string; shareMinor: bigint }[];
}) => result.bucketShares.map((share) => [share.account, share.shareMinor]);

describe("settlementShares", () => {
  it("example 3: two receipts realize 1200 and 3000 and leave H and U at 0", () => {
    const first = settled(invoice("debit", [bucket("6611", 2000n)]), 40_000n, 37_200n);
    expect(first).toMatchObject({
      historicalShareMinor: 36_000n,
      unrealizedShareMinor: 800n,
      realizedMinor: 1200n,
      realizedEffect: "gain",
    });
    const rest: FxOpenItem = {
      ...invoice("debit", [bucket("6611", 2000n - 800n + 1800n)]),
      appliedBeforeMinor: 40_000n,
      historicalConsumedMinor: 36_000n,
      remainingMinor: 60_000n,
    };
    const second = settled(rest, 60_000n, 57_000n);
    expect(second).toMatchObject({
      historicalShareMinor: 54_000n,
      unrealizedShareMinor: 3000n,
      realizedMinor: 3000n,
    });
    expect(90_000n - 36_000n - second.historicalShareMinor).toBe(0n);
    expect(3000n - second.unrealizedShareMinor).toBe(0n);
  });

  it("example 3 payable mirror: paying 400.00 realizes a 1200 loss", () => {
    const payment = settled(invoice("credit", [bucket("6621", 2000n)]), 40_000n, 37_200n);
    expect(payment).toMatchObject({ realizedMinor: 1200n, realizedEffect: "loss" });
    expect(shareAmounts(payment)).toEqual([["6621", 800n]]);
  });

  it("example 7a: gain and loss buckets are released on their own accounts", () => {
    const buckets = [bucket("6611", 2000n), bucket("6621", -1000n)];
    const receipt = settled(invoice("debit", buckets), 40_000n, 37_200n);
    expect(shareAmounts(receipt)).toEqual([
      ["6611", 800n],
      ["6621", -400n],
    ]);
    expect(receipt).toMatchObject({ unrealizedShareMinor: 400n, realizedMinor: 1200n });
    expect(receipt.bucketShares.every((share) => share.dimensionKey === "dept=1")).toBe(true);
  });

  it("example 7b: buckets from two settings versions keep their original accounts", () => {
    const buckets = [bucket("6611", 2000n), bucket("6612", 3000n)];
    const receipt = settled(invoice("debit", buckets), 40_000n, 38_400n);
    expect(shareAmounts(receipt)).toEqual([
      ["6611", 800n],
      ["6612", 1200n],
    ]);
    expect(receipt.realizedMinor).toBe(2400n);
  });

  it("the final settlement takes every bucket in full", () => {
    const rest: FxOpenItem = {
      ...invoice("debit", [bucket("6611", 1201n), bucket("6621", -601n)]),
      appliedBeforeMinor: 40_000n,
      historicalConsumedMinor: 36_000n,
      remainingMinor: 60_000n,
    };
    expect(shareAmounts(settled(rest, 60_000n, 57_000n))).toEqual([
      ["6611", 1201n],
      ["6621", -601n],
    ]);
  });

  it("rejects an application beyond the remaining and reports overflow", () => {
    const item = invoice("debit");
    const result = (appliedMinor: bigint, paidAccountingMinor = 0n) =>
      settlementShares({ item, appliedMinor, paidAccountingMinor });
    expect(result(100_001n)).toEqual({ ok: false, issue: "amount_invalid" });
    expect(result(0n)).toEqual({ ok: false, issue: "amount_invalid" });
    const inconsistent = { ...item, remainingMinor: 60_000n };
    expect(
      settlementShares({ item: inconsistent, appliedMinor: 1n, paidAccountingMinor: 0n }),
    ).toEqual({ ok: false, issue: "amount_invalid" });
    const huge = -BigInt(Number.MAX_SAFE_INTEGER);
    expect(result(40_000n, huge)).toEqual({ ok: false, issue: "overflow" });
  });
});

function netted(input: Parameters<typeof nettingShares>[0]) {
  const result = nettingShares(input);
  if (!result.ok) throw new Error(`expected shares, got ${result.issue}`);
  return result;
}

describe("nettingShares", () => {
  const apply = (invoiceItem: FxOpenItem, offset: FxOpenItem) =>
    netted({ invoice: invoiceItem, offset, appliedMinor: 50_000n });

  it("example 4 and its payable mirror: +1000 gain, −1000 loss", () => {
    const receivable = apply(invoice("debit"), advance("credit"));
    expect(receivable.invoice.historicalShareMinor).toBe(45_000n);
    expect(receivable.offset.historicalShareMinor).toBe(46_000n);
    expect(receivable).toMatchObject({ differenceMinor: 1000n, differenceEffect: "gain" });
    const payable = apply(invoice("credit"), advance("debit"));
    expect(payable).toMatchObject({ differenceMinor: -1000n, differenceEffect: "loss" });
  });

  it("example 5: both sides release their own buckets; 1000 gain", () => {
    const result = apply(
      invoice("debit", [bucket("6611", 5000n)]),
      advance("credit", [bucket("6621", 1500n)]),
    );
    expect(result.invoice.historicalShareMinor).toBe(45_000n);
    expect(shareAmounts(result.invoice)).toEqual([["6611", 2500n]]);
    expect(result.offset.historicalShareMinor).toBe(46_000n);
    expect(shareAmounts(result.offset)).toEqual([["6621", 1500n]]);
    expect(result).toMatchObject({ differenceMinor: 1000n, differenceEffect: "gain" });
  });

  it("example 6 (payable mirror of 5): loss bucket 2500, gain bucket 1500, 1000 loss", () => {
    const result = apply(
      invoice("credit", [bucket("6621", 5000n)]),
      advance("debit", [bucket("6611", 1500n)]),
    );
    expect(shareAmounts(result.invoice)).toEqual([["6621", 2500n]]);
    expect(shareAmounts(result.offset)).toEqual([["6611", 1500n]]);
    expect(result).toMatchObject({ differenceMinor: -1000n, differenceEffect: "loss" });
  });

  it("a credit note against its revalued invoice releases U and realizes nothing", () => {
    const result = netted({
      invoice: invoice("debit", [bucket("6611", 2000n)]),
      offset: openItem("credit", 20_000n, 18_000n),
      appliedMinor: 20_000n,
    });
    expect(result.invoice.historicalShareMinor).toBe(18_000n);
    expect(shareAmounts(result.invoice)).toEqual([["6611", 400n]]);
    expect(result).toMatchObject({ differenceMinor: 0n, differenceEffect: "none" });
  });

  it("D776: a credit note clearing a rounded invoice leaves its H at exactly 0", () => {
    // G 4, H 2 (rate 0.6 at equal scales): a settlement of 3 takes round(2 × 3/4) = 2.
    const settledThree: FxOpenItem = {
      ...openItem("debit", 4n, 2n, [bucket("6611", 3n)]),
      appliedBeforeMinor: 3n,
      historicalConsumedMinor: 2n,
      remainingMinor: 1n,
    };
    const result = netted({
      invoice: settledThree,
      offset: openItem("credit", 1n, 1n),
      appliedMinor: 1n,
    });
    expect(2n - 2n - result.invoice.historicalShareMinor).toBe(0n);
    expect(shareAmounts(result.invoice)).toEqual([["6611", 3n]]);
    expect(result).toMatchObject({ differenceMinor: 1n, differenceEffect: "gain" });
  });
  it("rejects two items on the same side", () => {
    const input = {
      invoice: invoice("debit"),
      offset: advance("debit"),
      appliedMinor: 50_000n,
    };
    expect(nettingShares(input)).toEqual({ ok: false, issue: "sides_not_opposite" });
  });
});
