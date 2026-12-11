import {
  calculateVariableCosting,
  type VariableCostingFigures,
  type VariableCostingInputs,
} from "@erp/core/contracts/variable-costing";
import { variableCostingInputSchema } from "@erp/core/contracts/variable-costing-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-39 `variableCosting` (D1090): the only keys sent for this scope. The request's nine inputs
 * as they passed the strict schema and the result the server recomputes from them with the page's
 * own function. No company name or code, balance, voucher, ledger or sample id.
 */
export interface VariableCostingContext {
  readonly scope: "variableCosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: VariableCostingInputs;
  /** Both statements, the fixed overhead moved through inventory, the difference and its sign. */
  readonly result: VariableCostingFigures;
}

/** The inputs when every field and both cross-field rules pass, or undefined. */
function variableCostingInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "variableCosting") return undefined;
  const parsed = variableCostingInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed, sales fit the units available, b is 0.00 without beginning units. */
export function acceptsVariableCosting(input: AiInterpretRequest): boolean {
  return variableCostingInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readVariableCostingContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<VariableCostingContext> {
  const inputs = variableCostingInputsOf(input);
  const calculated = inputs && calculateVariableCosting(inputs);
  if (!inputs || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("variableCosting scope expected");
  return {
    scope: "variableCosting",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculated,
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. Every claim is
 * tied to a field (S56 rule 7): the direction to `direction`, each source of the difference to its
 * own amount being above 0, never to production against sales.
 */
export const variableCostingInstructions = [
  "Interpret variable costing against absorption costing in `context.result` for a management",
  "accountant, in plain text only. `variableCosting` is the contribution format: the period's",
  "fixed manufacturing overhead is all expensed. `absorptionCosting` puts it into product cost,",
  "so `costOfGoodsSold` = variable cost of goods sold + the period's overhead + `beginningFixed` −",
  "`endingFixed`. Inventory flows first in, first out; beginning inventory's unit variable cost is",
  "assumed equal to this period's. `difference` is absorption profit less variable profit and",
  "equals `retainedCurrentFixed` − `releasedFixed`. State which profit is higher only from",
  "`direction`; when it is `equal`, say the two profits are equal and name neither as higher.",
  "Say `retainedCurrentFixed` of this period's overhead is deferred in ending inventory only when",
  "it is above 0; do not call it part or all of the period's overhead. Say that prior-period",
  "overhead in beginning inventory is",
  "released into cost of goods sold only when `releasedFixed` is above 0. Report `beginningFixed`",
  "and `endingFixed` as balances without inferring either. Never claim the direction follows from",
  "production being above or below sales. `unitFixedOverheadShown` is display only; never",
  "multiply it by units. Never multiply or subtract shown values. Do not discuss posting, standard",
  "costs or variances. Amounts are decimal strings.",
].join(" ");

/** FAMA-39 (D1090): the registry entry; one row; there is no refusal, only field problems. */
export const variableCostingScope = {
  accepts: acceptsVariableCosting,
  read: readVariableCostingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
