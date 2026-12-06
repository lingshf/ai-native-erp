import {
  badDebtAllowanceInputSchema,
  calculateBadDebtAllowance,
  type BadDebtAllowanceInputs,
  type BadDebtAllowanceResult,
} from "@erp/core/contracts/bad-debt-allowance";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-18 `badDebtAllowance` (D944): the only keys sent for this scope. The request's buckets and
 * balance before adjustment as they passed the strict schema, and the result the server recomputes
 * from them with the page's own function; no company, account, journal, party or ageing report.
 * A result sent by the page fails the schema.
 */
export interface BadDebtAllowanceContext {
  readonly scope: "badDebtAllowance";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: BadDebtAllowanceInputs;
  readonly result: BadDebtAllowanceResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function badDebtAllowanceInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "badDebtAllowance") return undefined;
  const parsed = badDebtAllowanceInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the 1..8 bucket rule is the calculation's. */
export function acceptsBadDebtAllowance(input: AiInterpretRequest): boolean {
  return badDebtAllowanceInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readBadDebtAllowanceContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<BadDebtAllowanceContext> {
  const inputs = badDebtAllowanceInputsOf(input);
  if (!inputs) throw new TypeError("badDebtAllowance scope expected");
  return {
    scope: "badDebtAllowance",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateBadDebtAllowance(inputs),
  };
}

/** The whole-set problems the model must not be asked about; undefined when there is a result. */
export function badDebtAllowanceRefusal(context: AiInterpretContext) {
  if (context.scope !== "badDebtAllowance" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ row, field, code }) => ({
    path: row === undefined ? [field ?? "buckets"] : ["buckets", String(row - 1), field ?? ""],
    code,
  }));
}

/**
 * FAMA-18 (D944): the registry entry. Nine to sixteen buckets are `scope_too_large`, checked before
 * the refusal; none is `buckets_out_of_range` through the refusal (D935 ⑥).
 */
export const badDebtAllowanceScope = {
  accepts: acceptsBadDebtAllowance,
  read: readBadDebtAllowanceContext,
  rows: (context: AiInterpretContext) =>
    context.scope === "badDebtAllowance" ? context.inputs.buckets.length : 0,
  maxRows: 8,
  refusal: badDebtAllowanceRefusal,
};
