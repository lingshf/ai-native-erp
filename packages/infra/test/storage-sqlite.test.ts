import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test, vi } from "vitest";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { extendedContract, plan, scope, storageContract } from "./support/storage-contract.mjs";
import { createSqliteStorage } from "../src/storage/index.ts";
import { mkdir, readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import Database from "better-sqlite3";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import { SqliteHandle } from "../src/storage/sqlite-handle.ts";
import { targetStorage } from "../src/storage/core.ts";
import { rawContract } from "./support/storage-raw-contract.mjs";
import { sqliteCases } from "./support/storage-sqlite-cases.mjs";

describe("SQLite real target contract", () => {
  const directory = resolve(".storage-test-fixtures", `sqlite-${process.pid}`);
  beforeAll(() => mkdir(directory, { recursive: true }));
  afterAll(() => rm(directory, { recursive: true, force: true }));
  let serial = 0;
  const create = async (transactionTimeoutMs?: number) =>
    targetStorage(
      sqliteBackend({ filename: resolve(directory, `target-${serial++}.sqlite`) }),
      transactionTimeoutMs,
    );
  test("invalid transaction timeouts are rejected before acquiring storage", () => {
    for (const timeout of [0, -1, 0.5, NaN, Infinity, 2147483648]) {
      assert.throws(
        () =>
          targetStorage(sqliteBackend({ filename: resolve(directory, "unused.sqlite") }), timeout),
        { code: "INVALID_INPUT" },
      );
    }
  });
  storageContract(create);
  extendedContract(create);
  rawContract(async () => {
    const config = { filename: resolve(directory, `raw-${serial++}.sqlite`) };
    const storage = createSqliteStorage(config);
    const backend = sqliteBackend(config);
    let raw: InstanceType<typeof Database> | undefined;
    return {
      storage,
      backend,
      bytes: () => Promise.all([readFile(config.filename), readFile(`${config.filename}-wal`)]),
      async raw(text, parameters = []) {
        raw ??= new Database(config.filename);
        raw.defaultSafeIntegers(true);
        raw.pragma("foreign_keys=ON");
        const query = raw.prepare(text);
        if (query.reader) return query.all(...parameters);
        query.run(...parameters);
        return [];
      },
      async close() {
        raw?.close();
        await backend.close();
        await storage.close();
      },
    };
  });
  sqliteCases(directory);
});

// FLAKE-11 (D931): SqliteHandle keeps the Kysely single-connection lock and transaction rules.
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
    await assert.rejects(transaction.query("INSERT INTO missing VALUES (1)", []), /no such table/);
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
});

test("existing DELETE target configures busy timeout at its first WAL switch", {
  timeout: 10000,
}, async (t) => {
  const directory = resolve(".storage-test-fixtures", `sqlite-wal-switch-${process.pid}`);
  await mkdir(directory, { recursive: true });
  const config = { filename: resolve(directory, "target.sqlite") };
  const storage = createSqliteStorage(config);
  let child: ReturnType<typeof spawn> | undefined;
  let exited: ReturnType<typeof once> | undefined;
  let stderr = "";
  try {
    const seed = createSqliteStorage(config);
    try {
      await seed.migrate();
      await seed.provision(scope);
    } finally {
      await seed.close();
    }
    const raw = new Database(config.filename);
    try {
      assert.equal(raw.pragma("journal_mode=DELETE", { simple: true }), "delete");
    } finally {
      raw.close();
    }
    // Keep the read lock until the parent reaches the actual WAL PRAGMA.
    child = spawn(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
      import Database from 'better-sqlite3';
      const database = new Database(process.argv[1], { readonly: true });
      database.exec('BEGIN');
      database.prepare('SELECT revision FROM companies').all();
      process.once('message', () => {
        database.exec('ROLLBACK');
        database.close();
        process.disconnect();
      });
      process.send('locked');
    `,
        config.filename,
      ],
      { stdio: ["ignore", "ignore", "pipe", "ipc"] },
    );
    exited = once(child, "exit");
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      stderr += chunk;
    });
    assert.equal(
      (await once(child, "message", { signal: AbortSignal.timeout(5000) }))[0],
      "locked",
    );
    let walSwitches = 0;
    const pragma = Database.prototype.pragma;
    const spy = vi.spyOn(Database.prototype, "pragma").mockImplementation(function (
      text,
      ...options
    ) {
      if (this.name === config.filename && text === "journal_mode = WAL") {
        walSwitches++;
        assert.equal(pragma.call(this, "journal_mode", { simple: true }), "delete");
        assert.equal(pragma.call(this, "busy_timeout", { simple: true }), 5000n);
        child.send("release");
      }
      return pragma.call(this, text, ...options);
    });
    t.onTestFinished(() => spy.mockRestore());
    let callbacks = 0;
    await storage.write(plan, (session) => {
      callbacks++;
      return session.revisions.advance(scope, 0);
    });
    assert.deepEqual(await exited, [0, null], stderr);
    assert.equal(walSwitches, 1);
    assert.equal(callbacks, 1);
    assert.equal(await storage.read(scope, (session) => session.revisions.get(scope)), 1);
    const check = new Database(config.filename, { readonly: true });
    try {
      assert.equal(check.pragma("journal_mode", { simple: true }), "wal");
    } finally {
      check.close();
    }
  } finally {
    if (child && child.exitCode === null) child.kill();
    if (exited) await exited;
    await storage.close();
    await rm(directory, { recursive: true, force: true });
  }
});
