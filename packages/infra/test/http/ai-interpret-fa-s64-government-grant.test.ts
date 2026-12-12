import { governmentGrantClaimValues, interpretInstruction } from "@erp/core/application";
import {
  fa26Contrasts as cases,
  fa26FieldErrors as errors,
  fa26GovernmentGrant as fa26,
  type GovernmentGrantSampleInputs,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import { governmentGrantResult, NEVER } from "../support/demo-answer-cases-government-grant.ts";
import { claimCases, claimExpectations } from "../support/government-grant-claim-patterns.ts";

// S64 `governmentGrant` (FAMA-52, D1173 ④) AC 4–6: only the raw input is sent, by both the demo
// and the Copilot adapter; the server recomputes the result and sends only its whitelist (year 1,
// totals, the number of years, the claims), never `status`, the schedule or a difference. The
// Copilot instruction lists only the claims this result allows. A field issue, `grant_exceeds`, a
// wrong shape, a sent result or extra or missing keys are a 400 that reaches no model, and nothing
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
const body = (input: object = fa26.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "governmentGrant", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Partial<Record<keyof GovernmentGrantSampleInputs, unknown>>) =>
  body({ ...fa26.inputs, ...change });

/** The sample's claims: the same every year, the grant covering part of the depreciable amount. */
const sampleClaims =
  "Claims allowed for this result: Both methods put the same amount into profit or loss every year; only the presentation differs: the gross method shows depreciation and other income separately, the net method only a smaller depreciation. The net method depreciates the 600000.00 left after deducting the grant.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "governmentGrant")} ${sampleClaims}`,
  context: {
    scope: "governmentGrant",
    teaching: true,
    language: "zh",
    input: fa26.inputs,
    result: governmentGrantResult(fa26.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const columns = ["grossDepreciation", "release", "grossNet", "netDepreciation"];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"schedule"', '"difference"', '"year"', "exact"];

/** The whole outbound context: five keys, the input as sent, the whitelist and seven claim keys. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(["firstYear", "totals", "years", "claims"]);
  expect(keys(result.firstYear)).toEqual(columns);
  expect(keys(result.totals)).toEqual(columns);
  expect(keys(result.claims)).toEqual([
    "effect",
    "coverage",
    "firstDifferentYear",
    "differentYears",
    "grossNegative",
    "firstNegativeYear",
    "negativeYears",
  ]);
  for (const [key, values] of Object.entries(governmentGrantClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: governmentGrant sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么净额法每年折旧是 60000.00 元？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["120000.00", "60000.00", "600000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa26.inputs, serialized);
  }, 60_000);

it.each<[string, GovernmentGrantSampleInputs]>([
  ["full coverage", cases.full.inputs],
  ["the widest input", cases.widest.inputs],
  ["two cents", cases.tiny.inputs],
])("governmentGrant with %s sends the input as entered and the whitelist", async (_, input) => {
  for (const mode of ["demo", "copilot"] as const) {
    const { target, adapter } = await start(mode);
    await askInterpret(target, body(input));
    const context = sentContext(adapter.calls[0]);
    const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
    expectPrivate(context, input, [JSON.stringify(context), ...sent]);
    expect(JSON.stringify(context.result)).toBe(JSON.stringify(governmentGrantResult(input)));
    await fixture?.close();
    tracking?.stop();
    fixture = tracking = undefined;
  }
});

/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it.each(claimCases)(
  "governmentGrant %s: the Copilot instruction lists only the allowed claims",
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

it("governmentGrant rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { grant: _, ...noGrant } = fa26.inputs;
  const result = governmentGrantResult(fa26.inputs);
  const bodies = [
    body(fa26.inputs, { result }),
    withSample({ result }),
    withSample({ schedule: [] }),
    body(noGrant),
    withSample({ life: 10 }),
    withSample({ cost: "1".repeat(21) }),
    ...Object.values(errors).map((input) => body(input)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
