import { z } from "zod";
import { aiInterpretRequestSchema, aiInterpretScopeSchema } from "./ai-interpret.ts";
import { flexibleBudgetInputSchema } from "./flexible-budget.ts";

// FAMA-12 (D911): the request the interpret route parses and OpenAPI publishes. The browser loads
// `ai-interpret.ts` for the result schema, so the flexible budget input rule stays out of it (it
// would join the first screen); here the light `flexibleBudget` member is swapped for the strict
// fourteen fields of contracts/flexible-budget.ts. Every other scope is taken as it is.
const strictFlexibleBudgetScope = z.strictObject({
  kind: z.literal("flexibleBudget"),
  inputs: flexibleBudgetInputSchema,
});
const otherScopes = aiInterpretScopeSchema.options.filter(
  (option) => option.shape.kind.value !== "flexibleBudget",
);
export const aiInterpretServerScopeSchema = z.discriminatedUnion("kind", [
  strictFlexibleBudgetScope,
  ...otherScopes,
]);
export const aiInterpretServerRequestSchema = aiInterpretRequestSchema.extend({
  scope: aiInterpretServerScopeSchema,
});
export type AiInterpretServerRequestDto = z.infer<typeof aiInterpretServerRequestSchema>;
