// INV-17a AC5 and AC6a: what submission keeps and refuses, and the approval date chain.
import { MasterDataService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  countSteps,
  inventoryRejection,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../support/inventory-ledger.ts";
import { returnSteps } from "../support/inventory-returns.ts";

const env = useInventoryLedger("erp-inv17a-submit", (file) => seedInventoryTemplate(file, "100"));
const { purchase } = returnSteps(env);
const { service, submitCount, approval, approveCount, countRows } = countSteps(env);
const counted = (product: string, countedQuantity: string, surplusCost?: string) => ({
  product,
  countedQuantity,
  ...(surplusCost === undefined ? {} : { surplusCost }),
});
const invalid = (path: string, rule: string) =>
  expect.objectContaining({
    code: "INVALID_INPUT",
    issue: expect.objectContaining({ path, rule }),
  });
/** Submits, expects the refusal, and proves no header, line or event row was written. */
async function expectRefusedSubmit(lines: Parameters<typeof submitCount>[2], refusal: unknown) {
  const before = await countRows();
  await expect(submitCount("refused", "2026-06-05", lines)).rejects.toEqual(refusal);
  expect(await countRows()).toEqual(before);
}

describe("INV-17a submit (real SQLite)", () => {
  it("submit: keeps the book on the count date; a later book change is BOOK_CHANGED", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    const count = await submitCount("count-1", "2026-06-05", [
      counted("BOLT", "9"),
      counted("NUT", "0"),
    ]);
    expect(count).toMatchObject({
      number: "SC-000001",
      state: "submitted",
      countDate: "2026-06-05",
    });
    expect((await countRows()).inventory_count_lines).toEqual([
      expect.objectContaining({
        product_id: "BOLT",
        book_quantity_micros: 10_000_000,
        counted_quantity_micros: 9_000_000,
      }),
      expect.objectContaining({
        product_id: "NUT",
        book_quantity_micros: 0,
        counted_quantity_micros: 0,
      }),
    ]);
    await purchase(2, "2026-06-04", [stockLine("L1", "BOLT", "1", "1.00")]);
    await expect(service().previewApprove(approval("count-1", "2026-06-05"))).rejects.toEqual(
      inventoryRejection("INVENTORY_COUNT_BOOK_CHANGED", "lines", { products: "BOLT", total: "1" }),
    );
  });

  it("submit: duplicate products, 0 lines and 2,001 lines are INVALID_INPUT with no writes", async () => {
    await expectRefusedSubmit(
      [counted("BOLT", "1"), counted("BOLT", "2")],
      invalid("lines.1.product", "duplicate"),
    );
    await expectRefusedSubmit([], invalid("lines", "shape"));
    const tooMany = Array.from({ length: 2001 }, (_, index) => counted(`P-${index}`, "1"));
    await expectRefusedSubmit(tooMany, invalid("lines", "shape"));
  });

  it("submit: a quantity or cost past 2^53 − 1 scaled units is INVALID_INPUT with no writes", async () => {
    await expectRefusedSubmit(
      [counted("BOLT", "9007199254.740993")],
      invalid("lines.0.countedQuantity", "shape"),
    );
    await expectRefusedSubmit(
      [counted("BOLT", "1"), counted("NUT", "1", "90071992547409.93")],
      invalid("lines.1.surplusCost", "shape"),
    );
    expect(
      (await submitCount("edge", "2026-06-05", [counted("NUT", "9007199254.740991")])).state,
    ).toBe("submitted");
  });

  it("submit: surplusCost on a line counted at or below the book is INVALID_INPUT with no writes", async () => {
    await purchase(1, "2026-06-01", [stockLine("L1", "BOLT", "10", "1.00")]);
    await expectRefusedSubmit(
      [counted("BOLT", "10", "0")],
      invalid("lines.0.surplusCost", "shape"),
    );
    await expectRefusedSubmit(
      [counted("NUT", "1", "1.00"), counted("BOLT", "7", "100")],
      invalid("lines.1.surplusCost", "shape"),
    );
  });

  it("submit: unknown, non-stock and inactive products are PRODUCT_INVALID with a product state", async () => {
    const productInvalid = (product: string, productState: string) =>
      inventoryRejection("INVENTORY_COUNT_PRODUCT_INVALID", "lines.0.product", {
        product,
        productState,
      });
    await expectRefusedSubmit([counted("MISSING", "1")], productInvalid("MISSING", "unknown"));
    await expectRefusedSubmit([counted("CONSULT", "1")], productInvalid("CONSULT", "notStock"));
    const before = await countRows();
    await expect(submitCount("late", "2027-01-05", [counted("BOLT", "1")])).rejects.toEqual(
      productInvalid("BOLT", "inactive"),
    );
    expect(await countRows()).toEqual(before);
  });

  it("submit: an identical resubmission returns the original; a changed one is a conflict", async () => {
    const first = await submitCount("count-1", "2026-06-05", [counted("BOLT", "1", "1.00")]);
    expect(await submitCount("count-1", "2026-06-05", [counted("BOLT", "1", "1.00")])).toEqual(
      first,
    );
    const before = await countRows();
    await expect(
      submitCount("count-1", "2026-06-05", [counted("BOLT", "2", "1.00")]),
    ).rejects.toEqual(
      expect.objectContaining({
        code: "CONFLICT",
        issue: expect.objectContaining({ path: "countId", rule: "idempotency" }),
      }),
    );
    expect(await countRows()).toEqual(before);
  });
});

describe("INV-17a date chain (real SQLite)", () => {
  it("date chain: the accounting date may not precede the count date or the last movement", async () => {
    await purchase(1, "2026-06-10", [stockLine("L1", "BOLT", "10", "1.00")]);
    // A count dated before the last movement is accepted at submission (§16.3).
    await submitCount("count-1", "2026-06-05", [counted("BOLT", "1", "2.00")]);
    await submitCount("count-2", "2026-06-12", [counted("BOLT", "11", "2.00")]);
    const before = await countRows();
    await expect(service().previewApprove(approval("count-1", "2026-06-08"))).rejects.toEqual(
      inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", { earliestDate: "2026-06-10" }),
    );
    await expect(approveCount("count-2", "2026-06-11")).rejects.toEqual(
      inventoryRejection("INVENTORY_DATE_ORDER", "accountingDate", { earliestDate: "2026-06-12" }),
    );
    expect(await countRows()).toEqual(before);
    expect(await approveCount("count-1", "2026-06-10")).toMatchObject({ state: "posted" });
  });

  it("date chain: an accounting date in a closed period is refused", async () => {
    await submitCount("count-1", "2026-05-20", [counted("BOLT", "1", "1.00")]);
    await new MasterDataService(env.store).setPeriod(
      "DEFAULT",
      "2026-05",
      2,
      "frozen",
      "Count review",
      true,
    );
    const before = await countRows();
    await expect(approveCount("count-1", "2026-05-25")).rejects.toMatchObject({
      issue: { path: "date", rule: "period" },
    });
    expect(await countRows()).toEqual(before);
    expect(await approveCount("count-1", "2026-06-01")).toMatchObject({ state: "posted" });
  });
});
