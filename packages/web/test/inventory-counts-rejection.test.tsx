import { describe, expect, it } from "vitest";
import { rejectionText } from "../src/inventory/counts/count-rejection.tsx";
import { MasterDataFailure } from "../src/master-data-client.ts";
import { inventoryText } from "../src/ui/inventory-labels.ts";

const zh = inventoryText("zh");
const en = inventoryText("en");
const uuid = "00000000-0000-4000-8000-000000000009";
describe("stock count refusal texts", () => {
  const failure = (params: Record<string, string>) =>
    new MasterDataFailure("http", 400, {
      ...{ code: "INVALID_REQUEST", messageKey: "api.error.invalidInput", params },
      ...{ fieldErrors: [], requestId: uuid, retryable: false },
    });
  const cases = [
    [{ reason: "INVENTORY_COUNT_ACCOUNT_MISSING", products: "BOLT", account: "overage" }, "BOLT"],
    [{ reason: "INVENTORY_COUNT_COST_MISSING", products: "A,B", total: "25" }, "A, B"],
    [{ reason: "INVENTORY_COUNT_BOOK_CHANGED", products: "NUT" }, "NUT"],
    [{ reason: "INVENTORY_DATE_ORDER", earliestDate: "2026-06-07" }, "2026-06-07"],
    [
      {
        reason: "INSUFFICIENT_STOCK",
        product: "BOLT",
        availableQuantity: "1",
        requiredQuantity: "2",
      },
      "BOLT",
    ],
    [{ reason: "INVENTORY_COUNT_JOURNAL_TOO_LARGE", lines: "2001", limit: "2000" }, "2001"],
    [{ reason: "INVENTORY_COUNT_STATE", state: "posted", action: "approve" }, "posted"],
  ] as const;

  it.each(cases)("%o reads in both languages", (params, shown) => {
    for (const t of [zh, en]) {
      const text = rejectionText(t, failure(params));
      expect(text).not.toBe(t("master.error"));
      expect(text).not.toMatch(/\{\w+\}/u);
      if (params.reason !== "INVENTORY_COUNT_STATE") expect(text).toContain(shown);
    }
    const state = rejectionText(en, failure(cases[6][0]));
    expect(state).toContain(en("inv.count.status.posted"));
  });

  it("names 20 products, then how many more, and reads a stale preview as a conflict", () => {
    const more = rejectionText(
      zh,
      failure({ reason: "INVENTORY_COUNT_COST_MISSING", products: "A,B", total: "25" }),
    );
    expect(more).toContain(zh("inv.count.more", { n: 23 }));
    const stale = new MasterDataFailure("http", 409, {
      ...{ code: "CONFLICT", messageKey: "api.error.conflict", params: {} },
      ...{ fieldErrors: [], requestId: uuid, retryable: false },
    });
    expect(rejectionText(en, stale)).toBe(en("inv.count.stale"));
    expect(rejectionText(en, failure({ reason: "UNKNOWN" }))).toBe(en("master.error"));
  });

  it("names the account by its movement kind", () => {
    const params = {
      reason: "INVENTORY_COUNT_ACCOUNT_MISSING",
      products: "BOLT",
      account: "overage",
    };
    expect(rejectionText(zh, failure(params))).toContain(zh("inv.kind.count_surplus"));
  });
});
