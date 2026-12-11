import {
  calculateEquityMethod,
  type EquityMethodClaims,
  equityMethodClaims,
  type EquityMethodInputs,
  type EquityMethodResult,
} from "@erp/core/contracts/equity-method";
import { equityMethodInputSchema } from "@erp/core/contracts/equity-method-schema";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-30 `equityMethod` (D1042): the only keys sent for this scope. The request's inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company name or code, account balance, voucher, ledger or sample id. A result sent
 * by the page fails the schema.
 */
export interface EquityMethodContext {
  readonly scope: "equityMethod";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: EquityMethodInputs;
  readonly result: EquityMethodResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function equityMethodInputsOf({ scope }: AiInterpretRequest): EquityMethodInputs | undefined {
  if (scope.kind !== "equityMethod") return undefined;
  const parsed = equityMethodInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the whole-set rule is refused with a 200 (D912). */
export function acceptsEquityMethod(input: AiInterpretRequest): boolean {
  return equityMethodInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readEquityMethodContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<EquityMethodContext> {
  const inputs = equityMethodInputsOf(input);
  if (!inputs) throw new TypeError("equityMethod scope expected");
  return {
    scope: "equityMethod",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateEquityMethod(inputs),
  };
}

/** The whole-set rule's issues, which the model must not be asked about; undefined otherwise. */
export function equityMethodRefusal(context: AiInterpretContext) {
  if (context.scope !== "equityMethod" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `equityMethodClaimsInstruction` whether a loss is left unrecognised (D1145). It
 * states only what the calculation shows (D1042): no advice on significant influence beyond
 * these figures.
 */
export const equityMethodInstructions = [
  "Interpret the long-term equity investment under the equity method in `context.result` for a",
  "financial accountant, in plain text only. Quote `shareOfFairValue` against the cost and the",
  "`goodwillEffect`: a `bargainGain` goes to non-operating income and raises the investment cost;",
  "an `implicitGoodwill` stays inside the cost and is not adjusted. Explain the carrying amount",
  "from `initialCarrying` through `ociShare`, `dividendShare` (a dividend reduces the carrying",
  "amount, it is not income) and `recognizedIncome` to `endingCarrying`, and its three",
  "`components`. A loss is recognised only down to zero; speak of an unrecognised loss only as",
  "listed at the end of this instruction. Quote `profitImpact` and contrast it with",
  "`costMethod`. Each share is rounded to the cent by the ownership on its own, and the ending",
  "carrying amount adds the rounded cents, so never multiply or subtract shown values. Draw no",
  "conclusion the figures do not show. Amounts are decimal strings.",
].join(" ");

/**
 * The claims this result allows: the loss from `equityMethodClaims(...).lossUnrecognized`, then,
 * with no dividend share (`hasDividendShare`, D1160), that no dividend reduces the carrying amount.
 */
export const equityMethodClaimsInstruction = (claims: EquityMethodClaims): string => {
  const loss = claims.lossUnrecognized
    ? "The loss beyond a zero carrying amount, `unrecognizedLoss`, is not recognised; quote it as a memorandum amount."
    : "No loss is left unrecognised; do not mention a memorandum amount.";
  const dividend = claims.hasDividendShare
    ? ""
    : " The `dividendShare` is 0.00: say no dividend reduces the carrying amount this period and name no dividend entry.";
  return `Claims allowed for this result: ${loss}${dividend}`;
};

/** FAMA-30 (D1042): the registry entry; one row; the whole-set rule is refused. */
export const equityMethodScope = {
  accepts: acceptsEquityMethod,
  read: readEquityMethodContext,
  rows: () => 1,
  maxRows: 1,
  refusal: equityMethodRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "equityMethod" && context.result.status === "ok"
      ? equityMethodClaimsInstruction(equityMethodClaims(context.result))
      : "",
};
