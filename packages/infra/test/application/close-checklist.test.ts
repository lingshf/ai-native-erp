import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import {
  blockingPriorMonths,
  getChecklist,
  previewBlockers,
  seedAnnual,
  seedMonthly,
} from "../support/close-checklist.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-09 (D867) ACs 1, 5 and 6 on the task book's fixtures M and Y over aiHttpFixture: the fixed
// order and deep links, parity with the close preview's blockers, `earliestPrior` from the same
// condition as `priorPeriods`, and a read that writes nothing (all-table hash + total_changes()).
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});
async function start() {
  tracking = trackSqliteConnections();
  fixture = await aiHttpFixture(new DemoAiAdapter(), "demo");
  return fixture;
}

it("lists M's blockers in fixed order with links, and drops drafts once resolved (AC1, AC5)", async () => {
  const target = await start();
  const monthly = await seedMonthly(target);
  await expectNoWritesTo(target.filename, async () => {
    expect(await getChecklist(target, "M", "2026-02")).toEqual({
      company: "M",
      month: "2026-02",
      status: "open",
      items: [
        {
          key: "priorPeriods",
          count: 1,
          earliestPrior: "2026-01",
          href: "/period-close?company=M&month=2026-01",
        },
        { key: "drafts", count: 2, href: "/journals?company=M" },
        { key: "queue", count: 1, href: "/events?company=M&view=queue" },
      ],
    });
  });
  const before = await getChecklist(target, "M", "2026-02");
  await monthly.removeDrafts();
  const after = await getChecklist(target, "M", "2026-02");
  expect(after.items).toEqual(before.items.filter((item) => item.key !== "drafts"));
});

it("counts Y's earlier-year frozen month and this year's open month, linking the earliest (AC1)", async () => {
  const target = await start();
  await seedAnnual(target);
  expect((await getChecklist(target, "Y", "2026-12")).items).toEqual([
    {
      key: "priorPeriods",
      count: 2,
      earliestPrior: "2025-11",
      href: "/period-close?company=Y&month=2025-11",
    },
  ]);
});

it("has the same keys as the close preview's blockers for M and Y (AC1)", async () => {
  const target = await start();
  await seedMonthly(target);
  await seedAnnual(target);
  for (const [company, month] of [
    ["M", "2026-02"],
    ["Y", "2026-12"],
  ] as const) {
    const keys = (await getChecklist(target, company, month)).items.map((item) => item.key);
    const blockers = await previewBlockers(target, company, month);
    expect(new Set(keys), company).toEqual(new Set(blockers));
  }
});

it("takes earliestPrior as the minimum month under the priorPeriods condition (AC6)", async () => {
  const target = await start();
  await seedMonthly(target);
  await seedAnnual(target);
  for (const [company, month, annual] of [
    ["M", "2026-02", false],
    ["Y", "2026-12", true],
    ["Y", "2026-04", true],
  ] as const) {
    const state = await target.store.read((repo) => repo.closeState(company, month, annual));
    const months = blockingPriorMonths(target.filename, company, month, annual);
    expect(months.length, `${company} ${month}`).toBe(state.priorPeriods);
    expect(state.earliestPrior, `${company} ${month}`).toBe(months[0] ?? null);
  }
  expect(blockingPriorMonths(target.filename, "Y", "2026-12", true)).toEqual([
    "2025-11",
    "2026-03",
  ]);
});

it("rejects bad queries, unknown companies or months and other methods", async () => {
  const target = await start();
  await seedMonthly(target);
  const get = (query: string) => fetch(`${target.base}/api/v1/periods/close-checklist${query}`);
  for (const query of [
    "",
    "?company=M",
    "?company=M&month=2026-13",
    "?company=M&month=2026-02&x=1",
  ])
    expect((await get(query)).status, query).toBe(400);
  expect((await get("?company=NOPE&month=2026-02")).status).toBe(404);
  expect((await get("?company=M&month=2027-01")).status).toBe(404);
  const post = await fetch(
    `${target.base}/api/v1/periods/close-checklist?company=M&month=2026-02`,
    {
      method: "POST",
    },
  );
  expect(post.status).toBe(405);
});
