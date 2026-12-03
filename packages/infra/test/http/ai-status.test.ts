import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, expect, it, vi } from "vitest";
import type { AiPort } from "@erp/core/application";
import { aiStatusSchema } from "@erp/core/contracts";
import { composeAiAssistant, type AiModeReads } from "../../src/ai-composition.ts";
import { createApi } from "../../src/http/index.ts";
import { parseAiProvider, RuntimeConfigurationError } from "../../src/index.ts";

const unused = async (): Promise<never> => {
  throw new Error("unused");
};
const reads: AiModeReads = {
  context: unused,
  preview: unused,
  intent: {
    context: unused,
    journalPreview: unused,
    invoicePreview: unused,
    orderPreview: unused,
    quotePreview: unused,
    productTaxCodes: unused,
  },
  interpret: { context: unused },
  budgetDraft: { context: unused },
  match: { context: unused, preview: unused },
};
const matchBody = {
  company: "AI",
  side: "AR",
  party: "C1",
  currency: "CNY",
  date: "2026-02-20",
  amount: "1",
  language: "zh",
};
const fakePort: AiPort = { complete: async () => "unused" };
const interpretBody = {
  company: "AI",
  month: "2026-01",
  scope: { kind: "statements", stage: "adjusted" },
  teaching: false,
  language: "zh",
};

it("parses AI_PROVIDER strictly: copilot by default, demo on request, anything else fails startup", () => {
  expect([undefined, "", "copilot", "demo"].map(parseAiProvider)).toEqual([
    "copilot",
    "copilot",
    "copilot",
    "demo",
  ]);
  for (const value of ["Demo", "openai", " demo", "off"])
    expect(() => parseAiProvider(value)).toThrow(RuntimeConfigurationError);
});

it("composes demo without touching the copilot factory and copilot only with an explicit model", async () => {
  const copilot = vi.fn(async () => fakePort);
  const demo = await composeAiAssistant({ provider: "demo" }, reads, copilot);
  expect(demo.aiProvider).toBe("demo");
  expect(demo.assistant).toBeDefined();
  expect(demo.aiIntent).toBeDefined();
  expect(demo.aiInterpret).toBeDefined();
  expect(demo.aiBudgetDraft).toBeDefined();
  expect(demo.aiSettlementSuggest).toBeDefined();
  expect(copilot).toHaveBeenCalledTimes(0);
  for (const model of [undefined, "", " ", "auto"])
    expect(await composeAiAssistant({ provider: "copilot", model }, reads, copilot)).toEqual({
      aiProvider: "off",
    });
  expect(copilot).toHaveBeenCalledTimes(0);
  for (const timeout of ["0", "1.5", "300001", "x"])
    expect(await composeAiAssistant({ provider: "demo", timeout }, reads, copilot)).toEqual({
      aiProvider: "off",
    });
  expect(await composeAiAssistant({ provider: "demo" }, undefined, copilot)).toEqual({
    aiProvider: "off",
  });
  const live = await composeAiAssistant({ provider: "copilot", model: "m-1" }, reads, copilot);
  expect(live.aiProvider).toBe("copilot");
  expect(copilot).toHaveBeenCalledExactlyOnceWith({ model: "m-1", provider: "copilot" });
});

let close: (() => Promise<void>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});
async function statusOf(options: Partial<Parameters<typeof createApi>[0]>) {
  const api = await createApi({ environment: { ERP_PORT: "0" }, allowPortZero: true, ...options });
  close = () => api.close();
  return api.listen();
}

it("reports off, copilot and demo through GET /api/v1/ai/status only", async () => {
  const { assistant, aiIntent, aiInterpret, aiBudgetDraft, aiSettlementSuggest } =
    await composeAiAssistant({ provider: "demo" }, reads);
  const cases = [
    [{}, { provider: "off", modes: [] }],
    [{ aiProvider: "demo" as const }, { provider: "off", modes: [] }],
    [{ assistant }, { provider: "copilot", modes: ["draft", "explain"] }],
    [
      { assistant, aiProvider: "demo" as const },
      { provider: "demo", modes: ["draft", "explain"] },
    ],
    [
      { assistant, aiProvider: "off" as const },
      { provider: "off", modes: [] },
    ],
    [
      { assistant, aiIntent },
      { provider: "copilot", modes: ["draft", "explain", "intent"] },
    ],
    [
      { assistant, aiIntent, aiProvider: "demo" as const },
      { provider: "demo", modes: ["draft", "explain", "intent"] },
    ],
    [
      { assistant, aiIntent, aiProvider: "off" as const },
      { provider: "off", modes: [] },
    ],
    [
      { assistant, aiIntent, aiInterpret, aiProvider: "demo" as const },
      { provider: "demo", modes: ["draft", "explain", "intent", "interpret"] },
    ],
    [
      { assistant, aiInterpret, aiProvider: "off" as const },
      { provider: "off", modes: [] },
    ],
    [
      { assistant, aiInterpret, aiBudgetDraft },
      { provider: "copilot", modes: ["draft", "explain", "interpret", "budget-draft"] },
    ],
    [
      { assistant, aiIntent, aiInterpret, aiBudgetDraft, aiProvider: "demo" as const },
      { provider: "demo", modes: ["draft", "explain", "intent", "interpret", "budget-draft"] },
    ],
    [
      { assistant, aiBudgetDraft, aiProvider: "off" as const },
      { provider: "off", modes: [] },
    ],
    [
      { assistant, aiInterpret, aiSettlementSuggest },
      { provider: "copilot", modes: ["draft", "explain", "interpret", "match"] },
    ],
    [
      {
        assistant,
        aiIntent,
        aiInterpret,
        aiBudgetDraft,
        aiSettlementSuggest,
        aiProvider: "demo" as const,
      },
      {
        provider: "demo",
        modes: ["draft", "explain", "intent", "interpret", "budget-draft", "match"],
      },
    ],
    [
      { assistant, aiSettlementSuggest, aiProvider: "off" as const },
      { provider: "off", modes: [] },
    ],
  ] as const;
  for (const [options, expected] of cases) {
    const base = await statusOf(options);
    const response = await fetch(`${base}/api/v1/ai/status`);
    expect(response.status).toBe(200);
    expect(aiStatusSchema.parse(await response.json())).toEqual(expected);
    const intent = await fetch(`${base}/api/v1/ai/intent`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ company: "AI", month: "2026-01", prompt: "x" }),
    });
    // AI-02 AC9: with AI off (or without the intent service) the intent route is unavailable.
    if (expected.provider === "off" || !("aiIntent" in options))
      expect(intent.status, JSON.stringify(options)).toBe(503);
    // AI-04 (D852): interpret is served exactly when the status lists it.
    const interpret = await fetch(`${base}/api/v1/ai/interpret`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(interpretBody),
    });
    if (expected.provider === "off" || !("aiInterpret" in options))
      expect(interpret.status, JSON.stringify(options)).toBe(503);
    // FAMA-08 (D861) AC7: budget-draft likewise.
    const budgetDraft = await fetch(`${base}/api/v1/ai/budget-draft`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ company: "AI", month: "2026-02", prompt: "x" }),
    });
    if (expected.provider === "off" || !("aiBudgetDraft" in options))
      expect(budgetDraft.status, JSON.stringify(options)).toBe(503);
    // AI-08 (D866) AC6: settlement-suggest is served exactly when the status lists `match`.
    const match = await fetch(`${base}/api/v1/ai/settlement-suggest`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(matchBody),
    });
    if (expected.provider === "off" || !("aiSettlementSuggest" in options))
      expect(match.status, JSON.stringify(options)).toBe(503);
    if (expected.provider === "demo") {
      expect((await fetch(`${base}/api/v1/ai/status?x=1`)).status).toBe(400);
      expect((await fetch(`${base}/api/v1/ai/status`, { method: "POST" })).status).toBe(405);
      const foreign = { headers: { origin: "https://foreign.example" } };
      expect((await fetch(`${base}/api/v1/ai/status`, foreign)).status).toBe(403);
    }
    await close?.();
    close = undefined;
  }
});

it("refuses to start with an unknown AI_PROVIDER before loading the application", () => {
  const bootstrap = resolve(dirname(fileURLToPath(import.meta.url)), "../../src/main.ts");
  const child = spawnSync(process.execPath, [bootstrap], {
    encoding: "utf8",
    timeout: 10000,
    env: {
      ...process.env,
      ERP_PROFILE: "local",
      ERP_HOST: "127.0.0.1",
      ERP_PORT: "4180",
      AI_PROVIDER: "openai",
    },
  });
  expect(child.status, child.stderr).toBe(1);
  const diagnostic = JSON.parse(child.stderr.trim());
  expect(Object.keys(diagnostic)).toEqual(["requestId", "errorType", "setting", "allowed"]);
  expect(diagnostic).toMatchObject({
    errorType: "RuntimeConfigurationError",
    setting: "AI_PROVIDER",
    allowed: ["copilot", "demo"],
  });
  expect(child.stderr).not.toContain("openai");
  expect(child.stdout).toBe("");
});
