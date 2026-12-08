import {
  calculateInvestmentCenter,
  investmentCenterInputSchema,
  type InvestmentCenterInputs,
  type InvestmentCenterResult,
} from "@erp/core/contracts/investment-center";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-26 `investmentCenter` (D1007): the only keys sent for this scope. The request's six fields
 * as they passed the strict schema and the result the server recomputes from them with the page's
 * own function; no company, account, journal or ledger. A result sent by the page fails the schema.
 */
export interface InvestmentCenterContext {
  readonly scope: "investmentCenter";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: InvestmentCenterInputs;
  readonly result: InvestmentCenterResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function investmentCenterInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "investmentCenter") return undefined;
  const parsed = investmentCenterInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the project's whole-set rule is the calculation's. */
export function acceptsInvestmentCenter(input: AiInterpretRequest): boolean {
  return investmentCenterInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readInvestmentCenterContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<InvestmentCenterContext> {
  const inputs = investmentCenterInputsOf(input);
  if (!inputs) throw new TypeError("investmentCenter scope expected");
  return {
    scope: "investmentCenter",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateInvestmentCenter(inputs),
  };
}

/** A half-filled project the model must not be asked about; undefined when there is a result. */
export function investmentCenterRefusal(context: AiInterpretContext) {
  if (context.scope !== "investmentCenter" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ field, code }) => ({
    path: [field ?? "projectInvestment"],
    code,
  }));
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1007): no reasons, risks or advice beyond these figures.
 */
export const investmentCenterInstructions = [
  "Interpret the investment centre in `context.result` for a management accountant, in plain text",
  "only. ROI (`roi`, a percentage) is `margin` times `turnover`; `requiredReturn` is the average",
  "operating assets times the required rate and `residualIncome` is the operating income less it.",
  "Quote the current `roi` and `residualIncome`, and when there is a project its `roi`, its",
  "`residualIncome` and the `after` ROI. `decision.byRoi` accepts when ROI after is not below ROI",
  "now; `decision.byResidualIncome` accepts when the project's residual income is not negative.",
  "If `decision.goalConflict` is true, say the two measures disagree and in which direction. When",
  "`project` is null, describe only the current centre. Rounded figures need not add up to the",
  "cent; never subtract shown figures. Draw no conclusion the figures do not show. Amounts are",
  "decimal strings.",
].join(" ");

/** FAMA-26 (D1007): the registry entry; six fixed fields, no rows; a half-filled project refused. */
export const investmentCenterScope = {
  accepts: acceptsInvestmentCenter,
  read: readInvestmentCenterContext,
  rows: () => 1,
  maxRows: 1,
  refusal: investmentCenterRefusal,
};
