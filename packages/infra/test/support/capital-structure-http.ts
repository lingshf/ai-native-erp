// FAMA-99 (D1365): the HTTP fixture shared by the two MA-46 interpret files — the demo or the
// Copilot adapter recorded, the request body, and the check that the outbound context is exactly
// the whitelist: five keys, the thirteen inputs, each plan's four figures, the after-tax EBIT,
// the leverage gain and the two claims, never `status`, the exact fractions or the tied plans.
import type { CapitalStructureInput } from "@erp/core/application";
import { ma46CapitalStructure as ma46 } from "@erp/core/textbook";
import { expect } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "./ai-intent.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
/** Closes the fixture; each file registers it with `afterEach`. */
export async function stop() {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
}

const modes = {
  demo() {
    return { ...recordingPort(new DemoAiAdapter()), provider: "demo" as const };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
export async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}

export const body = (input: object = ma46.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "capitalStructure", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) => body({ ...ma46.inputs, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = [
  '"status"',
  '"issues"',
  '"sample"',
  '"numerator"',
  '"denominator"',
  '"bestPlans"',
  '"basis"',
];
const planKeys = ["costOfEquity", "equityValue", "enterpriseValue", "weightedAverageCost"];
const plans = ["plan1", "plan2", "plan3"] as const;
type SentResult = Record<(typeof plans)[number], Record<string, string>> & {
  afterTaxEbit: string;
  leverageGain: string;
};

/** The whole outbound context: five keys, the thirteen inputs and every level of the whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: CapitalStructureInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as SentResult;
  expect(keys(result)).toEqual([...plans, "afterTaxEbit", "leverageGain", "claims"]);
  for (const plan of plans) {
    expect(keys(result[plan])).toEqual(planKeys);
    for (const value of Object.values(result[plan])) expect(value).toMatch(/^\d+\.\d{2}$/u);
  }
  for (const value of [result.afterTaxEbit, result.leverageGain])
    expect(value).toMatch(/^\d+\.\d{2}$/u);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
