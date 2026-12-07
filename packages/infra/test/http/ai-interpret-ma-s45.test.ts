import { interpretInstruction } from "@erp/core/application";
import { ma12Contrasts, ma12ProductMix as ma12 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S45 `productMix` (FAMA-24, D993): only the products, capacity and fixed costs are sent; the
// server recomputes the plan, refuses 0 products as invalid and 9..16 as too large without AI,
// and 17 products, a field's N+1, a sent result or any extra key is a 400.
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
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (inputs: object = ma12.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "productMix", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const [first] = ma12.inputs.products;
const withProducts = (count: number) =>
  body({ ...ma12.inputs, products: Array.from({ length: count }, () => first) });
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

/** §2.1 `productMix` row: the inputs and MA-12's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "productMix"),
  context: {
    scope: "productMix",
    teaching: true,
    language: "zh",
    inputs: ma12.inputs,
    result: ma12.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: productMix sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为何先产 C？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["22000.00", "10000.00", "20.00", "5000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何先产 C？")]);
    expect(adapter.sent()).toEqual(expected("为何先产 C？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma12.expected),
    );
  }, 60_000);

it("productMix answers the ranking counter-example in English without the principles", async () => {
  const { target, adapter } = await start();
  const { inputs, expected: counter } = ma12Contrasts.rankingNotOptimal;
  const english = await askInterpret(target, body(inputs, { teaching: false, language: "en" }));
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("the difference is -2.00");
  expect(text).toContain("the ranking is not always optimal");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({ result: counter });
});

it("productMix refuses 0 products as invalid and 9 or 16 as too large, without AI", async () => {
  const { target, adapter } = await start();
  const none = await target.send("interpret", withProducts(0));
  expect(none.status).toBe(200);
  expect(await none.json()).toEqual({
    status: "invalid",
    issues: [{ path: ["products"], code: "products_out_of_range" }],
  });
  for (const count of [9, 16]) {
    const response = await target.send("interpret", withProducts(count));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(tooLarge);
  }
  expect(adapter.calls).toEqual([]);
  expect(await askInterpret(target, withProducts(8))).toMatchObject({ status: "answer" });
});

it("productMix rejects 17 products, a sent result and extra or missing fields with a 400", async () => {
  const { target, adapter } = await start();
  const { maxDemand: _left, ...missing } = first;
  const { fixedCosts: _fixed, ...noFixedCosts } = ma12.inputs;
  const bodies = [
    withProducts(17),
    body(ma12.inputs, {}, { result: ma12.expected }),
    body({ ...ma12.inputs, result: ma12.expected }),
    body({ ...ma12.inputs, note: "x" }),
    body({ ...ma12.inputs, products: [{ ...first, note: "x" }] }),
    body({ ...ma12.inputs, products: [missing] }),
    body(noFixedCosts),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const inProduct = (field: string, value: string) =>
  body({ ...ma12.inputs, products: [{ ...first, [field]: value }] });
const inSet = (field: string, value: string) => body({ ...ma12.inputs, [field]: value });

it.each([
  ["price", inProduct("unitPrice", "1000000000.00"), inProduct("unitPrice", "1000000000.01")],
  ["places", inProduct("unitVariableCost", "70.25"), inProduct("unitVariableCost", "70.255")],
  ["resource floor", inProduct("resourcePerUnit", "0.01"), inProduct("resourcePerUnit", "0")],
  ["resource cap", inProduct("resourcePerUnit", "10000"), inProduct("resourcePerUnit", "10000.01")],
  ["demand cap", inProduct("maxDemand", "1000000"), inProduct("maxDemand", "1000001")],
  ["demand whole", inProduct("maxDemand", "2"), inProduct("maxDemand", "1.5")],
  ["capacity", inSet("capacity", "1000000.00"), inSet("capacity", "1000000.01")],
  ["fixed costs", inSet("fixedCosts", "1000000000000.00"), inSet("fixedCosts", "1000000000000.01")],
  // 41 UTF-16 units in 40 code points: the bound counts units.
  ["label", inProduct("label", `${"灯".repeat(38)}😀`), inProduct("label", `${"灯".repeat(39)}😀`)],
  ["blank label", inProduct("label", "灯"), inProduct("label", "")],
])("productMix %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, at)).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
