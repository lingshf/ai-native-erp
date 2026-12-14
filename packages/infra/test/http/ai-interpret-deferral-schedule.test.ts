// FG32-A (§10, AC8, AC9): the `deferralSchedule` ✦ scope over the production worker executor — the
// whitelist key by key, nothing that names the schedule, its accounts or source, the statuses that
// never reach the model, and `journalEntry` on a DEFER journal with main's key set.
import { randomUUID } from "node:crypto";
import {
  AiAssistantService,
  AiInterpretService,
  interpretInstruction,
} from "@erp/core/application";
import { aiInterpretResultSchema } from "@erp/core/contracts/ai-interpret";
import { describe, expect, it } from "vitest";
import { executorAiReads } from "../../src/ai-composition.ts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { recordingPort } from "../support/ai-intent.ts";
import {
  deferralHttp,
  idCounter,
  scheduleRequest,
  useDeferralLedger,
} from "../support/deferral-schedule-http.ts";
import { type Call, overApi, type WorkerServices } from "../support/fx-worker-api.ts";

const { env, sources } = useDeferralLedger("erp-fg32a-ai");
const UNKNOWN_SCHEDULE = "00000000-0000-4000-8000-00000000ffff";
const keyOf = idCounter(500);
const body = (scope: object) => ({
  company: "A",
  month: "2026-01",
  scope,
  teaching: true,
  language: "en",
});
const scheduleScope = (scheduleId: string, extra: object = {}) => ({
  kind: "deferralSchedule",
  scheduleId,
  ...extra,
});

/** Runs `requests` over the executor with the demo AI behind `adapter`, as `main.ts` composes it. */
function overAiApi(
  adapter: ReturnType<typeof recordingPort>,
  requests: (call: Call) => Promise<void>,
) {
  return overApi(env, requests, (services: WorkerServices) => {
    const reads = executorAiReads(services);
    return {
      aiProvider: "demo",
      assistant: new AiAssistantService(reads, adapter.port, { id: randomUUID }, 3000),
      aiInterpret: new AiInterpretService(reads.interpret, adapter.port, 3000),
    };
  });
}
async function interpret(call: Call, scope: object) {
  const reply = await call("POST", "/api/v1/ai/interpret", body(scope));
  expect(reply.status, JSON.stringify(reply.body)).toBe(200);
  return aiInterpretResultSchema.parse(reply.body);
}
/** §5 用例 1's schedule with 2026-01 posted; returns its id and the DEFER journal. */
async function postedQuarter(call: Call) {
  const http = deferralHttp(call, "A");
  const id = await http.created(scheduleRequest(sources.A.prepaid), keyOf());
  const receipt = await http.posted(id, "2026-01", keyOf());
  return { id, entryId: receipt.entryId };
}
const keysOf = (value: unknown) => Object.keys(value as object).sort();

describe("deferralSchedule interpret scope (AC8)", () => {
  it("sends exactly the §10 facts and nothing that names the schedule", async () => {
    const adapter = recordingPort(new DemoAiAdapter());
    await overAiApi(adapter, async (call) => {
      const { id, entryId } = await postedQuarter(call);
      const result = await interpret(call, scheduleScope(id));
      expect(result.status === "answer" && result.text).toContain("next period to post is 2026-02");
      const sent = adapter.calls.at(-1);
      const context = sent?.context as { schedule: object };
      expect(keysOf(context)).toEqual(["language", "schedule", "scope", "teaching"]);
      expect(context.schedule).toStrictEqual({
        kind: "prepaid",
        method: "monthly",
        startDate: "2026-01-01",
        endDate: "2026-03-31",
        periodCount: 3,
        postedCount: 1,
        reversedCount: 0,
        zeroCount: 0,
        nextPeriod: "2026-02",
        totalMinor: 120_000,
        postedMinor: 40_000,
        remainingMinor: 80_000,
        firstAmountMinor: 40_000,
        lastAmountMinor: 40_000,
      });
      const wire = JSON.stringify(context);
      const hidden = [id, entryId, sources.A.prepaid, "Insurance", "1230", "6602", "1000"];
      for (const secret of [...hidden, "Company A", "sourceStatus", "prepayments", '"A"'])
        expect(wire).not.toContain(secret);
      expect(sent?.instruction).toContain(interpretInstruction(true, "deferralSchedule"));
    });
  });

  it("answers invalid for an unknown schedule and 400 for a loose scope, calling no model", async () => {
    const adapter = recordingPort(new DemoAiAdapter());
    await overAiApi(adapter, async (call) => {
      expect(await interpret(call, scheduleScope(UNKNOWN_SCHEDULE))).toStrictEqual({
        status: "invalid",
        issues: [{ path: ["scheduleId"], code: "not_found" }],
      });
      const notV4 = `${UNKNOWN_SCHEDULE.slice(0, 14)}1${UNKNOWN_SCHEDULE.slice(15)}`;
      const loose = [
        scheduleScope("not-a-uuid"),
        scheduleScope(notV4),
        scheduleScope(UNKNOWN_SCHEDULE, { name: "Insurance" }),
      ];
      for (const scope of loose) {
        const reply = await call("POST", "/api/v1/ai/interpret", body(scope));
        expect(reply.status, JSON.stringify(scope)).toBe(400);
      }
      expect(adapter.calls).toEqual([]);
    });
  });
});

it("reads a DEFER journal back to journalEntry with main's key set (AC9)", async () => {
  const adapter = recordingPort(new DemoAiAdapter());
  await overAiApi(adapter, async (call) => {
    const { entryId } = await postedQuarter(call);
    await interpret(call, { kind: "journalEntry", journalId: sources.A.prepaid });
    await interpret(call, { kind: "journalEntry", journalId: entryId });
    const [source, defer] = adapter.calls.map(
      (sent) => sent.context as { entry: { module: string | null } },
    );
    expect(defer?.entry.module).toBe("DEFER");
    expect(keysOf(defer)).toEqual(keysOf(source));
    expect(keysOf(defer?.entry)).toEqual(keysOf(source?.entry));
  });
});
