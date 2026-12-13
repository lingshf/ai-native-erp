// FG27-A (D1190): the amount cap is 99,999,999,999,999 minor units at every base-currency scale.
// For scales 0, 2 and 4, opening cash at the cap reads and interprets (200); one minor unit more
// answers 422 amount_range on both the endpoint and ✦, without a model call.
import { CASH_FORECAST_MAX_MINOR } from "@erp/core/contracts/cash-forecast";
import { describe, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { tradeCompany } from "../support/ai-interpret-trade.ts";
import { forecastQuery, postCash } from "../support/cash-forecast-fixture.ts";

/** `minor` as a plain decimal at `scale`, the way a journal line takes it. */
function decimal(minor: bigint, scale: number) {
  const digits = String(minor).padStart(scale + 1, "0");
  return scale ? `${digits.slice(0, -scale)}.${digits.slice(-scale)}` : digits;
}

// Base currencies at each scale; codes absent from the currency list take the company's scale.
const currencyAt: Record<number, string> = { 0: "XTA", 2: "CNY", 4: "XTB" };

async function readAndInterpret(scale: number, cash: bigint) {
  const adapter = recordingPort(new DemoAiAdapter());
  const currency = { code: currencyAt[scale]!, scale };
  const fixture = await aiHttpFixture(adapter.port, "demo", undefined, currency);
  try {
    await postCash(fixture, "2026-02-01", decimal(cash, scale));
    const read = await fetch(`${fixture.base}/api/v1/cash-forecast?${forecastQuery()}`);
    const forecast = (await read.json()) as { opening?: number; snapshot?: string };
    const scope = { kind: "cashForecast", weeks: 4, arDelay: 0, apDelay: 0, overdue: "firstWeek" };
    const snapshot = forecast.snapshot ?? "0".repeat(64);
    const interpret = await fixture.send("interpret", {
      company: tradeCompany,
      month: "2026-03",
      scope: { ...scope, snapshot },
      teaching: true,
      language: "en",
    });
    const answer = (await interpret.json()) as { params?: { reason?: string } };
    return { read: read.status, forecast, interpret: interpret.status, answer, adapter };
  } finally {
    await fixture.close();
  }
}

describe.each([0, 2, 4])("cash forecast amount cap at scale %i", (scale) => {
  it("reads and interprets the cap", async () => {
    const at = await readAndInterpret(scale, CASH_FORECAST_MAX_MINOR);
    expect(at.read).toBe(200);
    expect(at.forecast.opening).toBe(Number(CASH_FORECAST_MAX_MINOR));
    expect(at.interpret).toBe(200);
  }, 60_000);

  it("answers 422 amount_range one minor unit past it", async () => {
    const past = await readAndInterpret(scale, CASH_FORECAST_MAX_MINOR + 1n);
    expect(past.read).toBe(422);
    expect(past.forecast).toMatchObject({ params: { reason: "amount_range" } });
    expect(past.interpret).toBe(422);
    expect(past.answer).toMatchObject({ params: { reason: "amount_range" } });
    expect(past.adapter.calls).toHaveLength(0);
  }, 60_000);
});
