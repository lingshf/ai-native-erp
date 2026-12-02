import { randomUUID } from "node:crypto";
import { JournalService, interpretInstruction } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-05 (AI epic §2.1 insight row, D839): only the item's category, month, count and amount leave.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
/** Company AI with two January journal drafts, so its list has a `journalDrafts` item. */
async function start(mode: keyof typeof modes) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  const journals = new JournalService(fixture.store, journalTools);
  for (const date of ["2026-01-05", "2026-01-06"])
    await journals.save("AI", {
      id: randomUUID(),
      revision: 0,
      sourceRef: randomUUID(),
      date,
      memo: "Synthetic draft DOC-SECRET",
      kind: "normal",
      operation: "journal",
      originalId: null,
      headerDimensions: {},
      lines: [
        { account: "1000", debit: "10", credit: "", dimensions: {}, suspense: null },
        { account: "4000", debit: "", credit: "10", dimensions: {}, suspense: null },
      ],
    });
  return { target: fixture, adapter };
}
const body = (scope: object = { kind: "insight", category: "journalDrafts" }, overrides = {}) => ({
  company: "AI",
  month: "2026-01",
  scope,
  teaching: true,
  language: "zh",
  ...overrides,
});

/** Hand-written from the §2.1 insight row. Nothing else is sent. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "insight"),
  context: {
    scope: "insight",
    teaching: true,
    language: "zh",
    month: "2026-01",
    category: "journalDrafts",
    count: 2,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the item's category, month and count, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question: " 先做什么？ " });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示讲解/u);
        expect(result.text).toContain("会计原理");
      }
    });
    expect(adapter.calls).toEqual([expected("先做什么？")]);
    expect(adapter.sent()).toEqual(expected("先做什么？"));
    expect(JSON.stringify(adapter.sent())).not.toContain("DOC-SECRET");
  }, 60_000);

it("answers 404 for an item the month does not list, and 400 for malformed scopes, without AI", async () => {
  const { target, adapter } = await start("demo");
  const status = async (scope: object) => (await target.send("interpret", body(scope))).status;
  expect(await status({ kind: "insight", category: "eventQueue" })).toBe(404);
  expect(await status({ kind: "insight", category: "overdueReceivables", currency: "CNY" })).toBe(
    404,
  );
  for (const scope of [
    { kind: "insight", category: "unknown" },
    { kind: "insight", category: "journalDrafts", currency: "CNY" },
    { kind: "insight", category: "overdueReceivables" },
    { kind: "insight", category: "fxExposure", currency: "usd" },
    { kind: "insight", category: "journalDrafts", number: "DOC-1" },
  ])
    expect(await status(scope), JSON.stringify(scope)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
