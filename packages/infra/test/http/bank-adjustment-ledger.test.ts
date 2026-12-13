// FG26-C (D1177) AC7, what an adjustment, correction and reversal write to the ledger: the Dr/Cr
// direction by sign, the BANK module, a −0.01 correction across the cut-off, the reversal's dates,
// and §6's two rematch examples, each netting to the line amount on the bank account.
import type { BankPostingPreview } from "@erp/core/contracts/bank-closing";
import { describe, expect, it } from "vitest";
import { closingApi } from "../support/bank-closing-api.ts";
import { ledgerAccess, matchApi } from "../support/bank-match-api.ts";
import { seedBankTemplate } from "../support/bank-statement-seed.ts";
import {
  fee,
  interest,
  matchMarch,
  seedTextbook,
  textbookStatements,
} from "../support/bank-textbook.ts";
import { expectFxError } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fg26c-ledger", seedBankTemplate);
const { read, closeMonth } = ledgerAccess(() => env.ledger.filename);
const seeded = () => seedTextbook(env.store);

const postingLines = (preview: BankPostingPreview) =>
  preview.lines.map(({ account, debit, credit }) => ({ account, debit, credit }));
const moduleOf = (entryId: string) =>
  read((db) =>
    db
      .prepare(
        `SELECT json_extract(r.result,'$.module') AS module FROM journal_entries j
           JOIN receipts r ON r.company_id=j.company_id AND r.idempotency_key=j.receipt_key
          WHERE j.id=?`,
      )
      .get(entryId),
  );
/** The net of `entryIds` on bank account 1000, in minor units. */
const bankNet = (...entryIds: string[]) =>
  read(
    (db) =>
      db
        .prepare(
          `SELECT sum(debit_minor-credit_minor) AS net FROM journal_lines
            WHERE account_code='1000' AND entry_id IN (${entryIds.map(() => "?").join(",")})`,
        )
        .get(...entryIds) as { net: number },
  ).net;

describe("FG26-C the entries an adjustment writes (AC7)", () => {
  it("debits the counter for a payment, credits it for a receipt, through the BANK module", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const previewOf = async (ask: typeof fee | typeof interest) =>
        postingLines((await closing.preview(book.march, ask)).body as BankPostingPreview);
      expect(await previewOf(fee)).toEqual(
        expect.arrayContaining([
          { account: "5000", debit: "35.00", credit: "" },
          { account: "1000", debit: "", credit: "35.00" },
        ]),
      );
      expect(await previewOf(interest)).toEqual(
        expect.arrayContaining([
          { account: "1000", debit: "12.34", credit: "" },
          { account: "4000", debit: "", credit: "12.34" },
        ]),
      );
      const { entryId } = await closing.adjusted(book.march, fee);
      expect(moduleOf(entryId)).toEqual({ module: "BANK" });
    });
  });

  it("posts a line whose reference and description are as long as the CSV allows", async () => {
    // 100 + 1 + 200 astral characters = 501 UTF-16 units; the journal memo holds 200.
    const reference = "R".repeat(100);
    const description = "𝔅".repeat(200);
    const { march } = textbookStatements;
    const longFee = march.csv.replace("BANK FEE,Bank fee", `${reference},${description}`);
    const book = await seedTextbook(env.store, [{ ...march, csv: longFee }]);
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const { entryId } = await closing.adjusted(book.march, fee);
      const memo = `${reference} ${"𝔅".repeat(49)}…`;
      expect(memo).toHaveLength(200);
      expect(
        read((db) => db.prepare("SELECT memo FROM journal_entries WHERE id=?").get(entryId)),
      ).toEqual({ memo });
      const line = (await closing.detail(book.march)).lines[fee.lineNo - 1];
      expect(line).toMatchObject({ reference, description });
    });
  });

  it("corrects L9 by −0.01 against 600.01 on 04-01: the voucher goes to T_ahead, difference 0", async () => {
    const book = await seeded();
    const late = await book.vouchers.voucher("2026-04-01", 60_001, "p-r4b");
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const bank = matchApi(call);
      await matchMarch(book, call);
      const l9 = (await closing.detail(book.march)).lines[8]?.match;
      await bank.ok(bank.unmatch(l9?.id ?? ""));
      const correction = {
        lineNo: 9,
        kind: "correction",
        counterAccount: "4000",
        voucher: { entryId: late, journalLineNo: 1 },
      } as const;
      const preview = (await closing.preview(book.march, correction)).body as BankPostingPreview;
      expect(preview).toMatchObject({ date: "2026-03-31", dayGap: 1 });
      expect(postingLines(preview)).toEqual(
        expect.arrayContaining([
          { account: "4000", debit: "0.01", credit: "" },
          { account: "1000", debit: "", credit: "0.01" },
        ]),
      );
      await closing.adjusted(book.march, correction);
      expect(await closing.figures(book.march)).toEqual({
        bEnd: "57777.33",
        tOut: "350.00",
        tAhead: "600.01",
        difference: "0.00",
      });
      await closing.completed(book.march);
    });
  });
});

describe("FG26-C dating a reversal (AC7, D1177 ⑤)", () => {
  it("refuses a date before the correction chain, and period_closed with no open period", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const { fee: first } = await matchMarch(book, call);
      const early = await closing.reversePreview(first.adjustmentId, "2026-03-30");
      expect(early.status).toBe(400);
      const fieldError = { path: "date", messageKey: "api.error.journals.correction" };
      expect(early.body).toMatchObject({ fieldErrors: [fieldError] });
      for (let month = 3; month <= 12; month++)
        closeMonth(`2026-${String(month).padStart(2, "0")}`);
      expectFxError(await closing.reversePreview(first.adjustmentId), 400, {
        reason: "period_closed",
      });
    });
  });
});

describe("FG26-C rematching a line whose correction stands (§6 examples)", () => {
  it("L8: B9 reversed by its module → reverse K8 first, then B9b nets B9b + K8 + RK8 = 1,000.00", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const bank = matchApi(call);
      const { correction } = await matchMarch(book, call);
      await book.vouchers.reverse(book.entries.B9, "2026-03-29");
      const replacement = await book.vouchers.voucher("2026-03-28", 100_000, "p-r3b");
      expectFxError(await bank.match(book.march, 8, replacement), 409, {
        reason: "reverse_required",
        adjustments: correction.adjustmentId,
      });
      const { reversalEntryId } = await closing.reverse(correction.adjustmentId);
      await bank.ok(bank.match(book.march, 8, replacement), 201);
      expect(bankNet(replacement, correction.entryId, reversalEntryId)).toBe(100_000);
    });
  });

  it("L8: K8 reversed → B9 alone is amount_mismatch; a new correction K8b nets 1,000.00", async () => {
    const book = await seeded();
    await book.overBank(async (call) => {
      const closing = closingApi(call, book.nextId);
      const bank = matchApi(call);
      const { correction } = await matchMarch(book, call);
      const { reversalEntryId } = await closing.reverse(correction.adjustmentId);
      expectFxError(await bank.match(book.march, 8, book.entries.B9), 400, {
        reason: "amount_mismatch",
      });
      const again = await closing.adjusted(book.march, {
        lineNo: 8,
        kind: "correction",
        counterAccount: "4000",
        voucher: { entryId: book.entries.B9, journalLineNo: 1 },
      });
      const entries = [book.entries.B9, correction.entryId, reversalEntryId, again.entryId];
      expect(bankNet(...entries)).toBe(100_000);
    });
  });
});
