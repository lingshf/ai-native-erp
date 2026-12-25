import { type CapitalStructureInput, interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { ma46CapitalStructure as ma46, ma46Contrasts as cases } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  claimExpectations,
  closePattern,
  methodPattern,
} from "../support/capital-structure-claim-patterns.ts";
import {
  body,
  expectPrivate,
  sentContext,
  start,
  stop,
} from "../support/capital-structure-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { capitalStructureResult, NEVER } from "../support/demo-answer-cases-capital-structure.ts";

// S88 `capitalStructure` (FAMA-99, D1365) AC 5: only the thirteen raw inputs are sent, by both
// the demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (each plan's four figures, the after-tax EBIT, the leverage gain and the two claims), never
// `status`, the exact fractions or the tied plans behind the claims. The sample and every
// contrast are answered with their own claims only. The page's spellings, the whole-set rules
// (x1–x5) and the 400s are in ai-interpret-ma-s88-capital-structure-rules.test.ts. Nothing is
// written.
afterEach(stop);

/** The sample's claims: the method sentence, plan 2 chosen, borrowing adds value, the close. */
const sampleClaims =
  "Claims allowed for this result: Enterprise values are 34,722,222.22, 38,125,000.00 and 37,045,454.55; weighted average costs of capital are 10.80%, 9.84% and 10.12%. Plan 2 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 2. The highest value exceeds the least-debt plan's by 3,402,777.78: here, borrowing adds value. Each weighted average cost of capital is the after-tax EBIT, 3,750,000.00, over enterprise value, so the methods agree.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "capitalStructure")} ${sampleClaims}`,
  context: {
    scope: "capitalStructure",
    teaching: true,
    language: "zh",
    input: ma46.inputs,
    result: capitalStructureResult(ma46.inputs),
  },
});

it("capitalStructure is the 118th interpret scope, right after significantFinancing", () => {
  const kinds = aiInterpretScopeSchema.options.map((scope) => scope.shape.kind.value);
  expect(kinds).toHaveLength(118);
  expect(kinds[117]).toBe("capitalStructure");
  expect(kinds[116]).toBe("significantFinancing");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: capitalStructure sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么选择方案二？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["34,722,222.22", "38,125,000.00", "3,402,777.78", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma46.inputs, serialized);
  }, 60_000);

/** The sample and every contrast: all eight claim pairs and every boundary. */
const answered: [string, CapitalStructureInput][] = [
  ["sample", ma46.inputs],
  ...Object.entries(cases).map(([name, { inputs }]): [string, CapitalStructureInput] => [
    name,
    inputs,
  ]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and every contrast (a–h, r, k, w, w′, x3′) say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(capitalStructureResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).toMatch(closePattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
