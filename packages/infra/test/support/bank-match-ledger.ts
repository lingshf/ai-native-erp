// FG26 §8 (e): the fg26-verify.py replay of match validity on migration 037's view and triggers.
// The SQL decides which matches stand; this ledger adds the two application checks the triggers
// leave to the service (manual amounts equal, a correction is the one-minor difference) and the
// GL net of a statement line, so a scenario can assert both.
import type Database from "better-sqlite3";

type Module = "TRADE" | "BANK";
type Rule = "reference" | "amountDate" | "manual" | "adjustment" | "correction";
type AdjustmentKind = "fee" | "interest" | "other" | "correction";

const statement = "S3";
const fingerprint = "f".repeat(64);
/** A 36-character id that keeps its label readable in failures. */
const idOf = (label: string) => label.padEnd(36, "-");

export class BankMatchLedger {
  private readonly gl = new Map<string, { readonly amount: number; readonly module: Module }>();
  private sequence = 0;
  private readonly db: Database.Database;
  private readonly company: string;
  private readonly lines: Readonly<Record<number, number>>;

  /** `lines` are statement line amounts by line number; `vouchers` are TRADE entries by id. */
  constructor(
    db: Database.Database,
    company: string,
    lines: Readonly<Record<number, number>>,
    vouchers: Readonly<Record<string, number>>,
  ) {
    this.db = db;
    this.company = company;
    this.lines = lines;
    for (const [entry, amount] of Object.entries(vouchers)) this.post(entry, amount, "TRADE");
  }

  post(entry: string, amount: number, module: Module): void {
    this.gl.set(entry, { amount, module });
  }

  /** "ok", "amount_mismatch" or the trigger's abort message. */
  match(line: number, entry: string | null, rule: Rule, adjustment: string | null = null): string {
    if (rule === "manual" && entry && this.amount(entry) !== this.lines[line])
      return "amount_mismatch";
    return this.attempt(() =>
      this.db
        .prepare("INSERT INTO bank_matches VALUES(?,?,?,?,?,?,?,?,0,0,'LOCAL','t')")
        .run(
          ...[
            this.company,
            idOf(this.next("m")),
            statement,
            line,
            entry,
            entry && 1,
            rule,
            adjustment,
          ],
        ),
    );
  }

  /** A BANK entry on `line` and its match, both or neither; returns the outcome and the entry id. */
  bankEntry(line: number, kind: AdjustmentKind, amount: number, voucher: string | null = null) {
    const entry = this.next(kind === "correction" ? "K" : "A");
    if (kind === "correction" && !this.isOneMinorCorrection(line, amount, voucher))
      return { outcome: "correction_amount", entry };
    this.db.exec("SAVEPOINT bank_entry");
    this.post(entry, amount, "BANK");
    this.db
      .prepare("INSERT INTO bank_adjustments VALUES(?,?,?,?,?,'1002',?,?)")
      .run(this.company, idOf(`adj-${entry}`), statement, line, kind, entry, fingerprint);
    const outcome = this.match(
      line,
      voucher,
      kind === "correction" ? "correction" : "adjustment",
      entry,
    );
    if (outcome !== "ok") {
      this.db.exec("ROLLBACK TO bank_entry");
      this.gl.delete(entry);
    }
    this.db.exec("RELEASE bank_entry");
    return { outcome, entry };
  }

  /** Reverses `entry` the way its own module would: a negated entry and a correction row. */
  reverse(entry: string): void {
    const reversal = this.next("R");
    this.post(reversal, -this.amount(entry), this.gl.get(entry)?.module ?? "TRADE");
    this.db
      .prepare("INSERT INTO journal_corrections VALUES(?,?,?,'reverse')")
      .run(this.company, entry, reversal);
  }

  unmatch(line: number): string {
    const match = this.db
      .prepare("SELECT id FROM bank_valid_matches WHERE company_id=? AND line_no=?")
      .pluck()
      .get(this.company, line);
    return this.attempt(() =>
      this.db
        .prepare("INSERT INTO bank_match_events VALUES(?,?,1,'unmatched','t')")
        .run(this.company, match),
    );
  }

  validMatchCount(line: number): number {
    return Number(
      this.db
        .prepare("SELECT count(*) FROM bank_valid_matches WHERE company_id=? AND line_no=?")
        .pluck()
        .get(this.company, line),
    );
  }

  /** The line's GL net: its valid vouchers, plus every BANK entry on it and their reversals. */
  lineNet(line: number): number {
    const all = (sql: string, ...params: unknown[]) =>
      this.db
        .prepare(sql)
        .pluck()
        .all(this.company, ...params) as string[];
    const vouchers = all(
      "SELECT journal_entry_id FROM bank_valid_matches WHERE company_id=? AND line_no=? AND journal_entry_id IS NOT NULL",
      line,
    );
    const banks = all(
      "SELECT entry_id FROM bank_adjustments WHERE company_id=? AND line_no=?",
      line,
    );
    const reversals = all(
      "SELECT output_id FROM journal_corrections WHERE company_id=? AND original_id IN (SELECT value FROM json_each(?))",
      JSON.stringify(banks),
    );
    return [...vouchers, ...banks, ...reversals].reduce(
      (sum, entry) => sum + this.amount(entry),
      0,
    );
  }

  private isOneMinorCorrection(line: number, amount: number, voucher: string | null): boolean {
    if (voucher === null) return false;
    const difference = (this.lines[line] ?? 0) - this.amount(voucher);
    return Math.abs(difference) === 1 && amount === difference;
  }

  private amount(entry: string): number {
    const posted = this.gl.get(entry);
    if (!posted) throw new Error(`no entry ${entry}`);
    return posted.amount;
  }

  private next(prefix: string): string {
    this.sequence += 1;
    return `${prefix}${this.sequence}`;
  }

  private attempt(write: () => unknown): string {
    try {
      write();
      return "ok";
    } catch (error) {
      return `ABORT ${(error as Error).message}`;
    }
  }
}
