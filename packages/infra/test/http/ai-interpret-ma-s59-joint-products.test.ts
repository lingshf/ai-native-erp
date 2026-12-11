import { interpretInstruction } from "@erp/core/application";
import {
  ma18Contrasts,
  ma18FieldErrors,
  ma18JointProducts as ma18,
  ma18Product as product,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S59 `jointProducts` (FAMA-44, D1130) AC 3: only the raw input is sent, in the wire schema's
// keys and with no product name, by both the demo and the Copilot adapter;
// the server recomputes the three methods and the decisions. A field issue, a wrong shape, a sent
// result, a name or any other extra or missing key is a 400 that reaches no model, and nothing
// is written.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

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
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (input: object = ma18.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "jointProducts", input, ...scope },
  teaching: true,
  language: "zh",
});
const [productA, productB] = ma18.inputs.products;
/** The sample with product A changed. */
const withA = (change: object) =>
  body({ ...ma18.inputs, products: [{ ...productA, ...change }, productB] });
/** `count` products sold at split-off. */
const products = (count: number) =>
  body({ jointCost: "1.00", products: Array.from({ length: count }, () => product("1", "1.00")) });
/** A page result as the context carries it: without the UI's `status` and per-unit costs. */
const outbound = ({ status: _ok, unitCosts: _shown, ...figures }: typeof ma18.expected) => figures;

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "jointProducts"),
  context: {
    scope: "jointProducts",
    teaching: true,
    language: "zh",
    input: ma18.inputs,
    result: outbound(ma18.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: jointProducts sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么三种方法分给 J1 的成本不同？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["72000.00", "80000.00", "83636.36", "18000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    const input = context && "input" in context ? context.input : null;
    expect(keys(input)).toEqual(["jointCost", "products"]);
    expect(keys((input as { products: unknown[] }).products[0])).toEqual([
      "quantity",
      "splitPrice",
      "further",
    ]);
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    for (const serialized of [context, ...sent].map((value) => JSON.stringify(value))) {
      for (const name of [...ma18.names.zh, ...ma18.names.en])
        expect(serialized).not.toContain(name);
      expect(serialized).not.toContain('"status"');
      expect(serialized).not.toContain('"unitCosts"');
    }
    const result = shownResult(adapter.calls[0]);
    expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(ma18.expected)));
    expect(keys(result)).toEqual([
      "jointCost",
      "products",
      "physical",
      "salesValue",
      "netRealisable",
      "same",
      "decisions",
    ]);
    expect(keys((result as { products: unknown[] }).products[0])).toEqual([
      "seq",
      "quantity",
      "splitPrice",
      "salesValue",
      "further",
      "nrv",
    ]);
  }, 60_000);

it("jointProducts recomputes case 7 on the server: amounts past 2⁵³", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(ma18Contrasts.large.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(outbound(ma18Contrasts.large.expected)),
  );
});

it("jointProducts rejects a sent result, a name, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { jointCost: _, ...noJointCost } = ma18.inputs;
  const bodies = [
    body(ma18.inputs, { result: ma18.expected }),
    body({ ...ma18.inputs, result: ma18.expected }),
    body({ ...ma18.inputs, physical: ["1.00", "119999.00"] }),
    withA({ name: "甲产品" }),
    body({ ...ma18.inputs, names: ma18.names }),
    body(ma18FieldErrors.furtherIncomplete),
    body(ma18FieldErrors.nrvNotPositive),
    body(ma18FieldErrors.noQuantity),
    body({ ...ma18.inputs, jointCost: "" }),
    body(noJointCost),
    withA({ quantity: 6000 }),
    withA({ further: undefined, furtherCost: "30000.00", finalPrice: "28.00" }),
    withA({ further: { cost: "30000.00", finalPrice: "28.00", name: "甲产品" } }),
    withA({ further: { cost: "30000.00", finalPrice: "" } }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const OVER = "1000000000.00";
it.each([
  [
    "joint cost at the limit",
    body({ ...ma18.inputs, jointCost: MAX }),
    body({ ...ma18.inputs, jointCost: OVER }),
  ],
  ["quantity at the limit", withA({ quantity: "99999999" }), withA({ quantity: "100000000" })],
  ["split-off price 0.01 and 0.00", withA({ splitPrice: "0.01" }), withA({ splitPrice: "0.00" })],
  [
    "final price at the limit",
    withA({ further: { cost: "30000.00", finalPrice: "999999.99" } }),
    withA({ further: { cost: "30000.00", finalPrice: "1000000.00" } }),
  ],
  ["three and four products", products(3), products(4)],
  ["two products and one", products(2), products(1)],
])("jointProducts %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
