import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { channel } from "node:diagnostics_channel";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";
import type { SchedulerEvent } from "../../src/workers/protocol.ts";

// FLAKE-14 (D952): a reader posts `ready` before its services load, so a load failure reaches
// the executor as `startup-error` from a ready reader. Only that request may fail.
const events: SchedulerEvent[] = [];
const diagnostics = channel("erp.sqlite.scheduler");
const observe = (value: unknown) => events.push(value as SchedulerEvent);
beforeEach(() => {
  events.length = 0;
  diagnostics.subscribe(observe);
});
afterEach(() => {
  diagnostics.unsubscribe(observe);
});

// Reads 2 and 3 of `filename` are the readers' workerData: a relative path passes worker startup
// (no test gate) but makes that reader's services fail to load; replacements read the real path.
async function withFailingReaders(bad: number[], run: (failing: SqliteExecutor) => Promise<void>) {
  const fresh = await mkdtemp(join(tmpdir(), "erp-worker-retire-"));
  const filename = join(fresh, "ledger.sqlite");
  const storage = createSqliteStorage({ filename });
  await storage.migrate().finally(() => storage.close());
  let reads = 0;
  const failing = await SqliteExecutor.create({
    get filename() {
      reads += 1;
      return bad.includes(reads) ? "ledger.sqlite" : filename;
    },
    readers: 2,
  });
  try {
    await failing.execute("masterData", "initialize", [2026]);
    events.length = 0;
    await run(failing);
  } finally {
    await failing.close();
    await rm(fresh, { recursive: true });
  }
}
const companies = (failing: SqliteExecutor) =>
  failing.execute("masterData", "companies", [{ limit: 1 }]);

it("fails only the request of a reader whose services cannot load, then replaces it", () =>
  withFailingReaders([2], async (failing) => {
    const read = () => companies(failing);
    const settled = await Promise.allSettled([read(), read(), read()]);
    expect(settled.map((result) => result.status)).toEqual(["rejected", "fulfilled", "fulfilled"]);
    expect(settled[0]).toMatchObject({ reason: { code: "STORAGE_FAILURE" } });
    await vi.waitFor(() =>
      expect(events.some((event) => event.event === "ready" && event.workerId === 1)).toBe(true),
    );
    events.length = 0;
    await expect(Promise.all([read(), read()])).resolves.toHaveLength(2);
    const served = events
      .filter((event) => event.event === "finish")
      .map((event) => event.workerId);
    expect(served.sort()).toEqual([1, 2]);
  }));

// During close a failed reader is not restarted: a healthy reader drains the queue, and once no
// reader is left the queued reads fail, so neither they nor close() can hang.
it.each([
  { bad: [2], statuses: ["rejected", "fulfilled", "fulfilled"] },
  { bad: [2, 3], statuses: ["rejected", "rejected", "rejected"] },
])(
  "settles queued reads and close() when readers $bad cannot load during close",
  ({ bad, statuses }) =>
    withFailingReaders(bad, async (failing) => {
      const reads = [companies(failing), companies(failing), companies(failing)];
      const closed = failing.close();
      const settled = await Promise.allSettled(reads);
      expect(settled.map((result) => result.status)).toEqual(statuses);
      for (const result of settled.filter((item) => item.status === "rejected"))
        expect(result).toMatchObject({ reason: { code: "STORAGE_FAILURE" } });
      await expect(closed).resolves.toBeUndefined();
    }),
);
