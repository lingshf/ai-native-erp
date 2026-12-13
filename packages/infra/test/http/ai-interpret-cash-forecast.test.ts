// FG27-A (D1185 ②): the `cashForecast` ✦ scope over the task book's fixed ledger — the whitelist
// key by key, the instruction's claims, and the statuses that never reach the model: a strict
// scope (400), a page snapshot other than the server's (409) and an amount past the domain (422).
import { interpretInstruction } from "@erp/core/application";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { seedTrade, tradeCompany } from "../support/ai-interpret-trade.ts";
import {
  forecastQuery,
  postInvoice,
  seedForecastLedger,
} from "../support/cash-forecast-fixture.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
const assumptions = { weeks: 4, arDelay: 0, apDelay: 0, overdue: "firstWeek" } as const;

async function snapshotOf(fixture: Fixture) {
  const response = await fetch(`${fixture.base}/api/v1/cash-forecast?${forecastQuery()}`);
  return ((await response.json()) as { snapshot: string }).snapshot;
}
const body = (snapshot: string, scope: object = {}) => ({
  company: tradeCompany,
  month: "2026-03",
  scope: { kind: "cashForecast", ...assumptions, snapshot, ...scope },
  teaching: true,
  language: "en",
});

describe("cashForecast interpret scope", () => {
  let fixture: Fixture;
  let adapter: ReturnType<typeof recordingPort>;
  beforeAll(async () => {
    adapter = recordingPort(new DemoAiAdapter());
    fixture = await aiHttpFixture(adapter.port, "demo");
    await seedForecastLedger(fixture);
  }, 60_000);
  afterAll(() => fixture.close());

  it("sends only the assumptions and the aggregates, amounts in the company's scale", async () => {
    const result = await askInterpret(fixture, body(await snapshotOf(fixture)));
    expect(result.status).toBe("answer");
    const call = adapter.calls.at(-1)!;
    const context = call.context as Record<string, unknown>;
    expect(Object.keys(context).sort()).toEqual(
      ["assumptions", "beyond", "claims", "excluded", "language", "opening", "scope"]
        .concat(["teaching", "unscheduled", "weeks"])
        .sort(),
    );
    expect(context).toMatchObject({
      assumptions: { month: "2026-03", ...assumptions },
      opening: "50000.00",
      unscheduled: { inflow: "1000.00", outflow: "0.00" },
      claims: { gap: { kind: "none" }, lowest: { week: 3, balance: "5000.00" }, omitted: "some" },
    });
    expect((context.weeks as object[])[0]).toEqual({
      week: 1,
      from: "2026-03-01",
      to: "2026-03-07",
      inflow: "35000.00",
      outflow: "60000.00",
      net: "-25000.00",
      balance: "25000.00",
    });
    const sent = JSON.stringify(context);
    for (const secret of ["C1", "C5", "V1", "snapshot", "INV", "Synthetic"])
      expect(sent).not.toContain(secret);
    expect(call.instruction).toContain(interpretInstruction(true, "cashForecast"));
    expect(call.instruction).toContain("no week ends below zero");
  });

  it("rejects a loose scope with 400 and a stale snapshot with 409, calling no model", async () => {
    const calls = adapter.calls.length;
    const snapshot = await snapshotOf(fixture);
    for (const scope of [{ weeks: 14 }, { arDelay: 1.5 }, { extra: 1 }, { snapshot: "abc" }]) {
      const response = await fixture.send("interpret", body(snapshot, scope));
      expect(response.status, JSON.stringify(scope)).toBe(400);
    }
    const stale = await fixture.send("interpret", body("0".repeat(64)));
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ params: { reason: "stale_snapshot" } });
    expect(adapter.calls.length).toBe(calls);
  });
});

it("answers 422 amount_range past the amount domain, calling no model", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  const fixture = await aiHttpFixture(adapter.port, "demo");
  try {
    await seedTrade(fixture);
    for (const date of ["2026-02-02", "2026-02-03"])
      await postInvoice(fixture, "AR", "C1", date, ["600000000000.00"]);
    const response = await fixture.send("interpret", body("0".repeat(64)));
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: "UNPROCESSABLE",
      params: { reason: "amount_range" },
    });
    expect(adapter.calls).toHaveLength(0);
  } finally {
    await fixture.close();
  }
}, 60_000);
