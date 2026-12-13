import {
  calculateGovernmentGrant,
  type GovernmentGrantContextResult,
  type GovernmentGrantInput,
  governmentGrantClaimText,
  governmentGrantContextResult,
  governmentGrantInputSchema,
  governmentGrantResidual,
} from "../government-grant.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-52 `governmentGrant` (D1173 ④): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. The year-by-year schedule never travels.
 */
export interface GovernmentGrantContext {
  readonly scope: "governmentGrant";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: GovernmentGrantInput;
  readonly result: GovernmentGrantContextResult;
}

/** The input when it passes the strict schema (field rules and `grant_exceeds`), or undefined. */
function governmentGrantInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "governmentGrant") return undefined;
  const parsed = governmentGrantInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly `cost`, `residual`, `life` and `grant`, every field valid; only validates. */
export function acceptsGovernmentGrant(request: AiInterpretRequest): boolean {
  return governmentGrantInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1173). */
export async function readGovernmentGrantContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<GovernmentGrantContext> {
  const input = governmentGrantInputOf(request);
  const calculated = input ? calculateGovernmentGrant(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("governmentGrant scope expected");
  return {
    scope: "governmentGrant",
    teaching: request.teaching,
    language: request.language,
    input,
    result: governmentGrantContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `governmentGrantClaimsInstruction` the claims this result allows (rules 23 and 27).
 */
export const governmentGrantInstructions = [
  "Interpret FA-26's asset-related government grant in `context.result` for an accountant, in",
  "plain text only. `input` is the asset's cost C, residual value R, useful life n in years and",
  "the grant G, received when the asset is bought; depreciation is straight-line by year.",
  "Gross method: the asset depreciates C − R and the grant is deferred income released over the",
  "same years at the same pace; net method: the grant reduces the asset, which depreciates",
  "C − R − G. Each column is spread by cumulative rounding to the cent. `firstYear` and `totals`",
  "hold the gross depreciation, the release, the gross net (depreciation − release) and the net",
  "method's depreciation; `years` is n. Answer in this order: the two methods' basis, year 1",
  "under both, the totals, then the effect on profit, a negative gross net if any, and the",
  "coverage. Say only the claims listed at the end of this instruction. Never say which method",
  "gives the higher profit, that the grant is income to recognise at once, or that the net",
  "method's smaller assets give a higher return on assets. Do not compare ratios or discuss",
  "posting. Amounts are decimal strings.",
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function governmentGrantClaimsInstruction({
  input,
  result,
}: Pick<GovernmentGrantContext, "input" | "result">): string {
  const text = governmentGrantClaimText("en", result.claims, {
    netBase: result.totals.netDepreciation,
    residual: governmentGrantResidual(input),
  });
  const allowed = [text.effect, text.grossNegative, text.coverage].filter(Boolean);
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-52 (D1173): the registry entry; one row; there is no refusal, only field problems. */
export const governmentGrantScope = {
  accepts: acceptsGovernmentGrant,
  read: readGovernmentGrantContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "governmentGrant" ? governmentGrantClaimsInstruction(context) : "",
};
