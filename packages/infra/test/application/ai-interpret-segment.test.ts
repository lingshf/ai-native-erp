import { interpretInstruction } from "@erp/core/application";
import { ma3Allocation as sample } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { postMa3Steps, seedMa3Company } from "../support/ma3-segments.ts";
import { httpCall } from "../support/textbook-http.ts";

// FAMA-06 (AI epic §2.1 FAMA-06 row, D862): only the dimension and each column's three amounts
// leave; a deactivated value stays as a historical column; over 50 columns never reach AI.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const company = "MA3";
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
async function start(mode: keyof typeof modes, values = sample.dimension.values) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  const call = httpCall(fixture.base);
  const saved = await seedMa3Company(call, company, values);
  return { target: fixture, adapter, call, saved };
}
const body = (overrides: object = {}) => ({
  company,
  month: sample.company.month,
  scope: { kind: "segment", dimension: sample.dimension.code },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** Hand-written from the §2.1 FAMA-06 row and MA-3's constants (FAMA §4). Nothing else is sent. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "segment"),
  context: {
    scope: "segment",
    teaching: true,
    language: "zh",
    month: "2026-01",
    dimension: { code: "DEPT", name: "部门 / Department" },
    columns: [
      {
        code: "ADMIN",
        name: "行政部 / Administration",
        active: true,
        revenue: "0.00",
        expense: "18000.00",
        profit: "-18000.00",
      },
      {
        code: "DESIGN",
        name: "设计部 / Design",
        active: false,
        revenue: "20000.00",
        expense: "7000.00",
        profit: "13000.00",
      },
      {
        code: "SALES",
        name: "销售部 / Sales",
        active: true,
        revenue: "30000.00",
        expense: "6000.00",
        profit: "24000.00",
      },
    ],
    unassigned: sample.expected.before.unassigned,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the departmental P&L, with a deactivated column, without writing`, async () => {
    const { target, adapter, call, saved } = await start(mode);
    await postMa3Steps(call, company);
    await call("PUT", "/api/v1/dimensions", {
      company,
      config: { ...saved.DESIGN, active: false },
    });
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body({ question: " 哪个部门亏损？ " }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        expect(result.text).toContain("管理会计原理");
      }
    });
    expect(adapter.calls).toEqual([expected("哪个部门亏损？")]);
    expect(adapter.sent()).toEqual(expected("哪个部门亏损？"));
  }, 60_000);

it("answers scope_too_large for 51 columns without calling AI or writing", async () => {
  const values = Array.from({ length: 51 }, (_, i) => ({ code: `V${i}`, name: `V${i}` }));
  const { target, adapter } = await start("demo", values);
  await expectNoWritesTo(target.filename, async () => {
    expect(await askInterpret(target, body())).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "scope_too_large" }],
    });
  });
  expect(adapter.calls).toEqual([]);
}, 60_000);

it("rejects a malformed dimension code without calling AI", async () => {
  const { target, adapter } = await start("demo");
  for (const dimension of ["dept", "", "DEPT;"]) {
    const response = await target.send(
      "interpret",
      body({ scope: { kind: "segment", dimension } }),
    );
    expect(response.status).toBe(400);
  }
  expect(adapter.calls).toEqual([]);
}, 60_000);
