import { interpretInstruction } from "@erp/core/application";
import { ma1Cvp as sample } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// FAMA-03 (AI epic §2.1 FAMA-03 row, D857): only the five inputs, their result and (AUDIT-07,
// D1157) the factors that move profit most leave.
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
async function start(mode: keyof typeof modes) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (overrides: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "cvp", inputs: sample.inputs },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** Hand-written from the §2.1 FAMA-03 row and MA-1's constants (FAMA §4). Nothing else is sent. */
const expected = (prompt: string, teaching = true, language = "zh"): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(teaching, "cvp"),
  context: {
    scope: "cvp",
    teaching,
    language,
    inputs: {
      price: "60",
      unitVariableCost: "36",
      fixedCost: "12000",
      targetProfit: "6000",
      actualVolume: "800",
    },
    result: { status: "result", ...sample.expected },
    mostSensitive: ["price"],
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the five inputs, their result and the most sensitive factors, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body({ question: " 哪个因素影响最大？ " }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        expect(result.text).toContain("管理会计原理");
      }
    });
    expect(adapter.calls).toEqual([expected("哪个因素影响最大？")]);
    expect(adapter.sent()).toEqual(expected("哪个因素影响最大？"));
  }, 60_000);

it("interprets a result without a break-even point, in English without the teaching section", async () => {
  const { target, adapter } = await start("demo");
  const inputs = { ...sample.inputs, unitVariableCost: "60" };
  const result = await askInterpret(
    target,
    body({ scope: { kind: "cvp", inputs }, teaching: false, language: "en" }),
  );
  expect(result.status === "answer" && result.text).toMatch(/^Demo interpretation/u);
  expect(result.status === "answer" && result.text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({
    inputs,
    result: {
      status: "invalid",
      issues: [{ path: ["unitVariableCost"], code: "contribution_not_positive" }],
    },
    mostSensitive: [],
  });
});

it("rejects malformed inputs and extra keys without calling AI", async () => {
  const { target, adapter } = await start("demo");
  const { actualVolume: _, ...four } = sample.inputs;
  for (const inputs of [
    { ...sample.inputs, price: "6O" },
    { ...sample.inputs, price: "-1" },
    { ...sample.inputs, company: "AI" },
    four,
  ])
    expect((await target.send("interpret", body({ scope: { kind: "cvp", inputs } }))).status).toBe(
      400,
    );
  expect(adapter.calls).toEqual([]);
});
