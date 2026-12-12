import { aiInterpretLimits } from "@erp/core/application";
import { aiInterpretResultSchema, aiInterpretScopeSchema } from "@erp/core/contracts/ai-interpret";
import { textbookCatalogue } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoAnswerCases as cases } from "./support/demo-answer-cases.ts";
import { ledgerAnswerCases } from "./support/demo-answer-cases-ledger.ts";

describe("every demo interpret answer fits the interpret answer limit", () => {
  for (const { name, context } of cases)
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false])
        it(`${name} (${context.scope}) ${language}, teaching ${teaching ? "on" : "off"}`, () => {
          const text = demoInterpretAnswer({ ...context, language, teaching });
          expect(text.length, `${text.length} characters`).toBeLessThanOrEqual(
            aiInterpretLimits.answer,
          );
          expect(aiInterpretResultSchema.safeParse({ status: "answer", text }).success).toBe(true);
        });

  it("covers every interpret scope", () => {
    const scopes = aiInterpretScopeSchema.options.map((option) => option.shape.kind.value);
    expect(new Set(cases.map(({ context }) => context.scope))).toEqual(new Set(scopes));
  });

  it("covers every teaching sample", () => {
    const samples = ledgerAnswerCases.flatMap(({ context }) =>
      context.scope === "scenario" ? [context.sample] : [],
    );
    expect(samples).toEqual(textbookCatalogue.map(({ id }) => id));
  });
});
