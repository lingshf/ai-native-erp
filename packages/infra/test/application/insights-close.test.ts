// AI-05 (D839): the home list's journal and close categories through the service and the HTTP route
// — drafts, the transfer queue, close blockers (parity with the close preview), the default month,
// company isolation, deep links and the route's errors. Reads only.
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import {
  BusinessEventService,
  InsightsService,
  JournalService,
  MasterDataService,
  PeriodCloseService,
} from "@erp/core/application";
import type { JournalDraft } from "@erp/core/domain";
import { insightsSchema } from "@erp/core/contracts/insights";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createApi } from "../../src/http/index.ts";
import { snapshotCompanyDb } from "../support/company-db-snapshot.ts";

let directory: string, filename: string, store: ReturnType<typeof createMasterDataStore>;
let master: MasterDataService, journals: JournalService, insights: InsightsService;
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-insights-"));
  filename = join(directory, "ledger.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  store = createMasterDataStore({ filename });
  master = new MasterDataService(store);
  journals = new JournalService(store, journalTools);
  insights = new InsightsService(store);
  await master.initialize(2026);
});
afterEach(async () => {
  await store?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

const draft = (date: string): JournalDraft => ({
  id: randomUUID(),
  revision: 0,
  sourceRef: randomUUID(),
  date,
  memo: "Synthetic insight test",
  kind: "normal",
  operation: "journal",
  originalId: null,
  headerDimensions: {},
  lines: [
    { account: "1000", debit: "10", credit: "", dimensions: {}, suspense: null },
    { account: "4000", debit: "", credit: "10", dimensions: {}, suspense: null },
  ],
});
async function queue(date: string) {
  const saved = await journals.save("DEFAULT", draft(date));
  const preview = await journals.preview("DEFAULT", saved);
  await new BusinessEventService(store, journalTools).enqueue({
    company: "DEFAULT",
    draftId: saved.id,
    revision: saved.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "QUEUE",
  });
}
const blockersOf = async (month: string) =>
  (
    await new PeriodCloseService(store, journalTools).preview({
      company: "DEFAULT",
      month,
      revision: 1,
      commandId: randomUUID(),
    })
  ).blockers;

it("counts the month's drafts, queue and close blockers with links, as the close preview does", async () => {
  await journals.save("DEFAULT", draft("2026-03-05"));
  await journals.save("DEFAULT", draft("2026-03-06"));
  await queue("2026-03-07");
  await journals.save("DEFAULT", draft("2026-04-01"));
  const before = snapshotCompanyDb(filename);
  const read = await insights.read({ company: "DEFAULT", month: "2026-03" });
  expect(read).toEqual({
    company: "DEFAULT",
    month: "2026-03",
    items: [
      {
        id: "journalDrafts",
        category: "journalDrafts",
        count: 2,
        href: "/journals?company=DEFAULT",
      },
      {
        id: "eventQueue",
        category: "eventQueue",
        count: 1,
        href: "/events?company=DEFAULT&view=queue",
      },
      {
        id: "closeBlockers",
        category: "closeBlockers",
        count: 3,
        href: "/period-close?company=DEFAULT&month=2026-03",
      },
    ],
  });
  expect(snapshotCompanyDb(filename)).toEqual(before);
  for (const month of ["2026-01", "2026-03", "2026-04"]) {
    const counted = (await insights.read({ company: "DEFAULT", month })).items.find(
      (item) => item.category === "closeBlockers",
    );
    expect(counted?.count ?? 0, month).toBe((await blockersOf(month)).length);
  }
});

it("defaults to the earliest open month, even when that month has nothing to show", async () => {
  await journals.save("DEFAULT", draft("2026-03-05"));
  expect(await insights.read({ company: "DEFAULT" })).toEqual({
    company: "DEFAULT",
    month: "2026-01",
    items: [],
  });
  await master.setPeriod("DEFAULT", "2026-01", 1, "frozen", "Synthetic freeze", true);
  await master.setPeriod("DEFAULT", "2026-02", 1, "frozen", "Synthetic freeze", true);
  const read = await insights.read({ company: "DEFAULT" });
  expect(read.month).toBe("2026-03");
  expect(read.items.map((item) => [item.category, item.count])).toEqual([
    ["journalDrafts", 1],
    ["closeBlockers", 2],
  ]);
});

it("keeps each company to its own figures", async () => {
  await master.createCompany({
    code: "OTHER",
    name: "Other synthetic company",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "monthly-teaching",
  });
  await journals.save("DEFAULT", draft("2026-01-05"));
  expect((await insights.read({ company: "OTHER", month: "2026-01" })).items).toEqual([]);
  expect((await insights.read({ company: "DEFAULT", month: "2026-01" })).items).toHaveLength(2);
});

it("serves GET /api/v1/insights and rejects bad queries, unknown companies and other methods", async () => {
  await journals.save("DEFAULT", draft("2026-01-05"));
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    masterData: master,
    insights,
  });
  try {
    const base = await api.listen();
    const get = (query: string) => fetch(`${base}/api/v1/insights${query}`);
    const ok = await get("?company=DEFAULT");
    expect(ok.status).toBe(200);
    expect(insightsSchema.parse(await ok.json()).items.map((item) => item.id)).toEqual([
      "journalDrafts",
      "closeBlockers",
    ]);
    for (const query of ["", "?company=DEFAULT&month=2026-13", "?company=DEFAULT&extra=1"])
      expect((await get(query)).status, query).toBe(400);
    expect((await get("?company=NOPE")).status).toBe(404);
    expect((await get("?company=DEFAULT&month=2027-01")).status).toBe(404);
    const post = await fetch(`${base}/api/v1/insights?company=DEFAULT`, { method: "POST" });
    expect(post.status).toBe(405);
  } finally {
    await api.close();
  }
});
