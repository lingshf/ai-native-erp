import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, it } from "vitest";
import { JournalService } from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  watchCommits,
  writesBetween,
} from "../support/company-db-snapshot.ts";

let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: Awaited<ReturnType<typeof aiHttpFixture>>;
beforeEach(async () => {
  tracker = trackSqliteConnections();
  fixture = await aiHttpFixture({ complete: async () => "unused" });
  await new JournalService(fixture.store, journalTools).save("AI", {
    id: randomUUID(),
    revision: 0,
    sourceRef: "SNAPSHOT-SELF-TEST",
    date: "2026-01-03",
    memo: "Snapshot self-test",
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: [
      { account: "1000", debit: "100", credit: "0", dimensions: {}, suspense: null },
      { account: "4000", debit: "0", credit: "100", dimensions: {}, suspense: null },
    ],
  });
});
afterEach(async () => {
  await fixture?.close();
  tracker.stop();
});

const setDebit = (db: Database.Database, debit: string) =>
  db
    .prepare(
      "UPDATE journal_drafts SET data=json_set(data,'$.lines[0].debit',?) WHERE company_id='AI'",
    )
    .run(debit).changes;
const rows = (db: Database.Database) =>
  db.prepare("SELECT count(*) FROM journal_drafts").pluck().get();

it("hashes every table so an in-place amount change is caught even when row counts stay equal", () => {
  const first = snapshotCompanyDb(fixture.filename);
  expect(writesBetween(first, snapshotCompanyDb(fixture.filename))).toEqual({
    contentChanged: false,
    connectionsWithChanges: 0,
  });
  const raw = new Database(fixture.filename);
  const count = rows(raw);
  expect(setDebit(raw, "101")).toBe(1);
  expect(rows(raw)).toBe(count);
  raw.close();
  // The writer is closed and untracked now: only the content hash can see the rewrite.
  expect(writesBetween(first, snapshotCompanyDb(fixture.filename))).toEqual({
    contentChanged: true,
    connectionsWithChanges: 0,
  });
});

it("counts total_changes() on tracked connections so a rewrite back to equal content still shows", async () => {
  const raw = new Database(fixture.filename);
  try {
    const before = snapshotCompanyDb(fixture.filename);
    setDebit(raw, "101");
    setDebit(raw, "100");
    expect(writesBetween(before, snapshotCompanyDb(fixture.filename))).toEqual({
      contentChanged: false,
      connectionsWithChanges: 1,
    });
  } finally {
    raw.close();
  }
  const before = snapshotCompanyDb(fixture.filename);
  const { builtin: _, revision, ...cash } = await fixture.master.account("AI", "1000");
  await fixture.master.saveAccount("AI", { ...cash, name: "Renamed cash" }, revision);
  expect(writesBetween(before, snapshotCompanyDb(fixture.filename))).toMatchObject({
    contentChanged: true,
    connectionsWithChanges: 1,
  });
});

it("watches commits by any connection, so an untracked rewrite back to equal content still shows", () => {
  const commits = watchCommits(fixture.filename);
  const raw = new Database(fixture.filename);
  try {
    const before = { hash: snapshotCompanyDb(fixture.filename).hash, version: commits.version() };
    expect(commits.version()).toBe(before.version);
    setDebit(raw, "101");
    setDebit(raw, "100");
    expect(snapshotCompanyDb(fixture.filename).hash).toBe(before.hash);
    expect(commits.version()).not.toBe(before.version);
  } finally {
    raw.close();
    commits.close();
  }
});
