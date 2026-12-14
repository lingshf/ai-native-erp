// FG26-C (D1177, D1194) AC8: the task book's §6–§7 worked examples end to end over the HTTP API —
// complete with its counter-examples, reversing and re-adjusting a fee within and across the
// cut-off, and a match lost after completion and its recovery.
import { describe, expect, it } from "vitest";
import { closingApi } from "../support/bank-closing-api.ts";
import { ledgerAccess, matchApi } from "../support/bank-match-api.ts";
import { seedBankTemplate } from "../support/bank-statement-seed.ts";
import {
  fee,
  matchApril,
  matchMarch,
  matchMarchButFee,
  seedTextbook,
} from "../support/bank-textbook.ts";
import { expectFxError } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fg26c-scenario", seedBankTemplate);
const { closeMonth } = ledgerAccess(() => env.ledger.filename);

const figuresOf = (bEnd: string, tOut: string, tAhead: string, difference = "0.00") => ({
  bEnd,
  tOut,
  tAhead,
  difference,
});
const marchDone = figuresOf("57777.34", "350.00", "600.00");

describe("FG26-C completing the §7 worked example (AC8)", () => {
  it("completes March at 57,777.34 / 350.00 / 600.00, then April, after its counter-examples", async () => {
    const book = await seedTextbook(env.store);
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      await matchMarchButFee(book, call);
      const unmatched = { reason: "unmatched_lines", lines: "6", reverseRequired: "" };
      expectFxError(await closing.complete(book.march), 409, unmatched);
      await closing.adjusted(book.march, fee);
      expectFxError(await closing.complete(book.april), 409, { reason: "previous_open" });
      expect(await closing.figures(book.march)).toEqual(marchDone);
      const { difference: _, ...snapshot } = marchDone;
      expect(await closing.completed(book.march)).toEqual(snapshot);
      await matchApril(book, call);
      expect(await closing.figures(book.april)).toEqual(figuresOf("58377.34", "0.00", "0.00"));
      await closing.completed(book.april);
      expect((await closing.detail(book.april)).status).toBe("completed");
    });
  });

  it("refuses a 200.00 difference from a bank voucher dated before reconcile_from", async () => {
    const book = await seedTextbook(env.store);
    await book.vouchers.voucher("2026-02-27", -20_000, "late bank charge");
    await book.overBank(async (call) => {
      await matchMarch(book, call);
      const refused = await closingApi(call, book.nextId).complete(book.march);
      expectFxError(refused, 409, { reason: "reconcile_difference", difference: "200.00" });
    });
  });
});

describe("FG26-C reversing and re-adjusting L6's fee (§6 examples, D1194)", () => {
  it("example 1: same-day reversal leaves −35.00; each later entry takes the next ordinal", async () => {
    const book = await seedTextbook(env.store);
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const { fee: first } = await matchMarch(book, call);
      const refOf = async (reply: ReturnType<typeof closing.preview>) =>
        ((await reply).body as { sourceRef: string }).sourceRef;
      const lineRef = `BANK:${book.march}:6`;
      expect(await refOf(closing.reversePreview(first.adjustmentId))).toBe(`${lineRef}:rev`);
      await closing.reverse(first.adjustmentId);
      expect(await closing.figures(book.march)).toEqual(
        figuresOf("57812.34", "350.00", "600.00", "-35.00"),
      );
      const unmatched = { reason: "unmatched_lines", lines: "6", reverseRequired: "" };
      expectFxError(await closing.complete(book.march), 409, unmatched);
      expect(await refOf(closing.preview(book.march, fee))).toBe(`${lineRef}:adj:2`);
      const second = await closing.adjusted(book.march, fee);
      expect(await refOf(closing.reversePreview(second.adjustmentId))).toBe(`${lineRef}:rev:2`);
      await closing.reverse(second.adjustmentId);
      expect(await refOf(closing.preview(book.march, fee))).toBe(`${lineRef}:adj:3`);
      await closing.adjusted(book.march, fee);
      expect(await closing.figures(book.march)).toEqual(marchDone);
      await closing.completed(book.march);
    });
  });

  it("example 2: across a closed March, both entries fall on 04-01 and both statements complete", async () => {
    const book = await seedTextbook(env.store);
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const { fee: first } = await matchMarch(book, call);
      await closing.completed(book.march);
      closeMonth("2026-03");
      expectFxError(await closing.reversePreview(first.adjustmentId), 409, {
        reason: "statement_completed",
      });
      expect((await closing.reopen(book.march)).status).toBe(200);
      const reversal = (await closing.reversePreview(first.adjustmentId)).body;
      expect(reversal).toMatchObject({ date: "2026-04-01" });
      await closing.reverse(first.adjustmentId);
      expect(await closing.figures(book.march)).toEqual(
        figuresOf("57777.34", "315.00", "600.00", "-35.00"),
      );
      expect((await closing.preview(book.march, fee)).body).toMatchObject({
        date: "2026-04-01",
        dayGap: 1,
      });
      await closing.adjusted(book.march, fee);
      expect(await closing.figures(book.march)).toEqual(figuresOf("57777.34", "315.00", "565.00"));
      await closing.completed(book.march);
      await matchApril(book, call);
      expect(await closing.figures(book.april)).toEqual(figuresOf("58377.34", "0.00", "0.00"));
      await closing.completed(book.april);
    });
  });
});

describe("FG26-C a match lost after completion (§7)", () => {
  it("flags L1, blocks April with previous_invalid, and recovers after reopening March", async () => {
    const book = await seedTextbook(env.store);
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      await matchMarch(book, call);
      await closing.completed(book.march);
      await book.vouchers.reverse(book.entries.B1, "2026-04-05");
      const march = await closing.detail(book.march);
      expect([march.status, march.invalidatedLines]).toEqual(["completed", [1]]);
      expect(await closing.figures(book.march)).toEqual(
        figuresOf("57777.34", "12350.00", "600.00", "12000.00"),
      );
      await matchApril(book, call);
      const previous = { reason: "previous_invalid", statements: "2026-03:1" };
      expectFxError(await closing.complete(book.april), 409, previous);
      expectFxError(await closing.reopen(book.april), 409, { reason: "reopen_not_latest" });
      expect((await closing.reopen(book.march)).status).toBe(200);
      const replacement = await book.vouchers.voucher("2026-04-05", 1_200_000, "p-r1b");
      const bank = matchApi(call);
      await bank.ok(bank.match(book.march, 1, replacement, true), 201);
      expect(await closing.figures(book.march)).toEqual(
        figuresOf("57777.34", "12350.00", "12600.00"),
      );
      await closing.completed(book.march);
      await closing.completed(book.april);
    });
  });
});
