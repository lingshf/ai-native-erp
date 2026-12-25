import { type UnequalLifeProjectsInput, interpretInstruction } from "@erp/core/application";
import { aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { ma45Contrasts as cases, ma45UnequalLifeProjects as ma45 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import type { AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import {
  NEVER,
  unequalLifeProjectsResult,
} from "../support/demo-answer-cases-unequal-life-projects.ts";
import {
  claimExpectations,
  closePattern,
  methodPattern,
} from "../support/unequal-life-projects-claim-patterns.ts";
import {
  body,
  expectPrivate,
  sentContext,
  start,
  stop,
} from "../support/unequal-life-projects-http.ts";

// S87 `unequalLifeProjects` (FAMA-97, D1362) AC 5: only the seven raw inputs are sent, by both the
// demo and the Copilot adapter; the server recomputes the result and sends only its whitelist
// (each project's five figures, the common period and the two claims), never `status` or the
// exact fractions behind the claims. The sample and every contrast are answered with their own
// claims only. The page's spellings, the whole-set rule (x1, x1′) and the 400s are in
// ai-interpret-ma-s87-unequal-life-projects-rules.test.ts. Nothing is written.
afterEach(stop);

/** The sample's claims: the method sentence, project A chosen, the naive ranking misleads. */
const sampleClaims =
  "Claims allowed for this result: Annuity factors 2.4869 and 4.3553; net present values 11,908.34 and 14,210.43; equivalent annuities 4,788.52 and 3,262.82. Project A's equivalent annuity 4,788.52 is higher than B's 3,262.82: choose project A. Comparing net present values directly gives a different ranking: with unequal lives they are not comparable. Repeated over a common 6 years (A × 2, B × 1), the net present values are 20,855.25 and 14,210.43, ranked as the annuities are.";
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "unequalLifeProjects")} ${sampleClaims}`,
  context: {
    scope: "unequalLifeProjects",
    teaching: true,
    language: "zh",
    input: ma45.inputs,
    result: unequalLifeProjectsResult(ma45.inputs),
  },
});

it("unequalLifeProjects is the 116th interpret scope, right after contractCosts", () => {
  const kinds = aiInterpretScopeSchema.options.map((scope) => scope.shape.kind.value);
  expect(kinds).toHaveLength(117);
  expect(kinds[115]).toBe("unequalLifeProjects");
  expect(kinds[114]).toBe("contractCosts");
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: unequalLifeProjects sends the raw input and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    const question = "为什么选择项目 A？";
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, { ...body(), question });
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["11,908.34", "4,788.52", "20,855.25", "管理会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected(question)]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected(question));
    const sent = "sent" in adapter ? [adapter.sent()] : [];
    const serialized = [adapter.calls[0]?.context, ...sent].map((value) => JSON.stringify(value));
    expectPrivate(sentContext(adapter.calls[0]), ma45.inputs, serialized);
  }, 60_000);

/** The sample and every contrast: all eight claim pairs and every boundary. */
const answered: [string, UnequalLifeProjectsInput][] = [
  ["sample", ma45.inputs],
  ...Object.entries(cases).map(([name, { inputs }]): [string, UnequalLifeProjectsInput] => [
    name,
    inputs,
  ]),
];
it.each(["demo", "copilot"] as const)(
  "%s: the sample and every contrast (a–i, w, w″, w′) say only their own claims",
  async (mode) => {
    const { target, adapter } = await start(mode);
    for (const [name, input] of answered) {
      const result = await askInterpret(target, body(input));
      expect(result, name).toMatchObject({ status: "answer" });
      const instruction = adapter.calls.at(-1)?.instruction ?? "";
      const allowed = instruction.slice(instruction.indexOf("Claims allowed for this result:"));
      const said = mode === "demo" && result.status === "answer" ? result.text : allowed;
      const { said: own, unsaid } = claimExpectations(unequalLifeProjectsResult(input).claims);
      for (const pattern of own) expect(said, name).toMatch(pattern);
      for (const pattern of unsaid) expect(said, name).not.toMatch(pattern);
      expect(said, name).toMatch(methodPattern);
      expect(said, name).toMatch(closePattern);
      expect(said, name).not.toMatch(NEVER);
    }
    expect(adapter.calls).toHaveLength(answered.length);
  },
);
