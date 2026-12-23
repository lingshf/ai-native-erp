import { type SaleLeasebackInput, saleLeasebackClaimValues } from "@erp/core/application";
import { expect } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "./ai-intent.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";
import { fa43Sample } from "./sale-leaseback-cases.ts";

// S83 `saleLeaseback` (FAMA-88, D1336): the HTTP fixture both FA-43 interpret test files share,
// as ai-interpret-fa-s82-equity-method-transition.test.ts starts its own: a demo or a recording
// Copilot adapter, the request body, and the privacy check of the whole outbound context.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
export async function stopSaleLeaseback() {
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
export async function startSaleLeaseback(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}

export const saleLeasebackBody = (input: object = fa43Sample, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "saleLeaseback", input, ...scope },
  teaching: true,
  language: "zh",
});
export const withSample = (change: Record<string, unknown>) =>
  saleLeasebackBody({ ...fa43Sample, ...change });

export const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"figures"', '"cents"'];
const inputKeys = "transfer carryingAmount fairValue price annualRent term discountRate".split(" ");
const saleKeys = (
  "annuityFactor presentValue offMarketAmount marketValue rightOfUseAsset totalGain " +
  "recognisedGain retainedGain leaseLiability extraFinancing entryTotal claims"
).split(" ");
const notSaleKeys = ["financialLiability", "entryTotal", "claims"];

/** The whole outbound context: five keys, the seven inputs and every level of the whitelist. */
export function expectPrivate(
  context: Record<string, unknown>,
  input: SaleLeasebackInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(inputKeys);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(input.transfer === "sale" ? saleKeys : notSaleKeys);
  expect(keys(result.claims)).toEqual(["pricing", "gainShare"]);
  const values = saleLeasebackClaimValues;
  expect(values.pricing).toContain(result.claims.pricing);
  expect(values.gainShare).toContain(result.claims.gainShare);
  expect(result).not.toHaveProperty("transfer");
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}
