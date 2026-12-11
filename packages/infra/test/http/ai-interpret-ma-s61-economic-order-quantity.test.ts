import { type EconomicOrderQuantityInput, interpretInstruction } from "@erp/core/application";
import {
  ma20Contrasts,
  ma20EconomicOrderQuantity as ma20,
  ma20FieldErrors,
  ma20LeadTooLong,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  economicOrderQuantityResult,
  ma20Widest,
  NEVER,
} from "../support/demo-answer-cases-economic-order-quantity.ts";

// S61 `economicOrderQuantity` (FAMA-49, D1142) AC 3: only the raw input is sent, in the wire
// schema's keys, by both the demo and the Copilot adapter; the server recomputes the result and
// sends only its whitelist, never `status`, Q*, the candidates or the facts. The Copilot
// instruction lists only the claims this result allows. A field issue, a wrong shape, a sent
// result or any extra or missing key is a 400 that reaches no model, and nothing is written.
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
const body = (input: object = ma20.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "economicOrderQuantity", input, ...scope },
  teaching: true,
  language: "zh",
});
/** The sample with some fields changed. */
const withSample = (change: Partial<Record<keyof EconomicOrderQuantityInput, unknown>>) =>
  body({ ...ma20.inputs, ...change });

/** The claims the sample allows: balanced costs, safety stock's cost, 400 costing 200.00 more. */
const sampleClaims =
  "Claims allowed for this result: At `quantity` the ordering cost exactly equals the holding cost. Safety stock adds 120.00 of holding cost a year but does not change the order quantity. The custom quantity costs 200.00 more a year.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "economicOrderQuantity")} ${sampleClaims}`,
  context: {
    scope: "economicOrderQuantity",
    teaching: true,
    language: "zh",
    input: ma20.inputs,
    result: economicOrderQuantityResult(ma20.inputs),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or in the server's claim gate. */
const unsent = [
  '"status"',
  '"star"',
  '"candidates"',
  '"facts"',
  '"customComparison"',
  '"starFractional"',
];

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: economicOrderQuantity sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么经济订货量是 600 件？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["600 件", "2520.00", "再订货点 80 件", "200.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(keys(context && "input" in context ? context.input : null)).toEqual(keys(ma20.inputs));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    for (const serialized of [context, ...sent].map((value) => JSON.stringify(value)))
      for (const name of unsent) expect(serialized).not.toContain(name);
    expect(keys(shownResult(adapter.calls[0]))).toEqual([
      "quantity",
      "orders",
      "orderingCost",
      "holdingCost",
      "safetyStockCost",
      "total",
      "leadDemand",
      "reorderPoint",
      "custom",
    ]);
  }, 60_000);

it("economicOrderQuantity without a custom quantity sends neither its key nor `custom`", async () => {
  const { target, adapter } = await start();
  const { customQuantity: _, ...noCustom } = ma20.inputs;
  await askInterpret(target, body(noCustom));
  const context = adapter.calls[0]?.context;
  expect(keys(context && "input" in context ? context.input : null)).toEqual(keys(noCustom));
  expect(keys(shownResult(adapter.calls[0]))).not.toContain("custom");
});

it("economicOrderQuantity recomputes case 8 with Qu 1 on the server, amounts at the limit", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(ma20Widest));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(economicOrderQuantityResult(ma20Widest)),
  );
});

// D1142 ⑤: each line is sent only when the result supports it, and no forbidden claim is sent.
const claimLines = {
  ordersOne: "so one unit is ordered.",
  neighbours: "the two neighbouring whole quantities are compared",
  tie: "The two neighbours cost exactly the same",
  balanced: "the ordering cost exactly equals the holding cost.",
  safety: "Safety stock adds",
  roundedUp: "so the reorder point rounds it up.",
  more: "more a year.",
  same: "costs the same a year to the cent",
};
type ClaimLine = keyof typeof claimLines;
/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it.each<[string, EconomicOrderQuantityInput, readonly ClaimLine[], readonly ClaimLine[]]>([
  [
    "case 1, the sample",
    ma20.inputs,
    ["balanced", "safety", "more"],
    ["neighbours", "roundedUp", "same"],
  ],
  [
    "case 2, neighbours",
    ma20Contrasts.neighbours.inputs,
    ["neighbours", "safety"],
    ["balanced", "tie"],
  ],
  ["case 3, below one", ma20Contrasts.belowOne.inputs, ["ordersOne"], ["tie", "balanced"]],
  [
    "case 4, no lead time or safety stock",
    ma20Contrasts.noLeadNoSafety.inputs,
    [],
    ["safety", "roundedUp"],
  ],
  [
    "case 5, rounded up",
    ma20Contrasts.roundedUp.inputs,
    ["neighbours", "roundedUp"],
    ["balanced", "safety"],
  ],
  ["case 6, a tie", ma20Contrasts.tie.inputs, ["tie"], ["balanced", "safety"]],
  ["case 9, cents split", ma20Contrasts.splitCents.inputs, ["same"], ["balanced", "more"]],
  ["case 10, Qu the other of a tie", ma20Contrasts.tieOther.inputs, ["tie", "same"], ["more"]],
  ["case 11, order more", ma20Contrasts.orderMore.inputs, ["more"], ["same"]],
])(
  "economicOrderQuantity %s: the Copilot instruction lists only the allowed claims",
  async (_name, input, said, unsaid) => {
    const { target, adapter } = await start("copilot");
    await askInterpret(target, body(input));
    const claims = allowedPart(adapter.sent().instruction);
    for (const line of said) expect(claims).toContain(claimLines[line]);
    for (const line of unsaid) expect(claims).not.toContain(claimLines[line]);
    expect(claims).not.toMatch(NEVER);
    // Case 10's two sizes cost exactly the same, so "same to the cent" may not deny exactness.
    expect(claims).not.toContain("not exactly");
  },
);

it("economicOrderQuantity rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { demand: _, ...noDemand } = ma20.inputs;
  const result = economicOrderQuantityResult(ma20.inputs);
  const bodies = [
    body(ma20.inputs, { result }),
    withSample({ result }),
    withSample({ facts: { costsBalanced: true } }),
    body(noDemand),
    withSample({ demand: 3600 }),
    withSample({ customQuantity: null }),
    body(ma20FieldErrors),
    body(ma20LeadTooLong),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  [
    "demand at the limit",
    withSample({ demand: "999999999" }),
    withSample({ demand: "1000000000" }),
  ],
  [
    "holding cost 0.01 and 0.00",
    withSample({ holdingCost: "0.01" }),
    withSample({ holdingCost: "0.00" }),
  ],
  [
    "lead days at the working days",
    withSample({ leadDays: "360" }),
    withSample({ leadDays: "361" }),
  ],
])("economicOrderQuantity %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", at)).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls.length).toBe(calls);
});
