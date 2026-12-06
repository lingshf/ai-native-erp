import {
  calculateSpecialOrder,
  specialOrderInputSchema,
  type SpecialOrderInputs,
  type SpecialOrderResult,
} from "@erp/core/contracts/special-order";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-19 `specialOrder` (D945 ⑦): the only keys sent for this scope. The request's eight inputs as
 * they passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company, account, journal or party. A result sent by the page fails the schema.
 */
export interface SpecialOrderContext {
  readonly scope: "specialOrder";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: SpecialOrderInputs;
  readonly result: SpecialOrderResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function specialOrderInputsOf({ scope }: AiInterpretRequest): SpecialOrderInputs | undefined {
  if (scope.kind !== "specialOrder") return undefined;
  const parsed = specialOrderInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the whole-set rules are the calculation's. */
export function acceptsSpecialOrder(input: AiInterpretRequest): boolean {
  return specialOrderInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readSpecialOrderContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<SpecialOrderContext> {
  const inputs = specialOrderInputsOf(input);
  if (!inputs) throw new TypeError("specialOrder scope expected");
  return {
    scope: "specialOrder",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateSpecialOrder(inputs),
  };
}

/** The whole-set problems the model must not be asked about; undefined when there is a result. */
export function specialOrderRefusal(context: AiInterpretContext) {
  if (context.scope !== "specialOrder" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ field, code }) => ({ path: [field], code }));
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const specialOrderInstructions = [
  "Interpret the special order decision in `context.result` for a management accountant, in",
  "plain text only. State the `decision` and quote the incremental `profit`, the",
  "`opportunityCost` (the contribution margin lost on `displacedUnits` of regular sales beyond",
  "`spareCapacity`) and the `minimumPrice` (rounded to two places, so it is approximate and not",
  "the threshold: against the exact break-even price, a price below it makes a loss, a price",
  "equal to it breaks even and a price above it makes a profit). A negative opportunity cost",
  "means the displaced regular sales were themselves loss-making. The fixed cost is the same in",
  "both profit columns, so it is irrelevant to the decision. Amounts are decimal strings.",
].join(" ");

/** FAMA-19 (D945): the registry entry; eight fixed fields, no rows, whole-set problems refused. */
export const specialOrderScope = {
  accepts: acceptsSpecialOrder,
  read: readSpecialOrderContext,
  rows: () => 1,
  maxRows: 1,
  refusal: specialOrderRefusal,
};
