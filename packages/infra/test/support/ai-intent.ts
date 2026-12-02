import { expect } from "vitest";
import { TradeMasterService, type AiPort } from "@erp/core/application";
import { aiIntentResultSchema } from "@erp/core/contracts/ai-intent";
import type { TradeWrite } from "@erp/core/domain";
import { CopilotAiAdapter } from "../../src/copilot-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { fakeCopilotRuntime } from "./copilot-runtime-fake.ts";
import { configWindow, seedTradeMasters } from "./trade-ledger.ts";

// AI-02 (D851) test support: the AI fixture company with the shared fictional trade masters.
export type IntentFixture = Awaited<ReturnType<typeof intentFixture>>;
export type AiCall = Parameters<AiPort["complete"]>[0];
export const intentBody = (prompt: string, company = "AI") => ({
  company,
  month: "2026-01",
  prompt,
});

/** `aiHttpFixture` plus trade and tax enabled for AI and its vendors V1/V2, customer C1 and products. */
export async function intentFixture(port: AiPort, provider: "copilot" | "demo", seed = true) {
  const fixture = await aiHttpFixture(port, provider);
  const trade = new TradeMasterService(fixture.store);
  if (seed) await seedTradeMasters(fixture.master, trade, "AI", 1);
  const save = (company: string, kind: "tradeParty" | "tradeProduct", code: string, data: object) =>
    trade.save({
      company,
      kind,
      code,
      active: !code.startsWith("Z"),
      expectedRevision: 0,
      data: { ...configWindow, defaultDimensions: {}, ...data },
    } as TradeWrite);
  return { ...fixture, trade, save };
}

/** Records every adapter call and the raw answer `inner` gave for it. */
export function recordingPort(inner: AiPort) {
  const calls: AiCall[] = [];
  const answers: string[] = [];
  const port: AiPort = {
    complete: async (input, signal) => {
      calls.push(structuredClone(input));
      const answer = await inner.complete(input, signal);
      answers.push(answer);
      return answer;
    },
  };
  return { port, calls, answers };
}

/** Copilot mode over the offline SDK fake; `payload()` is what the session was actually sent. */
export function copilotPort(answer: string) {
  const fake = fakeCopilotRuntime("explicit-model", answer);
  const port = new CopilotAiAdapter({ model: "explicit-model", clientFactory: () => fake.runtime });
  return { port, payload: () => (fake.seen.sent ? (JSON.parse(fake.seen.sent) as AiCall) : null) };
}

/** A plain JSON POST against the fixture's real local API (e.g. the manual invoice save). */
export const postJson = (fixture: IntentFixture, path: string, body: unknown) =>
  fetch(`${fixture.base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

export async function askIntent(fixture: IntentFixture, body: unknown) {
  const response = await fixture.send("intent", body);
  expect(response.status).toBe(200);
  return aiIntentResultSchema.parse(await response.json());
}
