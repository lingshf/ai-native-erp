// IMPORT-RSS-01 (D1002): record-only phase marks around the target writer's SQLite work, added by
// wrapping better-sqlite3 methods for the duration of one import. The import code is unchanged.
import Database from "better-sqlite3";

const LABEL_CHARS = 60;
const RUN_MARK_EVERY = 100_000;
const label = (sql) => sql.replace(/\s+/g, " ").trim().slice(0, LABEL_CHARS);

/** Statement methods share one prototype; read it from a throwaway in-memory statement. */
function statementPrototype() {
  const db = new Database(":memory:");
  try {
    return Object.getPrototypeOf(db.prepare("SELECT 1"));
  } finally {
    db.close();
  }
}

/** Replaces `owner[name]` with `wrap(original)`; returns the restore function. */
function patch(owner, name, wrap) {
  const original = owner[name];
  owner[name] = wrap(original);
  return () => {
    owner[name] = original;
  };
}

/**
 * Marks the target writer's close (its WAL checkpoint) and, while `active()` holds, every
 * `exec` and every `all`/`get` query on it, so the phase holding the peak RSS is visible.
 */
export function markTargetWork(target, probe, active) {
  const isWriter = (db) => db.name === target && !db.readonly;
  const around = (original, shouldMark, name) =>
    function (...args) {
      const marked = shouldMark(this);
      if (marked) probe.phase(`${name}Start`);
      const result = original.apply(this, args);
      if (marked) probe.phase(`${name}End`);
      return result;
    };
  const query = (method) => (original) =>
    function (...args) {
      if (!active() || !isWriter(this.database)) return original.apply(this, args);
      probe.phase(`${method}Start ${label(this.source)}`);
      const result = original.apply(this, args);
      probe.phase(`${method}End`);
      return result;
    };
  const statement = statementPrototype();
  let runs = 0;
  const countRuns = (original) =>
    function (...args) {
      if (active() && isWriter(this.database) && ++runs % RUN_MARK_EVERY === 0)
        probe.phase(`run ${runs}`);
      return original.apply(this, args);
    };
  const restores = [
    patch(Database.prototype, "close", (original) => around(original, isWriter, "targetClose")),
    patch(Database.prototype, "exec", (original) =>
      around(original, (db) => active() && isWriter(db), "exec"),
    ),
    patch(statement, "all", query("all")),
    patch(statement, "get", query("get")),
    patch(statement, "run", countRuns),
  ];
  return () => {
    for (const restore of restores.reverse()) restore();
  };
}
