import {
  calculateSupportAllocation,
  type SupportAllocationFigures,
  type SupportAllocationInput,
} from "@erp/core/contracts/support-allocation";
import { supportAllocationInputSchema } from "@erp/core/contracts/support-allocation-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-42 `supportAllocation` (D1120 ④): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the result the server recomputes from it with the page's
 * own function. No department name, company name or code, balance, voucher, ledger or sample id.
 */
export interface SupportAllocationContext {
  readonly scope: "supportAllocation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SupportAllocationInput;
  /** The three methods' production totals, the step-down pools and the reciprocal total costs. */
  readonly result: SupportAllocationContextResult;
}

/** The page's figures without its `status` discriminant, which is UI state, not a figure. */
export type SupportAllocationContextResult = Omit<SupportAllocationFigures, "status">;

const contextResult = ({ status: _ok, ...figures }: SupportAllocationFigures) => figures;

/** The input when the shape and every field pass, or undefined. */
function supportAllocationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "supportAllocation") return undefined;
  const parsed = supportAllocationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Two or three of each kind of department, every cost and share well-formed, rows at 100 %. */
export function acceptsSupportAllocation(input: AiInterpretRequest): boolean {
  return supportAllocationInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readSupportAllocationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SupportAllocationContext> {
  const input = supportAllocationInputOf(request);
  const calculated = input && calculateSupportAllocation(input);
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("supportAllocation scope expected");
  return {
    scope: "supportAllocation",
    teaching: request.teaching,
    language: request.language,
    input,
    result: contextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. Every claim is
 * tied to a field (S58 rule 7, D1120 ⑤): sameness to `same`, ignored services to
 * `mutualServices` and `ignoredBp`, a total cost above its cost to the shown `totalCosts`.
 */
export const supportAllocationInstructions = [
  "Interpret MA-17's support department cost allocation in `context.result` for a management",
  "accountant, in plain text only. Departments are S1… (support, in input order) and P1…",
  "(production); `shares` are basis points. Every split is by largest remainder, ties in input",
  "order. `direct` splits each support cost over production only. `stepDown` follows the input",
  "order only: each department's `pools` entry (its cost plus what earlier ones gave it) goes",
  "to later support departments and production, and the `ignoredBp` it gives earlier ones are",
  "ignored. `reciprocal` solves every service between support departments exactly; its",
  "`totalCosts` are for display and are not added up, and its production `totals` are rounded",
  "once. Each method's totals add up to `costTotal`. Say two or three methods give the same",
  "result only from `same`. Say the direct method ignores services between support departments",
  "only when `mutualServices` is true. Say the step-down method ignores a department's services",
  "only when its `ignoredBp` is above 0, quoting that share. Say a department's reciprocal total",
  "cost is above its cost only when its shown `totalCosts` entry is above its `cost`. Name the",
  "production department whose three totals differ most only when that difference is above 0,",
  "listing ties. Never say one method is the most accurate or precise; say only that the",
  "reciprocal method reflects every service between support departments. Never say the order",
  "changes or does not change the result, and never say costs are split evenly. Do not discuss",
  "posting. Amounts are decimal strings.",
].join(" ");

/** FAMA-42 (D1120): the registry entry; one row; there is no refusal, only field problems. */
export const supportAllocationScope = {
  accepts: acceptsSupportAllocation,
  read: readSupportAllocationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
