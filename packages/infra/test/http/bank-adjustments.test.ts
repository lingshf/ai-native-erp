// FG26-C (D1177) AC7 over the HTTP API: §6's counter, correction, date and approval rules, the
// replay and clash of a confirm, reversal, and §7's complete and reopen refusals.
import type { BankStatementService } from "@erp/core/application";
import type { BankCandidates } from "@erp/core/contracts/bank-matching";
import { describe, expect, it } from "vitest";
import { closingApi } from "../support/bank-closing-api.ts";
import { ledgerAccess, matchApi, statementsUrl } from "../support/bank-match-api.ts";
import { idCounter, seedBankTemplate } from "../support/bank-statement-seed.ts";
import { fee, interest, matchMarch, seedTextbook } from "../support/bank-textbook.ts";
import { expectFxError, overServices } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fg26c-http", seedBankTemplate);
const { closeMonth } = ledgerAccess(() => env.ledger.filename);
const seeded = () => seedTextbook(env.store);
const invalid = (reason: string) => ({ reason });

describe("FG26-C adjustment rules (AC7)", () => {
  it("holds the counter account to active, manual, not the bank, and the kind's category", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const { preview } = closingApi(call, book.nextId);
      const refusedWith = async (ask: Parameters<typeof preview>[1], reason: string) =>
        expectFxError(await preview(book.march, ask), 400, invalid(reason));
      await refusedWith({ ...fee, counterAccount: "1003" }, "counter_inactive");
      await refusedWith({ ...fee, counterAccount: "1400" }, "counter_manual");
      await refusedWith({ ...fee, counterAccount: "1000" }, "counter_self");
      await refusedWith({ ...fee, counterAccount: "4000" }, "counter_kind");
      await refusedWith({ ...interest, counterAccount: "5000" }, "counter_kind");
      const negativeInterest = { ...fee, kind: "interest" } as const;
      expect((await preview(book.march, negativeInterest)).status).toBe(200);
      const other = { ...fee, kind: "other", counterAccount: "1004" } as const;
      expect((await preview(book.march, other)).status).toBe(200);
    });
  });

  it("corrects one cent only, against a candidate voucher (L8 → B9 +0.01; L9 = B10 is no correction)", async () => {
    const book = await seeded();
    const bankEntry = await book.vouchers.bankEntry("2026-03-28", 99_999, "bank-made");
    await book.overBank(async (call) => {
      const { preview } = closingApi(call, book.nextId);
      const correct = (lineNo: number, entryId: string) =>
        preview(book.march, {
          lineNo,
          kind: "correction",
          counterAccount: "4000",
          voucher: { entryId, journalLineNo: 1 },
        });
      const centAway = await call(
        "GET",
        `${statementsUrl}/${book.march}/lines/8/candidates?amount=cent`,
      );
      expect((centAway.body as BankCandidates).items.map((item) => item.entryId)).toEqual([
        book.entries.B9,
      ]);
      expect((await correct(8, book.entries.B9)).body).toMatchObject({ dayGap: 1 });
      expectFxError(await correct(9, book.entries.B10), 400, invalid("correction_amount"));
      expectFxError(await correct(8, book.entries.B1), 400, invalid("correction_amount"));
      expectFxError(await correct(8, bankEntry), 409, invalid("not_candidate"));
    });
  });

  it("dates from the line: never before it, cross-period only when confirmed, never in a closed month", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const { preview } = closingApi(call, book.nextId);
      const dated = (date: string, confirmCrossPeriod?: boolean) =>
        preview(book.march, {
          ...fee,
          date,
          ...(confirmCrossPeriod ? { confirmCrossPeriod } : {}),
        });
      expectFxError(await dated("2026-03-30"), 400, invalid("date_before_line"));
      expectFxError(await dated("2026-04-05"), 400, invalid("cross_period_unconfirmed"));
      expect((await dated("2026-04-05", true)).body).toMatchObject({
        date: "2026-04-05",
        dayGap: 5,
      });
      closeMonth("2026-03");
      expectFxError(await dated("2026-03-31"), 400, invalid("period_closed"));
      expect((await preview(book.march, fee)).body).toMatchObject({
        date: "2026-04-01",
        dayGap: 1,
      });
    });
  });
});

describe("FG26-C confirming and reversing an adjustment (AC7)", () => {
  it("asks for approval and a current fingerprint, replays its key, and refuses a reused key", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const { fingerprint } = (await closing.preview(book.march, fee)).body as {
        fingerprint: string;
      };
      const confirm = { statementId: book.march, ...fee, commandKey: book.nextId(), fingerprint };
      const post = (body: object) =>
        call("POST", "/api/v1/companies/DEFAULT/bank-adjustments", body);
      expectFxError(await post(confirm), 400, invalid("approval_required"));
      const approved = { ...confirm, approve: true };
      expectFxError(
        await post({ ...approved, fingerprint: "f".repeat(64) }),
        409,
        invalid("stale"),
      );
      const created = await post(approved);
      expect(created.status).toBe(201);
      expect(await post(approved)).toEqual({ ...created, status: 200 });
      expectFxError(await post({ ...approved, ...interest }), 409, invalid("command_reused"));
      expectFxError(await closing.preview(book.march, fee), 409, invalid("already_matched"));
    });
  });

  it("asks to reverse a standing BANK entry first, and reverses once", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const { fee: first, correction } = await matchMarch(book, call);
      await book.vouchers.reverse(book.entries.B9, "2026-03-29");
      const owing = { reason: "unmatched_lines", lines: "8", reverseRequired: "8" };
      expectFxError(await closing.complete(book.march), 409, owing);
      const again = { lineNo: 8, kind: "other", counterAccount: "4000" } as const;
      const required = { reason: "reverse_required", adjustments: correction.adjustmentId };
      expectFxError(await closing.preview(book.march, again), 409, required);
      const standing = async (lineNo: number) =>
        (await closing.detail(book.march)).lines[lineNo - 1]?.adjustments;
      expect(await standing(6)).toEqual([first.adjustmentId]);
      expect(await standing(8)).toEqual([correction.adjustmentId]);
      const { outstanding } = await matchApi(call).reconciliation(book.march);
      const settled = outstanding.filter((line) => line.settled).map((line) => line.entryId);
      // B9 and its reversal stay in T_out, settled: no bank line will come for either.
      expect(settled).toHaveLength(2);
      expect(settled).toContain(book.entries.B9);
      expect(outstanding.length).toBeGreaterThan(settled.length);
      await closing.reverse(first.adjustmentId);
      expect(await standing(6)).toEqual([]);
      expectFxError(
        await closing.reversePreview(first.adjustmentId),
        409,
        invalid("already_reversed"),
      );
    });
  });
});

describe("FG26-C complete and reopen refusals (AC7)", () => {
  it("refuses work on a completed statement and reopens it with a reason", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      await matchMarch(book, call);
      await closing.completed(book.march);
      expectFxError(await closing.complete(book.march), 409, invalid("statement_completed"));
      expectFxError(await closing.preview(book.march, fee), 409, invalid("statement_completed"));
      expect((await closing.reopen(book.march, "   ")).status).toBe(400);
      expect((await closing.reopen(book.march)).body).toEqual({ reopened: true });
      expect((await closing.detail(book.march)).status).not.toBe("completed");
    });
  });

  it("refuses an adjustment on a voided statement", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      await matchApi(call).ok(call("POST", `${statementsUrl}/${book.april}/void`, {}));
      const refused = await closingApi(call, book.nextId).preview(book.april, {
        ...fee,
        lineNo: 1,
      });
      expectFxError(refused, 409, invalid("statement_voided"));
    });
  });

  // The journal turnover cap keeps a posted ledger within ±MAX, so the route is driven by a stub.
  it("sends a sum beyond ±MAX as 422 amount_range (D1186)", async () => {
    const complete = async () => ({ status: "unprocessable", reason: "amount_range" }) as const;
    const bankStatement = { complete } as unknown as BankStatementService;
    await overServices({ bankStatement }, async (call) => {
      const reply = await call("POST", `${statementsUrl}/${idCounter()()}/complete`, {});
      expectFxError(reply, 422, { reason: "amount_range" });
    });
  });
});
