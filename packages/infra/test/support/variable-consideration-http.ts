import {
  type VariableConsiderationInput,
  variableConsiderationClaimValues,
} from "@erp/core/application";
import { expect } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "./ai-intent.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { fa44Sample } from "./variable-consideration-cases.ts";

// S84 `variableConsideration` (FAMA-90, D1340): the HTTP fixture both FA-44 interpret test files
// share, as sale-leaseback-http.ts does for FA-43: a demo or a recording Copilot adapter, the
// request body, and the privacy check of the whole outbound context.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
export async function stopVariableConsideration() {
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
export async function startVariableConsideration(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}

export const variableConsiderationBody = (input: object = fa44Sample, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "variableConsideration", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) =>
  variableConsiderationBody({ ...fa44Sample, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"gap"', '"cents"'];
const inputKeys = (
  "fixedConsideration amount1 probability1 amount2 probability2 amount3 probability3 method " +
  "constraintAmount"
).split(" ");
const resultKeys =
  "expectedValue mostLikely estimate included constrained transactionPrice weighted claims".split(
    " ",
  );

/** The whole outbound context: five keys, the nine inputs and every level of the whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: VariableConsiderationInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & {
    claims: Record<string, unknown>;
    weighted: Record<string, unknown>;
  };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.weighted)).toEqual(["outcome1", "outcome2", "outcome3"]);
  expect(keys(result.claims)).toEqual(["constraint", "methodGap"]);
  const values = variableConsiderationClaimValues;
  expect(values.constraint).toContain(result.claims.constraint);
  expect(values.methodGap).toContain(result.claims.methodGap);
  expect(result).not.toHaveProperty("method");
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
