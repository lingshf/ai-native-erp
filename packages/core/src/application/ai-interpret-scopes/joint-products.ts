import {
  calculateJointProducts,
  type JointProductsFigures,
  type JointProductsInput,
} from "@erp/core/contracts/joint-products";
import { jointProductsInputSchema } from "@erp/core/contracts/joint-products-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-44 `jointProducts` (D1130 ⑤): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the result the server recomputes from it with the page's own
 * function. No product name, company name or code, balance, voucher, ledger or sample id.
 */
export interface JointProductsContext {
  readonly scope: "jointProducts";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: JointProductsInput;
  readonly result: JointProductsContextResult;
}

/** The whitelist (D1130 ⑤): no `status` (UI state) and no per-unit costs (display only). */
export type JointProductsContextResult = Pick<
  JointProductsFigures,
  "jointCost" | "products" | "physical" | "salesValue" | "netRealisable" | "same" | "decisions"
>;

const contextResult = (figures: JointProductsFigures): JointProductsContextResult => ({
  jointCost: figures.jointCost,
  products: figures.products,
  physical: figures.physical,
  salesValue: figures.salesValue,
  netRealisable: figures.netRealisable,
  same: figures.same,
  decisions: figures.decisions,
});

/** The input when the shape and every field pass, or undefined. */
function jointProductsInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "jointProducts") return undefined;
  const parsed = jointProductsInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Two or three products, every field well-formed, every processing plan worth more than 0. */
export function acceptsJointProducts(input: AiInterpretRequest): boolean {
  return jointProductsInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readJointProductsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<JointProductsContext> {
  const input = jointProductsInputOf(request);
  const calculated = input && calculateJointProducts(input);
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("jointProducts scope expected");
  return {
    scope: "jointProducts",
    teaching: request.teaching,
    language: request.language,
    input,
    result: contextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. Every claim is
 * tied to a field (S59 rule 19, D1130 ⑥): sameness to `same`, a decision to `decisions`.
 */
export const jointProductsInstructions = [
  "Interpret MA-18's joint cost allocation in `context.result` for a management accountant, in",
  "plain text only. Products are J1… in input order. `jointCost` is the cost up to the",
  "split-off point. `physical` splits it by `quantity`, `salesValue` by each product's",
  "`salesValue` (quantity times split-off price) and `netRealisable` by `nrv` (quantity times",
  "the price after processing less the further cost, or the sales value when `further` is",
  "null); every split is by largest remainder, ties in input order, and each adds up to",
  "`jointCost`. First give each method's amount for every product. Say two or three methods",
  "give the same result only from `same`. Say the difference between physical units and sales",
  "value comes from different unit prices only when `same.physicalSales` is false; say",
  "processing changes the value only when `same.salesNrv` is false. Then, for each entry of",
  "`decisions` only: `process` means processing further earns `increment` more, `sell` means",
  "selling at split-off is better by the increment's size, `indifferent` means no difference.",
  "Say the joint cost is irrelevant to the processing decision only when `decisions` is not",
  "empty, because processing or not does not change it. Never say an allocation method changes a",
  "decision, that a method is the most reasonable or accurate, that a product should be dropped",
  "because its allocated cost is above its sales, or that costs are split evenly; do not",
  "discuss by-products or posting. Amounts are decimal strings.",
].join(" ");

/** FAMA-44 (D1130): the registry entry; one row; there is no refusal, only field problems. */
export const jointProductsScope = {
  accepts: acceptsJointProducts,
  read: readJointProductsContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
