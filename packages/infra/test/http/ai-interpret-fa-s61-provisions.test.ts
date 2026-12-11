import { interpretInstruction } from "@erp/core/application";
import {
  fa24Contrasts,
  fa24FieldErrors,
  fa24Inputs,
  fa24Provisions as fa24,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S61 `provisions` (FAMA-48, D1141 ④) AC 3: only the raw input is sent, in the wire schema's keys
// for its mode, by both the demo and the Copilot adapter; the server recomputes the result, and
// the Copilot instruction carries the claims decided for it after the fixed instruction. A field
// issue, a sent result, another mode's key or any other extra or missing key is a 400 that
// reaches no model, and nothing is written.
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
const body = (input: object = fa24Inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "provisions", input, ...scope },
  teaching: true,
  language: "zh",
});
/** A result as the context carries it: without the page's `status`. */
const outbound = ({ status: _ok, ...figures }: typeof fa24.expected) => figures;
const keys = (value: unknown) => Object.keys(value ?? {});
const RESULT_KEYS = [
  "classification",
  "basis",
  "bestEstimate",
  "carrying",
  "firstYearInterest",
  "reimbursementAsset",
];
const COMMON_KEYS = ["likelihood", "years", "rate", "reimbursement", "reimbursementCertainty"];

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: provisions sends the raw input, the server's result and its claims`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么要确认预计负债？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["105000.00", "100000.00", "5000.00", "30000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    const [call] = adapter.calls;
    if ("sent" in adapter) expect(adapter.sent()).toEqual(call);
    expect(call?.prompt).toBe(question);
    const fixed = interpretInstruction(true, "provisions");
    expect(call?.instruction.startsWith(`${fixed} Claims allowed for this result:`)).toBe(true);
    expect(call?.instruction).toContain("an asset of 30000.00 is recognised separately");
    expect(call?.instruction).not.toMatch(/disclosed as a contingent|capped at the provision/u);
    const context = call?.context;
    expect(context).toEqual({
      scope: "provisions",
      teaching: true,
      language: "zh",
      input: fa24Inputs,
      result: outbound(fa24.expected),
    });
    expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    const result = context && "result" in context ? context.result : null;
    expect(keys(result)).toEqual(RESULT_KEYS);
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    for (const serialized of [context, ...sent].map((value) => JSON.stringify(value)))
      expect(serialized).not.toMatch(/"status"/u);
  }, 60_000);

it.each([
  ["single", fa24Contrasts.single.inputs, ["mode", "outcomes"]],
  ["population", fa24Inputs, ["mode", "outcomes"]],
  ["range", fa24Contrasts.midpoint.inputs, ["mode", "low", "high"]],
] as const)(
  "provisions %s: the context's input has only its mode's keys",
  async (_mode, input, own) => {
    const { target, adapter } = await start();
    await askInterpret(target, body(input));
    const context = adapter.calls[0]?.context;
    const sentInput = context && "input" in context ? context.input : null;
    expect(new Set(keys(sentInput))).toEqual(new Set([...own, ...COMMON_KEYS]));
  },
);

it("provisions recomputes case 11 on the server with BigInt precision", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa24Contrasts.largest.inputs));
  const context = adapter.calls[0]?.context;
  const result = context && "result" in context ? context.result : null;
  expect(JSON.stringify(result)).toBe(JSON.stringify(outbound(fa24Contrasts.largest.expected)));
});

it("provisions: case 3's Copilot instruction never says a provision is recognised", async () => {
  const { target, adapter } = await start("copilot");
  await askInterpret(target, body(fa24Contrasts.disclosedAtFifty.inputs));
  const instruction = adapter.calls[0]?.instruction ?? "";
  const claims = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
  expect(claims).toContain("disclosed as a contingent liability");
  expect(claims).not.toMatch(/so a provision is recognised|present value|recognised separately/u);
});

it("provisions rejects a sent result, field issues, another mode's keys, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { likelihood: _, ...noLikelihood } = fa24Inputs;
  const bodies = [
    body(fa24Inputs, { result: fa24.expected }),
    body({ ...fa24Inputs, result: fa24.expected }),
    body({ ...fa24Inputs, low: "1.00" }),
    body({ ...fa24Contrasts.midpoint.inputs, outcomes: fa24Inputs.outcomes }),
    body({ ...fa24Inputs, outcomes: [{ ...fa24Inputs.outcomes[0], name: "无维修" }] }),
    body(noLikelihood),
    body(fa24FieldErrors.sumYearsLikelihood),
    body(fa24FieldErrors.order),
    body(fa24FieldErrors.invalidRate),
    body(fa24FieldErrors.tooLargeReimbursement),
    body({ ...fa24Inputs, likelihood: 90 }),
    body({ ...fa24Inputs, outcomes: [] }),
    body({ ...fa24Inputs, outcomes: Array.from({ length: 6 }, () => fa24Inputs.outcomes[0]) }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
