import {
  interpretInstruction,
  type ProductPricingInput,
  productPricingClaimValues,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma33Contrasts as cases,
  ma33FieldErrors as errors,
  ma33ProductPricing as ma33,
  withMa33,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { NEVER, productPricingResult } from "../support/demo-answer-cases-product-pricing.ts";
import { claimExpectations } from "../support/product-pricing-claim-patterns.ts";

// S77 `productPricing` (FAMA-76, D1310) AC 5: only the nine raw inputs are sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (nine
// keys, the claims two), never `status`. The sample, a–e and t1–t3 are answered with their own
// claims only. There is no whole-set rule: a field issue (n1–n3), a sent result or extra or
// missing keys (n3′) are a 400 reaching no model. Nothing is written.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
async function stop() {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
}
afterEach(stop);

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
const body = (input: object = ma33.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "productPricing", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma33.inputs, ...change });

/** The sample's claims: the cost is above the target cost, the full-cost-plus price above TP. */
const sampleClaims =
  "Claims allowed for this result: The unit manufacturing cost of 140.00 is above the target cost of 131.25, so it must fall by 8.75 to reach the target profit. The full-cost-plus price of 182.00 is above the target price of 175.00. Unit variable cost 100.00; variable-cost-plus price 170.00.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "productPricing")} ${sampleClaims}`,
  context: {
    scope: "productPricing",
    teaching: true,
    language: "zh",
    input: ma33.inputs,
    result: productPricingResult(ma33.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"'];
const whitelist = [
  "unitVariableCost",
  "unitFixedOverhead",
  "unitManufacturingCost",
  "fullCostPlusPrice",
  "variableCostPlusPrice",
  "unitTargetProfit",
  "targetCost",
  "costGap",
  "claims",
];

/** The whole outbound context: five keys, the nine inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: ProductPricingInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.claims)).toEqual(["gap", "fullPrice"]);
  for (const [key, values] of Object.entries(productPricingClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("productPricing is the 94th interpret scope", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(94);
  expect(kinds[93]).toBe("productPricing");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: productPricing sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么单位制造成本要降低？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of [
          "140.00",
          "131.25",
          "8.75",
          "182.00",
          "175.00",
          "400,000.00",
          "10,000",
          "管理会计原理",
        ])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma33.inputs, serialized);
  }, 60_000);

/** The sample, a–e and t1–t3: all four claim cells. */
const answered: [string, ProductPricingInput][] = [
  ["sample", ma33.inputs],
  ["a", cases.lowerFullMarkup.inputs],
  ["b", cases.gapZero.inputs],
  ["c", cases.priceAtTarget.inputs],
  ["d", cases.lowerVolume.inputs],
  ["e", cases.noFixedOverhead.inputs],
  ["t1", cases.t1.inputs],
  ["t2", cases.t2.inputs],
  ["t3", cases.t3.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, a–e and t1–t3 say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(productPricingResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "00000000000400000.00";
const spellings: [string, ProductPricingInput][] = [
  ["20 characters with leading zeros", withMa33({ fixedOverhead: boundary })],
  ["padded with spaces", withMa33({ fixedOverhead: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa33({ fullCostMarkup: "030", targetMargin: "25.0" })],
  ["whole amounts and a padded quantity", withMa33({ directMaterials: "60", quantity: "010000" })],
  ["w1 at the field bounds", cases.w1.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: productPricing takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(productPricingResult(input));
    }
  },
);

it("productPricing rejects a sent result, n1–n3, extra or missing keys (n3′)", async () => {
  const { target, adapter } = await start();
  const { targetMargin: _, ...noTargetMargin } = ma33.inputs;
  const result = productPricingResult(ma33.inputs);
  const bodies = [
    body(ma33.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ targetCost: "131.25" }),
    withSample({ status: "calculated" }),
    body(noTargetMargin),
    withSample({ directMaterials: 60 }),
    withSample({ fixedOverhead: `0${boundary}` }),
    ...errors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
