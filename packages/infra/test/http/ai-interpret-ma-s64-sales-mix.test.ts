import { interpretInstruction, salesMixClaimValues } from "@erp/core/application";
import {
  ma22Contrasts as cases,
  ma22FieldErrors,
  ma22OneProduct,
  ma22Products,
  ma22SalesMix as ma22,
  ma22SevenProducts,
  type SalesMixSampleInputs,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, salesMixResult } from "../support/demo-answer-cases-sales-mix.ts";
import { claimCases, claimExpectations } from "../support/sales-mix-claim-patterns.ts";

// S64 `salesMix` (FAMA-53, D1174 ④) AC 8 and 9: only the raw input is sent, by both the demo and
// the Copilot adapter; the server recomputes the result and sends only its whitelist, never
// `status` or an unrounded value. The Copilot instruction lists only the claims this result
// allows. A field issue, a wrong shape, a sent result, extra or missing keys (including
// `targetProfit`) or a product count outside 2–6 are a 400 that reaches no model, and nothing is
// written.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
async function close() {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
}
afterEach(close);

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
const body = (input: object = ma22.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "salesMix", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Partial<Record<keyof SalesMixSampleInputs | "extra", unknown>>) =>
  body({ ...ma22.inputs, ...change });

/** The sample's claims, written out: the mix's break-even and the target. */
const sampleClaims =
  "Claims allowed for this result: With the sales mix 2 : 3 : 5, break-even is 600.00 mix units and revenue of 414000.00; a different mix moves the break-even point. A target profit of 49000.00 needs 800.00 mix units and revenue of 552000.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "salesMix")} ${sampleClaims}`,
  context: {
    scope: "salesMix",
    teaching: true,
    language: "zh",
    input: ma22.inputs,
    result: salesMixResult(ma22.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const whitelist = [
  "margins",
  "compositeMargin",
  "compositePrice",
  "ratio",
  "breakEven",
  "target",
  "claims",
];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"exact"', '"numerator"', '"denominator"'];

/** The whole outbound context: five keys, the input as sent, the whitelist and the claim values. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(["products", "fixedCosts", "targetProfit"]);
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  const enums = keys(salesMixClaimValues);
  expect(keys(result.claims)).toEqual([...enums, "zeroMarginProducts", "negativeMarginProducts"]);
  for (const key of enums)
    expect(salesMixClaimValues[key as keyof typeof salesMixClaimValues]).toContain(
      result.claims[key],
    );
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: salesMix sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么保本销售额是 414000.00 元？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["245.00", "600.00", "414000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma22.inputs, serialized);
  }, 60_000);

const twoProductsNoTarget = { ...cases.notEntered.inputs, products: ma22Products.slice(0, 2) };
it.each<[string, SalesMixSampleInputs]>([
  ["no target", cases.notEntered.inputs],
  ["two products and no target", twoProductsNoTarget],
  ["six products (the widest result)", cases.widest.inputs],
])("salesMix with %s sends the input as entered and the whitelist", async (_, input) => {
  for (const mode of ["demo", "copilot"] as const) {
    const { target, adapter } = await start(mode);
    await askInterpret(target, body(input));
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, input, [JSON.stringify(context), ...sent]);
    expect(JSON.stringify(context.result)).toBe(JSON.stringify(salesMixResult(input)));
    await close();
  }
});

/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it.each(claimCases)(
  "salesMix %s: the Copilot instruction lists only the allowed claims",
  async (_name, input, claims) => {
    const { target, adapter } = await start("copilot");
    await askInterpret(target, body(input));
    const allowed = allowedPart(adapter.sent().instruction);
    const { said, unsaid } = claimExpectations(claims);
    for (const pattern of said) expect(allowed).toMatch(pattern);
    for (const pattern of unsaid) expect(allowed).not.toMatch(pattern);
    expect(allowed).not.toMatch(NEVER);
  },
);

it("salesMix rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { targetProfit: _, ...noTarget } = ma22.inputs;
  const result = salesMixResult(ma22.inputs);
  const bodies = [
    body(ma22.inputs, { result }),
    withSample({ result }),
    withSample({ extra: "1" }),
    body(noTarget),
    withSample({ targetProfit: "" }),
    withSample({ products: [{ ...ma22Products[0], extra: "1" }, ma22Products[1]] }),
    body(ma22OneProduct),
    body(ma22SevenProducts),
    body(ma22FieldErrors),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
