import type { VariableConsiderationInput } from "@erp/core/application";
import { afterEach, expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { variableConsiderationResult } from "../support/demo-answer-cases-variable-consideration.ts";
import {
  fa44FieldAccepted,
  fa44FieldErrors,
  fa44RuleBreaks,
  fa44Sample,
  withFa44,
} from "../support/variable-consideration-cases.ts";
import {
  expectPrivate,
  variableConsiderationBody as body,
  sentContext,
  startVariableConsideration as start,
  stopVariableConsideration,
  withSample,
} from "../support/variable-consideration-http.ts";

// S84 `variableConsideration` (FAMA-90, D1340) AC 4 and 6: the whole-set rules x1, x2, x2′ and
// x1+x2 are a 200 with `invalid` (only the first rule broken) reaching no model; a field issue
// (n1–n10), a sent result or extra, missing or non-text keys are a 400 reaching no model; the
// page's spellings (padded, leading zeros, 20 characters, the method trimmed) are answered with
// the parsed input and the whitelist.
afterEach(stopVariableConsideration);

const spellings: [string, VariableConsiderationInput][] = [
  ...Object.entries(fa44FieldAccepted),
  ["whole numbers and one place", withFa44({ probability1: "20", probability3: "50.0" })],
  ["the most likely method, padded", withFa44({ method: " mostLikely " })],
];
it.each(["demo", "copilot"] as const)(
  "%s: variableConsideration takes every page spelling and sends the parsed input and the whitelist",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of spellings) {
      expect(await askInterpret(target, body(input)), name).toMatchObject({ status: "answer" });
      const context = sentContext(adapter.calls.at(-1));
      const sent = "sent" in adapter ? [JSON.stringify(adapter.sent())] : [];
      const parsed = context.input as VariableConsiderationInput;
      expectPrivate(context, parsed, [JSON.stringify(context), ...sent]);
      expect(context.result, name).toStrictEqual(variableConsiderationResult(input));
    }
    expect(adapter.calls).toHaveLength(spellings.length);
  },
);

it.each(["demo", "copilot"] as const)(
  "%s: x1, x2, x2′ and x1+x2 break a whole-set rule: 200 with invalid, no model asked",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, { input, code }] of Object.entries(fa44RuleBreaks))
      expect(await askInterpret(target, body(input)), name).toEqual({
        status: "invalid",
        issues: [{ path: [], code }],
      });
    expect(adapter.calls).toEqual([]);
  },
);

it("variableConsideration rejects a sent result, n1–n10, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { method: _, ...noMethod } = fa44Sample;
  const result = variableConsiderationResult(fa44Sample);
  const bodies = [
    body(fa44Sample, { result }),
    withSample({ result }),
    withSample({ claims: result.claims }),
    withSample({ gap: "70000.00" }),
    withSample({ expectedValue: "130000.00" }),
    withSample({ status: "calculated" }),
    body(noMethod),
    withSample({ constraintAmount: null }),
    withSample({ amount1: 0 }),
    ...Object.values(fa44FieldErrors).map(({ input }) => body(input)),
  ];
  for (const sent of bodies)
    expect((await target.send("interpret", sent)).status, JSON.stringify(sent)).toBe(400);
  expect(adapter.calls).toEqual([]);
});
