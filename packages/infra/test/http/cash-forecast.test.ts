// FG27-A (D1185): GET /api/v1/cash-forecast over the task book's fixed ledger (use cases 1–5, 7–9),
// zero writes, unscheduled-only credits, strict query and period guards, and snapshot changes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { aiHttpFixture } from "../support/ai-http.ts";
import { seedTrade } from "../support/ai-interpret-trade.ts";
import {
  forecastQuery,
  postAfterCutoff,
  postCredit,
  postInvoice,
  seedForecastLedger,
} from "../support/cash-forecast-fixture.ts";
import { snapshotCompanyDb } from "../support/company-db-snapshot.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
type Week = { inflow: number; outflow: number; balance: number };
type Forecast = {
  opening: number;
  weeks: Week[];
  unscheduled: { inflow: number; outflow: number };
  excluded: { inflow: number; outflow: number };
  beyond: { inflow: number; outflow: number };
  claims: Record<string, unknown>;
  snapshot: string;
};

const noPort = {
  async complete() {
    throw new Error("no model call expected");
  },
} as never;

async function get(fixture: Fixture, changes: Record<string, string> = {}) {
  const response = await fetch(`${fixture.base}/api/v1/cash-forecast?${forecastQuery(changes)}`);
  return {
    status: response.status,
    body: (await response.json()) as Forecast & Record<string, never>,
  };
}

async function forecast(fixture: Fixture, changes: Record<string, string> = {}) {
  const { status, body } = await get(fixture, changes);
  expect(status, JSON.stringify(body)).toBe(200);
  return body;
}

const flows = (body: Forecast) => body.weeks.map((w) => [w.inflow, w.outflow, w.balance]);

describe("cash forecast endpoint over the fixed ledger", () => {
  let fixture: Fixture;
  let ids: Awaited<ReturnType<typeof seedForecastLedger>>;
  beforeAll(async () => {
    fixture = await aiHttpFixture(noPort, "demo");
    ids = await seedForecastLedger(fixture);
  }, 60_000);
  afterAll(() => fixture.close());

  it("use case 1: four weeks with credits only unscheduled", async () => {
    const body = await forecast(fixture);
    expect(body.opening).toBe(5000000);
    expect(flows(body)).toEqual([
      [3500000, 6000000, 2500000],
      [2000000, 0, 4500000],
      [0, 4000000, 500000],
      [0, 0, 500000],
    ]);
    expect(body.unscheduled).toEqual({ inflow: 100000, outflow: 0 });
    expect(body.excluded).toEqual({ inflow: 0, outflow: 0 });
    expect(body.beyond).toEqual({ inflow: 0, outflow: 0 });
    expect(body.claims.gap).toEqual({ kind: "none" });
    expect(body.claims.lowest).toEqual({ week: 3, balance: 500000 });
  });

  it("use cases 2–5: delays, exclusion and the horizon", async () => {
    const delayed = await forecast(fixture, { arDelay: "7" });
    expect(flows(delayed)[0]).toEqual([500000, 6000000, -500000]);
    expect(delayed.claims.gap).toMatchObject({ kind: "some", firstWeek: 1, weeks: 1 });
    const excluded = await forecast(fixture, { overdue: "exclude" });
    expect(excluded.excluded.inflow).toBe(500000);
    expect(excluded.claims.lowest).toEqual({ week: 3, balance: 0 });
    expect(excluded.claims.gap).toEqual({ kind: "none" });
    expect((await forecast(fixture, { weeks: "2" })).beyond.outflow).toBe(4000000);
    expect((await forecast(fixture, { apDelay: "14" })).beyond.outflow).toBe(4000000);
  });

  it("reads without writing and rejects bad queries and months", async () => {
    const before = snapshotCompanyDb(fixture.filename).hash;
    await forecast(fixture);
    expect(snapshotCompanyDb(fixture.filename).hash).toBe(before);
    expect((await get(fixture, { extra: "1" })).status).toBe(400);
    const bad = await get(fixture, { weeks: "14", arDelay: "-1", apDelay: "91" });
    expect(bad.status, JSON.stringify(bad.body)).toBe(400);
    expect((await get(fixture, { weeks: "1.5" })).status).toBe(400);
    const early = await get(fixture, { month: "2026-01" });
    expect(early.status).toBe(400);
    expect((await get(fixture, { company: "NOPE" })).status).toBe(404);
  });

  it("use case 7: a company without data forecasts zeros", async () => {
    await fixture.master.createCompany({
      code: "EMPTY",
      name: "Empty",
      currency: "CNY",
      scale: 2,
      year: 2026,
      closeMode: "annual",
    });
    await fixture.master.setPeriod("EMPTY", "2026-02", 1, "open", "FG27", true, []);
    const body = await forecast(fixture, { company: "EMPTY" });
    expect(body.opening).toBe(0);
    expect(body.weeks.every((w) => w.balance === 0)).toBe(true);
    expect(body.claims.gap).toEqual({ kind: "none" });
  });

  it("use case 8: postings after the cut-off leave the figures unchanged", async () => {
    const first = await forecast(fixture);
    await postAfterCutoff(fixture, ids.a);
    const after = await forecast(fixture);
    expect(flows(after)).toEqual(flows(first));
    expect([after.opening, after.unscheduled, after.claims]).toEqual([
      first.opening,
      first.unscheduled,
      first.claims,
    ]);
  });

  it("changes the snapshot for a new invoice and for a credit alone", async () => {
    const first = await forecast(fixture);
    const e = await postInvoice(fixture, "AR", "C1", "2026-02-25", ["100.00", "50.00"]);
    const invoiced = await forecast(fixture);
    expect(invoiced.snapshot).not.toBe(first.snapshot);
    await postCredit(fixture, e, "2026-02-26");
    const credited = await forecast(fixture);
    expect(credited.snapshot).not.toBe(invoiced.snapshot);
    expect(credited.unscheduled.inflow).toBe(first.unscheduled.inflow + 5000);
  });
});

describe("cash forecast amount domain", () => {
  it("use case 9: slots past ±99,999,999,999,999 minor units answer 422 amount_range", async () => {
    const fixture = await aiHttpFixture(noPort, "demo");
    try {
      await seedTrade(fixture);
      for (const date of ["2026-02-02", "2026-02-03"])
        await postInvoice(fixture, "AR", "C1", date, ["600000000000.00"]);
      const { status, body } = await get(fixture);
      expect(status).toBe(422);
      expect(body).toMatchObject({
        code: "UNPROCESSABLE",
        messageKey: "api.error.unprocessable",
        params: { reason: "amount_range" },
      });
    } finally {
      await fixture.close();
    }
  }, 60_000);
});
