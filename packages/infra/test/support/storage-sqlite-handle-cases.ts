// FLAKE-11 (D931): SqliteHandle keeps the Kysely single-connection lock and transaction rules.
import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, test } from "vitest";
import { SqliteHandle } from "../../src/storage/sqlite-handle.ts";

/** Registers the SqliteHandle lock and transaction cases (concurrency, failures, destroy). */
export function sqliteHandleCases() {
  describe("SqliteHandle lock and transactions", () => {
    const directory = resolve(".storage-test-fixtures", `sqlite-handle-${process.pid}`);
    const handles: SqliteHandle[] = [];
    beforeAll(() => mkdir(directory, { recursive: true }));
    afterAll(async () => {
      await Promise.all(handles.map((handle) => handle.destroy()));
      await rm(directory, { recursive: true, force: true });
    });
    let serial = 0;
    const open = () => {
      const filename = resolve(directory, `handle-${serial++}.sqlite`);
      const database = new Database(filename);
      database.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE parent (id INTEGER PRIMARY KEY);
      CREATE TABLE child (parent INTEGER REFERENCES parent(id) DEFERRABLE INITIALLY DEFERRED);
    `);
      const handle = new SqliteHandle(database, "BEGIN IMMEDIATE");
      handles.push(handle);
      return { handle, filename };
    };
    /** A plain query started now; `done()` tells whether it has finished yet. */
    const pendingCount = (handle: SqliteHandle) => {
      let finished = false;
      const rows = handle.query("SELECT count(*) AS n FROM parent", []).finally(() => {
        finished = true;
      });
      return { rows, done: () => finished };
    };
    const settle = () => new Promise((resolve) => setImmediate(resolve));

    test("a transaction holds the lock from BEGIN IMMEDIATE until COMMIT", async () => {
      const { handle, filename } = open();
      const transaction = await handle.beginTransaction();
      const other = new Database(filename, { timeout: 0 });
      try {
        assert.throws(() => other.exec("INSERT INTO parent VALUES (9)"), { code: "SQLITE_BUSY" });
      } finally {
        other.close();
      }
      await transaction.query("INSERT INTO parent VALUES (?)", [1]);
      const waiting = pendingCount(handle);
      await settle();
      assert.equal(waiting.done(), false);
      await transaction.commit();
      assert.deepEqual(await waiting.rows, [{ n: 1 }]);
    });

    test("a failing statement keeps the transaction open; ROLLBACK undoes it and unlocks", async () => {
      const { handle } = open();
      const transaction = await handle.beginTransaction();
      await transaction.query("INSERT INTO parent VALUES (1)", []);
      await assert.rejects(
        transaction.query("INSERT INTO missing VALUES (1)", []),
        /no such table/,
      );
      const waiting = pendingCount(handle);
      await settle();
      assert.equal(waiting.done(), false);
      await transaction.rollback();
      assert.deepEqual(await waiting.rows, [{ n: 0 }]);
      await assert.rejects(
        transaction.query("SELECT 1", []),
        /Transaction is already (committed|rolled back)/,
      );
    });

    test("a failed COMMIT keeps the transaction and the lock until ROLLBACK", async () => {
      const { handle } = open();
      const transaction = await handle.beginTransaction();
      await transaction.query("INSERT INTO child VALUES (42)", []);
      await assert.rejects(transaction.commit(), { code: "SQLITE_CONSTRAINT_FOREIGNKEY" });
      const waiting = pendingCount(handle);
      await settle();
      assert.equal(waiting.done(), false);
      assert.deepEqual(await transaction.query("SELECT parent FROM child", []), [{ parent: 42 }]);
      await transaction.rollback();
      await waiting.rows;
      assert.deepEqual(await handle.query("SELECT count(*) AS n FROM child", []), [{ n: 0 }]);
    });

    test("a failed ROLLBACK still ends the transaction and releases the lock", async () => {
      const { handle } = open();
      const transaction = await handle.beginTransaction();
      await transaction.query("COMMIT", []);
      await assert.rejects(transaction.rollback(), /no transaction is active/);
      assert.deepEqual(await handle.query("SELECT count(*) AS n FROM parent", []), [{ n: 0 }]);
      await assert.rejects(transaction.commit(), /Transaction is already (committed|rolled back)/);
    });

    test("a failed BEGIN releases the lock; queries run in call order", async () => {
      const { handle, filename } = open();
      const other = new Database(filename, { timeout: 0 });
      try {
        other.exec("BEGIN IMMEDIATE");
        await assert.rejects(handle.beginTransaction(), { code: "SQLITE_BUSY" });
        other.exec("ROLLBACK");
      } finally {
        other.close();
      }
      const order: number[] = [];
      await Promise.all(
        [1, 2, 3].map((id) =>
          handle.query("INSERT INTO parent VALUES (?)", [id]).then(() => order.push(id)),
        ),
      );
      assert.deepEqual(order, [1, 2, 3]);
      await handle.destroy();
      await assert.rejects(handle.query("SELECT 1", []), /destroyed/);
    });

    test("COMMIT hands the lock to the queued query before a later one (Kysely: [1, 2])", async () => {
      const { handle } = open();
      const transaction = await handle.beginTransaction();
      const order: number[] = [];
      const insert = (id: number) =>
        handle.query("INSERT INTO parent VALUES (?)", [id]).then(() => order.push(id));
      const queued = insert(1);
      await settle();
      const committed = transaction.commit();
      const later = insert(2);
      await Promise.all([committed, queued, later]);
      assert.deepEqual(order, [1, 2]);
    });

    test("destroy retries a close that failed (Kysely: second destroy closes)", async () => {
      const { handle } = open();
      const close = handle.database.close.bind(handle.database);
      let failures = 1;
      handle.database.close = () => {
        if (failures-- > 0) throw new Error("close failed");
        return close();
      };
      await assert.rejects(handle.destroy(), /close failed/);
      assert.equal(handle.database.open, true);
      await handle.destroy();
      assert.equal(handle.database.open, false);
      await assert.rejects(handle.query("SELECT 1", []), /destroyed/);
    });
  });
}
