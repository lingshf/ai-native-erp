import { expect } from "vitest";
import { aiInterpretResultSchema } from "@erp/core/contracts/ai-interpret";
import { httpCall, postStep } from "./textbook-http.ts";
import type { aiHttpFixture } from "./ai-http.ts";

// AI-04 (D836, D852) test support: statements interpretation over the AI fixture company.
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
export const interpretBody = (overrides: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "statements", stage: "adjusted" },
  teaching: false,
  language: "zh",
  ...overrides,
});

export const step = (id: string, date: string, debit: string, credit: string, amount: string) => ({
  id,
  date,
  description: `Synthetic ${id}`,
  kind: "normal" as const,
  lines: [
    { account: debit, debit: amount, credit: "0" },
    { account: credit, debit: "0", credit: amount },
  ],
});

/** January earns 5,000 cash service revenue; February pays 3,000 rent in cash. */
export async function postTwoMonths(fixture: Fixture) {
  const call = httpCall(fixture.base);
  await postStep(call, "AI", step("JAN", "2026-01-15", "1000", "4000", "5000.00"));
  await postStep(call, "AI", step("FEB", "2026-02-10", "5000", "1000", "3000.00"));
}

export async function askInterpret(fixture: Fixture, body: unknown) {
  const response = await fixture.send("interpret", body);
  expect(response.status).toBe(200);
  return aiInterpretResultSchema.parse(await response.json());
}
