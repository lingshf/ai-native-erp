// FG26-B 夹具时间与 ID: journal lines on a bank account (1000 unless named) for the matching tests, and
// the seeded statements with a bank worker over them. Every id comes from the caller's counter, and
// every voucher is posted through the real JournalService.
import {
  type BankStatementStore,
  BankStatementService,
  JournalService,
  type MasterDataStore,
  type JournalTools,
} from "@erp/core/application";
import type { JournalDraft } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { idCounter, seedBankStatements, sha256Hex } from "./bank-statement-seed.ts";
import { type Call, overServices } from "./fx-worker-api.ts";

/** The day the matching tests run on: after every seeded statement and voucher. */
export const matchToday = "2026-05-10";

/** Journal tools whose ids come from `nextId` and whose clock stands at {@link matchToday}. */
export const matchTools = (nextId: () => string): JournalTools => ({
  ...journalTools,
  id: nextId,
  now: () => `${matchToday}T09:00:00.000Z`,
});

/** [account, debit − credit in minor units]. */
type NetLine = readonly [account: string, netMinor: number];
/** Exact for any safe integer, so a voucher can carry the full ±MAX range. */
const amount = (minor: number) => {
  const digits = String(Math.abs(minor)).padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

/** Posts journals on cash account `cash`; `BANK` entries go through the BANK adapter. */
export function bankVouchers(store: MasterDataStore, nextId: () => string, cash = "1000") {
  const journals = new JournalService(store, matchTools(nextId));
  async function posted(draft: JournalDraft, module: string | null) {
    const saved = await journals.save("DEFAULT", draft);
    const adapter = module === null ? journals : journals.adapter(module);
    const { fingerprint } = await adapter.preview("DEFAULT", saved);
    await adapter.confirm({
      company: "DEFAULT",
      draftId: saved.id,
      revision: saved.revision,
      fingerprint,
      idempotencyKey: nextId(),
      confirmation: "POST",
    });
    return saved.id;
  }
  const draftOf = (date: string, memo: string, lines: readonly NetLine[]): JournalDraft => ({
    id: nextId(),
    revision: 0,
    sourceRef: `BM-${memo}`,
    date,
    taxDate: date,
    memo,
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: lines.map(([account, net]) => ({
      account,
      debit: net > 0 ? amount(net) : "",
      credit: net < 0 ? amount(net) : "",
      dimensions: {},
      suspense: null,
    })),
  });
  /** One manual voucher: `netMinor` on `cash` against revenue 4000; returns its entry id. */
  const voucher = (date: string, netMinor: number, memo: string) =>
    posted(
      draftOf(date, memo, [
        [cash, netMinor],
        ["4000", -netMinor],
      ]),
      null,
    );
  /** Several lines on `cash` in one manual voucher, balanced on 4000. */
  const multiLine = (date: string, nets: readonly number[], memo: string) => {
    const total = nets.reduce((sum, net) => sum + net, 0);
    const lines: NetLine[] = [...nets.map((net) => [cash, net] as const), ["4000", -total]];
    return posted(draftOf(date, memo, lines), null);
  };
  /** A voucher written by the BANK module, which is never a match candidate (§5). */
  const bankEntry = (date: string, netMinor: number, memo: string) =>
    posted(
      draftOf(date, memo, [
        [cash, netMinor],
        ["4000", -netMinor],
      ]),
      "BANK",
    );
  /** Reverses the manual voucher `originalId` on `date`; returns the reversal's entry id. */
  const reverse = (originalId: string, date: string) =>
    posted(
      { ...draftOf(date, `rev-${originalId.slice(-4)}`, []), operation: "reverse", originalId },
      null,
    );
  return { voucher, multiLine, bankEntry, reverse };
}
export type BankVouchers = ReturnType<typeof bankVouchers>;

/**
 * March: L1 1,500.00 INV-1001 03-02, L2 −300.00 03-10, L3 −50.00 03-31. L1 has one voucher with
 * its reference; L2 has three equal vouchers 2, 3 and 4 days away; L3's only −50.00 lines are a
 * BANK entry, a reversed voucher and a reversal line, none of them a candidate (§5).
 */
export async function marchVouchers(vouchers: BankVouchers) {
  const invoice = await vouchers.voucher("2026-03-01", 150_000, "INV-1001");
  const threeDays = await vouchers.voucher("2026-03-07", -30_000, "rent-a");
  const twoDays = await vouchers.voucher("2026-03-12", -30_000, "rent-b");
  const fourDays = await vouchers.voucher("2026-03-06", -30_000, "rent-c");
  const bankFee = await vouchers.bankEntry("2026-03-31", -5_000, "fee");
  const reversedFee = await vouchers.voucher("2026-03-30", -5_000, "fee-x");
  await vouchers.reverse(reversedFee, "2026-03-30");
  const refund = await vouchers.voucher("2026-03-29", 5_000, "refund");
  const refundReversal = await vouchers.reverse(refund, "2026-03-29");
  return { invoice, threeDays, twoDays, fourDays, bankFee, reversedFee, refundReversal };
}

/** `store`, noting each candidate page read from storage: its limit and the rows it returned. */
function pageReadsCounted(store: BankStatementStore) {
  const reads: { limit: number; rows: number }[] = [];
  const counted: BankStatementStore = {
    read: (work) =>
      store.read((repo) =>
        work({
          ...repo,
          bankCandidatePage: async (company, accountCode, query, limit) => {
            const rows = await repo.bankCandidatePage(company, accountCode, query, limit);
            reads.push({ limit, rows: rows.length });
            return rows;
          },
        }),
      ),
    write: (work) => store.write(work),
  };
  return { store: counted, reads };
}

/**
 * The seeded March and April statements, a voucher poster sharing one id counter, and the bank
 * worker over `store`, whose candidate page reads are noted in `pageReads`.
 */
export async function seededMatching(store: MasterDataStore & BankStatementStore) {
  const nextId = idCounter();
  const { statementIds } = await seedBankStatements(store, { today: matchToday, nextId });
  const [march, april] = statementIds as [string, string];
  const counted = pageReadsCounted(store);
  const overBank = (requests: (call: Call) => Promise<void>) => {
    const tools = matchTools(nextId);
    const journals = new JournalService(store, tools);
    const bankStatement = new BankStatementService(counted.store, tools, sha256Hex, journals);
    return overServices({ bankStatement }, requests);
  };
  const vouchers = bankVouchers(store, nextId);
  return { march, april, overBank, vouchers, pageReads: counted.reads };
}
