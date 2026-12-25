import {
  interpretInstruction,
  type ProjectSensitivityInput,
  projectSensitivityClaimValues,
  projectSensitivityVariables,
} from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import {
  ma40Contrasts as cases,
  ma40FieldErrors,
  ma40ProjectSensitivity as ma40,
  ma40RuleBreaks as ruleBreaks,
  withMa40,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  projectSensitivityResult,
} from "../support/demo-answer-cases-project-sensitivity.ts";
import {
  claimExpectations,
  methodPattern,
  topPattern,
} from "../support/project-sensitivity-claim-patterns.ts";

// S82 `projectSensitivity` (FAMA-87, D1332) AC 5: only the eight raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (five NPV-table figures, the five variable rows and the two claims), never `status` or the
// present value. The sample, b–f, s1, s2, t, n10, g, g′, h and k are answered with their own claims
// only. The whole-set rules h′, k′, z, z′, y and x are a 200 with `invalid` reaching no model; a
// field issue (n1–n8), a sent result or extra or missing keys are a 400 reaching no model.
// Nothing is written.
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
const body = (input: object = ma40.inputs, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "projectSensitivity", input, ...scope },
  teaching: true,
  language: "zh",
});
const withSample = (change: Record<string, unknown>) => body({ ...ma40.inputs, ...change });

/** The sample's claims: the method and price sentences, unit variable cost next, three fragile. */
const sampleClaims =
  "Claims allowed for this result: Depreciation 120000.00, after-tax operating cash flow 180000.00 a year, annuity factor 3.7908, NPV 82341.62; coefficient = % change in NPV ÷ % change in the variable (each +10% alone). Price is the most sensitive (coefficient 34.53; break-even 97.10, change -2.90%). Next is unit variable cost (-20.72): 60.00 exceeds the unit contribution margin 40.00. On this page's basis, a 10% adverse change in price, volume or unit variable cost alone leaves NPV not positive.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "projectSensitivity")} ${sampleClaims}`,
  context: {
    scope: "projectSensitivity",
    teaching: true,
    language: "zh",
    input: ma40.inputs,
    result: projectSensitivityResult(ma40.inputs),
  },
});
const sentContext = (call: AiCall | undefined) => call?.context as Record<string, unknown>;
const keys = (value: unknown) => Object.keys(value ?? {});
/** Names that exist only on the page or inside the calculation. */
const unsent = ['"status"', '"issues"', '"sample"', '"exact"', '"units"', '"presentValue"'];
const whitelist = [
  "contributionMargin",
  "depreciation",
  "operatingCashFlow",
  "netPresentValue",
  "annuityFactor",
  "variables",
  "claims",
];
const row = ["breakEven", "change", "npvAtTenPercent", "coefficient"];

/** The whole outbound context: five keys, the eight inputs and every level of the whitelist. */
function expectPrivate(
  context: Record<string, unknown>,
  input: ProjectSensitivityInput,
  serialized: string[],
) {
  expect(keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
  expect(context.input).toEqual(input);
  expect(keys(context.input)).toEqual(Object.keys(input));
  const result = context.result as Record<string, unknown> & {
    variables: Record<string, unknown>;
    claims: { runnerUp: unknown; adverseTen: Record<string, unknown> };
  };
  expect(keys(result)).toEqual(whitelist);
  expect(keys(result.variables)).toEqual([...projectSensitivityVariables]);
  for (const variable of projectSensitivityVariables)
    expect(keys(result.variables[variable]), variable).toEqual(row);
  expect(keys(result.claims)).toEqual(["runnerUp", "adverseTen"]);
  expect(keys(result.claims.adverseTen)).toEqual(["kind", "variables"]);
  expect(projectSensitivityClaimValues.runnerUp).toContain(result.claims.runnerUp);
  expect(projectSensitivityClaimValues.adverseTen).toContain(result.claims.adverseTen.kind);
  for (const text of serialized) for (const name of unsent) expect(text).not.toContain(name);
}

it("projectSensitivity is the 106th interpret scope, right after equityMethodTransition", () => {
  const kinds = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
  expect(kinds).toHaveLength(117);
  expect(kinds[105]).toBe("projectSensitivity");
  expect(kinds[104]).toBe("equityMethodTransition");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: projectSensitivity sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么单价最敏感？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["82,341.62", "34.53", "97.10", "-20.72", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma40.inputs, serialized);
  }, 60_000);

/** The sample, b–f, s1, s2, t, n10, g, g′, h and k: all six claim pairs and every bound. */
const answered: [string, ProjectSensitivityInput][] = [
  ["sample", ma40.inputs],
  ["b", cases.volumeNext.inputs],
  ["c", cases.tied.inputs],
  ["d", cases.robust.inputs],
  ["e", cases.robustVolumeNext.inputs],
  ["f", cases.robustTied.inputs],
  ["s1", cases.lowerCost.inputs],
  ["s2", cases.lowerFixedCost.inputs],
  ["t", cases.untaxed.inputs],
  ["n10", cases.tenYears.inputs],
  ["g", cases.priceAtTen.inputs],
  ["g′", cases.priceBelowTen.inputs],
  ["h", cases.priceAtBound.inputs],
  ["k", cases.fixedCostAtBound.inputs],
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample, b–f, s1, s2, t, n10, g, g′, h and k say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(projectSensitivityResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).toMatch(topPattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);

/** The page's text as sent: the 20-character boundary, padded text and normalised spellings. */
const boundary = "10.00".padStart(20, "0");
const spellings: [string, ProjectSensitivityInput][] = [
  ["20 characters with leading zeros", withMa40({ discountRate: boundary })],
  ["padded with spaces", withMa40({ discountRate: `  ${boundary}  ` })],
  ["leading zeros and one place", withMa40({ price: "0100", taxRate: "25.0" })],
  ["whole numbers with leading zeros", withMa40({ life: "05", volume: "010000" })],
];
it.each(["demo", "copilot"] as const)(
  "%s: projectSensitivity takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      expectPrivate(context, input, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(projectSensitivityResult(input));
    }
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: h′, k′, z, z′, y and x break a whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const { inputs, issues } of ruleBreaks)
      expect(await askInterpret(target, body(inputs))).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("projectSensitivity rejects a sent result, n1–n8, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { price: _, ...noPrice } = ma40.inputs;
  const result = projectSensitivityResult(ma40.inputs);
  const fieldErrors = ma40FieldErrors.slice(0, 8);
  const bodies = [
    body(ma40.inputs, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ netPresentValue: "82341.62" }),
    withSample({ presentValue: "682341.62" }),
    withSample({ status: "calculated" }),
    body(noPrice),
    withSample({ life: 5 }),
    withSample({ discountRate: `0${boundary}` }),
    ...fieldErrors.map(({ inputs }) => body(inputs)),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});
