import { describe, expect, it } from "vitest";
import {
  tradeActionPreviewSchema,
  tradeSettlementPreviewSchema,
} from "../../src/contracts/index.ts";
import { reversedEffect } from "../../src/domain/fx-settlement.ts";
import type { TradeActionRecord, TradeSettlementReceipt } from "../../src/domain/index.ts";
import { sourceEffect, withRealizedEffect } from "../../src/application/trade-fx-effects.ts";

// FX-14 (D895): the realized direction by source, its reversal, the contract's amount/direction
// pairing, and the fill-in of receipts stored before FX-14 (missing directions only, one batch read).
const itemId = "00000000-0000-4000-8000-000000000001";
const share = (realizedAccMinor: number, realizedEffect?: string) => ({
  itemId,
  histAccMinor: 0,
  unrealizedAccMinor: 0,
  realizedAccMinor,
  ...(realizedEffect ? { realizedEffect } : {}),
});
const arInvoice = { kind: "invoice", side: "AR" } as const;
const apInvoice = { kind: "invoice", side: "AP" } as const;

describe("realized direction rules", () => {
  it("reads a settlement by the item's balance side and netting by the sign", () => {
    expect(sourceEffect("settlement", 10000, arInvoice)).toBe("gain");
    expect(sourceEffect("settlement", 5000, apInvoice)).toBe("loss");
    expect(sourceEffect("settlement", -5000, apInvoice)).toBe("gain");
    expect(sourceEffect("settlement", 100, { kind: "advance", side: "AR" })).toBe("loss");
    expect(sourceEffect("action", 10000, undefined)).toBe("gain");
    expect(sourceEffect("action", -10000, apInvoice)).toBe("loss");
    expect(sourceEffect("settlement", 0, arInvoice)).toBe("none");
    expect(() => sourceEffect("settlement", 1, undefined)).toThrow();
  });

  it("flips gain and loss on reversal and keeps none", () => {
    expect([reversedEffect("gain"), reversedEffect("loss"), reversedEffect("none")]).toEqual([
      "loss",
      "gain",
      "none",
    ]);
  });
});

describe("realized direction contract", () => {
  const fx = tradeActionPreviewSchema.shape.fx;
  it("requires a direction, none exactly when the amount is 0", () => {
    expect(fx.safeParse({ items: [share(100, "gain")] }).success).toBe(true);
    expect(fx.safeParse({ items: [share(0, "none")] }).success).toBe(true);
    expect(fx.safeParse({ items: [share(100)] }).success).toBe(false);
    expect(fx.safeParse({ items: [share(0, "gain")] }).success).toBe(false);
    expect(fx.safeParse({ items: [share(-100, "none")] }).success).toBe(false);
    const settlement = tradeSettlementPreviewSchema.shape.fx.unwrap();
    const row = { ...share(0, "loss"), paidAccMinor: 0, discountAccMinor: 0 };
    const rate = { currency: "USD", type: "spot", validFrom: "2026-07-01", version: 1 };
    const parsed = settlement.safeParse({ rate, settingsRevision: 1, items: [row] });
    expect(parsed.error?.issues.map((issue) => issue.message)).toContain("effect_amount");
  });
});

/** A repository that counts its calls; items are an AP invoice unless named in `sides`. */
function repo(source?: Partial<TradeActionRecord>) {
  const calls = { openItemSides: 0, tradeAction: 0 };
  return {
    calls,
    repo: {
      openItemSides: async (_: string, ids: readonly string[]) => {
        calls.openItemSides += 1;
        return ids.map((id) => ({ itemId: id, ...apInvoice }));
      },
      tradeAction: async () => {
        calls.tradeAction += 1;
        return (source ?? null) as TradeActionRecord | null;
      },
    },
  };
}
const settlementReceipt = (...items: object[]) =>
  ({
    fx: { items: items.map((item) => ({ ...item, paidAccMinor: 0, discountAccMinor: 0 })) },
  }) as never as TradeSettlementReceipt;
const record = (command: object, items: object[]) =>
  ({
    command,
    receipt: { changes: [{ after: { itemId, ...apInvoice } }], fx: { items } },
  }) as never as TradeActionRecord;
const effectsOf = (fx: unknown) =>
  (fx as { items: { realizedEffect: string }[] }).items.map((row) => row.realizedEffect);

describe("withRealizedEffect", () => {
  it("fills a stored settlement's rows with one batch read, and leaves filled ones alone", async () => {
    const { calls, repo: stored } = repo();
    const legacy = settlementReceipt(share(5000), share(-5000), share(0));
    const filled = await withRealizedEffect.settlement(stored, "DEFAULT", legacy);
    expect(effectsOf(filled.fx)).toEqual(["loss", "gain", "none"]);
    expect(calls.openItemSides).toBe(1);
    const current = settlementReceipt(share(5000, "loss"));
    expect(await withRealizedEffect.settlement(stored, "DEFAULT", current)).toBe(current);
    expect(calls.openItemSides).toBe(1);
  });

  it("fills netting by sign and a cancellation with none, without reads", async () => {
    const { calls, repo: stored } = repo();
    const apply = await withRealizedEffect.action(
      stored,
      "DEFAULT",
      record({ kind: "apply" }, [share(0), share(-10000)]),
    );
    expect(effectsOf(apply.receipt.fx)).toEqual(["none", "loss"]);
    const cancel = await withRealizedEffect.action(
      stored,
      "DEFAULT",
      record({ kind: "cancel" }, [share(0)]),
    );
    expect(effectsOf(cancel.receipt.fx)).toEqual(["none"]);
    expect(calls).toEqual({ openItemSides: 0, tradeAction: 0 });
  });

  it("flips a reversed AP settlement (E8) and a reversed AP netting (E10) by their source", async () => {
    const reverse = (rows: object[]) => record({ kind: "reverse", settlementId: itemId }, rows);
    const ofSettlement = repo(undefined);
    const e8 = await withRealizedEffect.action(
      ofSettlement.repo,
      "DEFAULT",
      reverse([share(-5000)]),
    );
    expect(effectsOf(e8.receipt.fx)).toEqual(["gain"]);
    const ofNetting = repo({ command: { kind: "apply" } as TradeActionRecord["command"] });
    const e10 = await withRealizedEffect.action(
      ofNetting.repo,
      "DEFAULT",
      reverse([share(0), share(-10000)]),
    );
    expect(effectsOf(e10.receipt.fx)).toEqual(["none", "loss"]);
    expect([ofSettlement.calls.openItemSides, ofNetting.calls.openItemSides]).toEqual([0, 0]);
  });
});
