import {
  bankReconciliationInputSchema,
  bankReconciliationTables,
  calculateBankReconciliation,
  type BankReconciliationInputs,
  type BankReconciliationResult,
} from "@erp/core/contracts/bank-reconciliation";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-16 `bankReconciliation` (D935): the only keys sent for this scope. The request's inputs as
 * they passed the strict schema and the statement the server recomputes from them with the page's
 * own function; no company, account, journal or party. A result sent by the page fails the schema.
 */
export interface BankReconciliationContext {
  readonly scope: "bankReconciliation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: BankReconciliationInputs;
  readonly result: BankReconciliationResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function bankReconciliationInputsOf({
  scope,
}: AiInterpretRequest): BankReconciliationInputs | undefined {
  if (scope.kind !== "bankReconciliation") return undefined;
  const parsed = bankReconciliationInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the 0..10 items of each table are the calculation's. */
export function acceptsBankReconciliation(input: AiInterpretRequest): boolean {
  return bankReconciliationInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readBankReconciliationContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<BankReconciliationContext> {
  const inputs = bankReconciliationInputsOf(input);
  if (!inputs) throw new TypeError("bankReconciliation scope expected");
  return {
    scope: "bankReconciliation",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateBankReconciliation(inputs),
  };
}

/** The longest table's items, against the 10-item limit (D935 ⑥: refused, never cut). */
export function bankReconciliationRows(context: AiInterpretContext): number {
  if (context.scope !== "bankReconciliation") return 0;
  return Math.max(...bankReconciliationTables.map((table) => context.inputs[table].length));
}
