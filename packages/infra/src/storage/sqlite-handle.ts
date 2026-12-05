import type Database from "better-sqlite3";
import type { Parameters, Row } from "./types.ts";

// Replaces the Kysely single-connection driver (D931): Kysely was only used for raw
// SQL and its module graph (about 255 files) dominated worker startup. Semantics kept:
// one lock per connection; a plain query holds it for itself, a transaction from BEGIN
// until COMMIT or ROLLBACK. A failed COMMIT keeps the lock; ROLLBACK always releases it.

export interface SqliteTransaction {
  query(text: string, parameters: Parameters): Promise<readonly Row[]>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

export class SqliteHandle {
  readonly database: Database.Database;
  readonly #beginStatement: "BEGIN" | "BEGIN IMMEDIATE";
  #lock: Promise<void> | undefined;
  #unlock: (() => void) | undefined;
  #destroyed = false;

  constructor(database: Database.Database, beginStatement: "BEGIN" | "BEGIN IMMEDIATE") {
    this.database = database;
    this.#beginStatement = beginStatement;
  }

  async query(text: string, parameters: Parameters): Promise<readonly Row[]> {
    await this.#obtainLock();
    try {
      return this.#run(text, parameters);
    } finally {
      this.#releaseLock();
    }
  }

  async beginTransaction(): Promise<SqliteTransaction> {
    await this.#obtainLock();
    try {
      this.#run(this.#beginStatement, []);
    } catch (error) {
      this.#releaseLock();
      throw error;
    }
    let active = true;
    const assertActive = () => {
      if (!active) throw new Error("Transaction is already committed or rolled back");
    };
    return {
      query: async (text, parameters) => {
        assertActive();
        return this.#run(text, parameters);
      },
      commit: async () => {
        assertActive();
        this.#run("COMMIT", []);
        active = false;
        this.#releaseLock();
      },
      rollback: async () => {
        assertActive();
        try {
          this.#run("ROLLBACK", []);
        } finally {
          active = false;
          this.#releaseLock();
        }
      },
    };
  }

  async destroy(): Promise<void> {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.database.close();
  }

  #run(text: string, parameters: Parameters): readonly Row[] {
    const statement = this.database.prepare(text);
    if (statement.reader) return statement.all([...parameters]) as Row[];
    statement.run([...parameters]);
    return [];
  }

  async #obtainLock(): Promise<void> {
    if (this.#destroyed) throw new Error("driver has already been destroyed");
    while (this.#lock) await this.#lock;
    this.#lock = new Promise((resolve) => {
      this.#unlock = resolve;
    });
  }

  #releaseLock(): void {
    const unlock = this.#unlock;
    this.#lock = undefined;
    this.#unlock = undefined;
    unlock?.();
  }
}
