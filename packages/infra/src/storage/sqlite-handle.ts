import type Database from "better-sqlite3";
import type { Parameters, Row } from "./types.ts";

// FLAKE-11 (D931): replaces Kysely's single-connection SQLite driver, which this package
// used only for raw SQL while its ~255 modules dominated worker startup. Kept semantics:
// - one lock per handle, taken in call order;
// - a plain query holds the lock only while it runs;
// - a transaction holds it from BEGIN until COMMIT or ROLLBACK;
// - a failed COMMIT keeps the transaction and the lock; ROLLBACK always releases both.

type BeginStatement = "BEGIN" | "BEGIN IMMEDIATE";
type TransactionState = "active" | "committed" | "rolled back";

export interface SqliteTransaction {
  query(text: string, parameters: Parameters): Promise<readonly Row[]>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

/** A FIFO lock: each holder waits for the previous one to release. */
class ConnectionLock {
  #held: Promise<void> | undefined;
  #release: (() => void) | undefined;

  async obtain(): Promise<void> {
    while (this.#held) await this.#held;
    this.#held = new Promise((resolve) => {
      this.#release = resolve;
    });
  }

  release(): void {
    const release = this.#release;
    this.#held = undefined;
    this.#release = undefined;
    release?.();
  }
}

/** Runs one statement and returns its rows; writes return no rows. */
function run(database: Database.Database, text: string, parameters: Parameters): readonly Row[] {
  const statement = database.prepare(text);
  if (statement.reader) return statement.all([...parameters]) as Row[];
  statement.run([...parameters]);
  return [];
}

class HandleTransaction implements SqliteTransaction {
  readonly #database: Database.Database;
  readonly #lock: ConnectionLock;
  #state: TransactionState = "active";

  constructor(database: Database.Database, lock: ConnectionLock) {
    this.#database = database;
    this.#lock = lock;
  }

  async query(text: string, parameters: Parameters): Promise<readonly Row[]> {
    this.#assertActive();
    return run(this.#database, text, parameters);
  }

  async commit(): Promise<void> {
    this.#assertActive();
    run(this.#database, "COMMIT", []);
    this.#state = "committed";
    this.#lock.release();
  }

  async rollback(): Promise<void> {
    this.#assertActive();
    try {
      run(this.#database, "ROLLBACK", []);
    } finally {
      this.#state = "rolled back";
      this.#lock.release();
    }
  }

  #assertActive(): void {
    if (this.#state !== "active") throw new Error(`Transaction is already ${this.#state}`);
  }
}

export class SqliteHandle {
  readonly database: Database.Database;
  readonly #begin: BeginStatement;
  readonly #lock = new ConnectionLock();
  #destroyed = false;

  constructor(database: Database.Database, begin: BeginStatement) {
    this.database = database;
    this.#begin = begin;
  }

  async query(text: string, parameters: Parameters): Promise<readonly Row[]> {
    await this.#obtainLock();
    try {
      return run(this.database, text, parameters);
    } finally {
      this.#lock.release();
    }
  }

  async beginTransaction(): Promise<SqliteTransaction> {
    await this.#obtainLock();
    try {
      run(this.database, this.#begin, []);
    } catch (error) {
      this.#lock.release();
      throw error;
    }
    return new HandleTransaction(this.database, this.#lock);
  }

  async destroy(): Promise<void> {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.database.close();
  }

  async #obtainLock(): Promise<void> {
    if (this.#destroyed) throw new Error("driver has already been destroyed");
    await this.#lock.obtain();
  }
}
