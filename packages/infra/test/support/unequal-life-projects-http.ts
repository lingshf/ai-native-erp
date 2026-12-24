// FAMA-97 (D1362): the HTTP fixture shared by the two MA-45 interpret files — the demo or the
// Copilot adapter recorded, the request body, and the check that the outbound context is exactly
// the whitelist: five keys, the seven inputs, both columns' five figures, the common period and
// the two claims, never `status` or the exact fractions behind the claims.
import type { UnequalLifeProjectsInput } from "@erp/core/application";
import { ma45UnequalLifeProjects as ma45 } from "@erp/core/textbook";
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

export const body = (input: object = ma45.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "unequalLifeProjects", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) => body({ ...ma45.inputs, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"numerator"', '"denominator"', '"basis"'];
const projectKeys = [
  "annuityFactor",
  "netPresentValue",
  "equivalentAnnuity",
  "commonPeriodValue",
  "timesInvested",
];
type SentResult = {
  projectA: Record<string, string>;
  projectB: Record<string, string>;
  commonLife: string;
};

/** The whole outbound context: five keys, the seven inputs and every level of the whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: UnequalLifeProjectsInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as SentResult;
  expect(keys(result)).toEqual(["projectA", "projectB", "commonLife", "claims"]);
  expect(keys(result.projectA)).toEqual(projectKeys);
  expect(keys(result.projectB)).toEqual(projectKeys);
  expect(result.commonLife).toMatch(/^\d+$/u);
  for (const value of [...Object.values(result.projectA), ...Object.values(result.projectB)])
    expect(value).toMatch(/^-?\d+(?:\.\d{2}|\.\d{4})?$/u);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
