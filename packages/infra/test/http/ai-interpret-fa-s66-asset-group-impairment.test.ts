import {
  type AssetGroupImpairmentInput,
  assetGroupImpairmentClaimValues,
  interpretInstruction,
} from "@erp/core/application";
import {
  fa28Contrasts as cases,
  fa28FieldErrors as errors,
  fa28AssetGroupImpairment as fa28,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { claimCases, claimExpectations } from "../support/asset-group-impairment-claim-patterns.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  assetGroupImpairmentResult,
  NEVER,
} from "../support/demo-answer-cases-asset-group-impairment.ts";

// S66 `assetGroupImpairment` (FAMA-55, D1192 ④) AC 4–6: only the raw input is sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (the group totals, the asset count, the claims), never `status`, the per-asset rows or the
// rounds. The Copilot instruction lists only the claims this result allows. A field issue, a
// wrong shape, a sent result or extra or missing keys are a 400 that reaches no model, and nothing
// is written. Every spelling the page accepts is accepted (rule 35).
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
const body = (input: object = fa28.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "assetGroupImpairment", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...fa28.inputs, ...change });
const withAsset = (change: Record<string, unknown>) =>
  withSample({ assets: [{ ...fa28.inputs.assets[0], ...change }, ...fa28.inputs.assets.slice(1)] });

/** The sample's claims: value in use, 1,600,000.00 short, goodwill cleared first, one asset capped. */
const sampleClaims =
  "Claims allowed for this result: Recoverable amount 4000000.00 is value in use, above fair value less costs of disposal 3800000.00. The group's carrying amount 5600000.00 exceeds recoverable amount 4000000.00: a shortfall before allocation of 1600000.00, all recognised as impairment loss. Goodwill is first written down by 600000.00; what is left after that, 1000000.00, goes to the assets by carrying amount. 1 asset's share exceeded what it can bear (carrying amount above the floor, 0 if the floor is not below it), so it bears only that and the excess goes to the others by carrying amount.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "assetGroupImpairment")} ${sampleClaims}`,
  context: {
    scope: "assetGroupImpairment",
    teaching: true,
    language: "zh",
    input: fa28.inputs,
    result: assetGroupImpairmentResult(fa28.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
const resultKeys = [
  ...["recoverable", "groupCarrying", "loss", "goodwillLoss", "assetLossTotal", "unallocated"],
  ...["assetCount", "claims"],
];
const claimKeys = ["basis", "impairment", "goodwill", "floor", "cappedCount", "unallocated"];
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"rows"', '"rounds"', '"losses"', '"capped"', '"limit"', '"share"'];

/** The whole outbound context: five keys, the input as parsed, the whitelist and six claim keys. */
function expectPrivate(context: Record<string, unknown>, input: object, serialized: string[]) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  const sentInput = context.input as AssetGroupImpairmentInput;
  expect(keys(sentInput)).toEqual(["goodwill", "groupNetFairValue", "valueInUse", "assets"]);
  for (const asset of sentInput.assets) expect(keys(asset)).toEqual(["carrying", "netFairValue"]);
  const result = context.result as Record<string, unknown> & { claims: Record<string, unknown> };
  expect(keys(result)).toEqual(resultKeys);
  expect(keys(result.claims)).toEqual(claimKeys);
  for (const [key, values] of Object.entries(assetGroupImpairmentClaimValues))
    expect(values).toContain(result.claims[key]);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: assetGroupImpairment sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么分摊前差额 1600000.00 先冲减商誉？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["4000000.00", "1600000.00", "600000.00", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), fa28.inputs, serialized);
  }, 60_000);

it("the demo answers case 6 and case 9c in full", async () => {
  const { target } = await start();
  for (const [input, quoted] of [
    [cases.allCapped.inputs, "实际确认的减值为 1000000.00"],
    [cases.valueInUseOnly.inputs, "无法可靠计量"],
  ] as const) {
    const result = await askInterpret(target, body(input));
    expect(result).toMatchObject({ status: "answer" });
    if (result.status === "answer")
      for (const part of [quoted, "会计原理"]) expect(result.text).toContain(part);
  }
});
const sampleAsset = fa28.inputs.assets[1];
const spellings: [string, object, AssetGroupImpairmentInput][] = [
  ["the widest input", cases.widest.inputs, cases.widest.inputs],
  ["two cents", cases.roundingCent.inputs, cases.roundingCent.inputs],
  [
    "leading zeros and one place",
    { ...fa28.inputs, goodwill: "0600000", valueInUse: "4000000.0" },
    { ...fa28.inputs, goodwill: "0600000", valueInUse: "4000000.0" },
  ],
  [
    "blanks for the optional amounts",
    { ...fa28.inputs, groupNetFairValue: " ", assets: [{ ...sampleAsset, netFairValue: "" }] },
    { ...fa28.inputs, groupNetFairValue: null, assets: [{ ...sampleAsset, netFairValue: null }] },
  ],
];
it.each(["demo", "copilot"] as const)(
  "%s: assetGroupImpairment takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input, parsed] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, parsed, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(assetGroupImpairmentResult(parsed));
    }
  },
);
/** The part of the instruction that varies with the result; the fixed part names the forbidden claims. */
const allowedPart = (instruction: string) =>
  instruction.slice(instruction.indexOf("Claims allowed for this result:"));
it("assetGroupImpairment: the Copilot instruction lists only each case's allowed claims", async () => {
  const { target, adapter } = await start("copilot");
  for (const [name, input, claims] of claimCases) {
    await askInterpret(target, body(input));
    const allowed = allowedPart(adapter.sent()?.instruction ?? "");
    const { said, unsaid } = claimExpectations(claims);
    for (const pattern of said) expect(allowed, name).toMatch(pattern);
    for (const pattern of unsaid) expect(allowed, name).not.toMatch(pattern);
    expect(allowed, name).not.toMatch(NEVER);
  }
});
it("assetGroupImpairment rejects a sent result, field issues, a wrong shape, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { valueInUse: _, ...noValueInUse } = fa28.inputs;
  const result = assetGroupImpairmentResult(fa28.inputs);
  const bodies = [
    body(fa28.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    body(noValueInUse),
    withSample({ goodwill: 600000 }),
    withSample({ goodwill: "1".repeat(21) }),
    withSample({ assets: [] }),
    withSample({ assets: Array.from({ length: 6 }, () => sampleAsset) }),
    withAsset({ floor: "0.00" }),
    withSample({ assets: [{ carrying: "1.00" }] }),
    ...Object.values(errors).map((input) => body(input)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
