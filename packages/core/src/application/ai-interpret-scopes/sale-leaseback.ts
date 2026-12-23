import {
  calculateSaleLeaseback,
  type SaleLeasebackContextResult,
  type SaleLeasebackInput,
  type SaleLeasebackInvalid,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackContextResult,
  saleLeasebackFieldText,
  saleLeasebackInputSchema,
  saleLeasebackTeaching,
} from "../sale-leaseback.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-88 `saleLeaseback` (D1336): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included (twelve keys for a sale, three without); or the
 * whole-set rule it breaks, which is refused before the model is asked (as FA-42's).
 */
export interface SaleLeasebackContext {
  readonly scope: "saleLeaseback";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SaleLeasebackInput;
  readonly result: SaleLeasebackContextResult | SaleLeasebackInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function saleLeasebackInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "saleLeaseback") return undefined;
  const parsed = saleLeasebackInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the seven inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsSaleLeaseback(request: AiInterpretRequest): boolean {
  return saleLeasebackInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1336). */
export async function readSaleLeasebackContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SaleLeasebackContext> {
  const input = saleLeasebackInputOf(request);
  const calculated = input ? calculateSaleLeaseback(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("saleLeaseback scope expected");
  return {
    scope: "saleLeaseback",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : saleLeasebackContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function saleLeasebackRefusal(context: AiInterpretContext) {
  if (context.scope !== "saleLeaseback" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `saleLeasebackClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const saleLeasebackInstructions = [
  "Interpret FA-43's sale and leaseback for the seller-lessee in `context.result` for an",
  "accountant, in plain text only: the seller transfers its own asset to a buyer-lessor and",
  "leases it back. `input.transfer` is the user's choice whether the transfer is a sale",
  '("sale" or "notSale"); the page does not judge it. `carryingAmount` and `fairValue` are the',
  "asset's; `price` is the sale price; `annualRent` is paid at each year-end for `term` years;",
  "`discountRate` is a percentage. For a sale, `result.annuityFactor` has four places;",
  "`presentValue` is the rent × the exact factor; `offMarketAmount` is the price's distance",
  "from fair value (extra financing above it, prepaid rent below it); `marketValue` is the",
  "leaseback's present value at market terms; `rightOfUseAsset` is the carrying amount ×",
  "`marketValue` ÷ fair value; `totalGain` is fair value − carrying amount, split into",
  "`recognisedGain` (the rights passed to the lessor) and `retainedGain` (kept, not",
  "recognised); `leaseLiability` and `extraFinancing` (the long-term payable) are credited;",
  "`entryTotal` is the journal's debits, equal to its credits. Without a sale the asset stays",
  "at its carrying amount and `result.financialLiability` is the price received. Answer in this",
  "order (D1336): the facts (the seven inputs); for a sale the annuity factor, the present",
  "value, the right-of-use asset, the lease liability and the gain recognised, without a sale",
  "that no lease present value or right-of-use asset is computed; the claims listed at the end",
  "of this instruction; then the principles. Say only those claims. Never discuss whether the",
  "transfer ought to count as a sale, the buyer-lessor's accounting, later measurement",
  "(depreciation of the right-of-use asset, interest on the lease liability, amortising the",
  "financial liability at the effective rate), impairment or income tax, or whether the sale",
  "and leaseback, its price or its rent is advisable, and give no advice or assurance. Do not",
  "discuss posting. Figures are decimal strings.",
  ...saleLeasebackTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result` and the typed amounts. */
export function saleLeasebackClaimsInstruction(context: SaleLeasebackContext) {
  if ("status" in context.result) return "";
  const { input, result } = context;
  const figures = saleLeasebackClaimFigures({
    ...result,
    carryingAmount: saleLeasebackFieldText("carryingAmount", input.carryingAmount),
    price: saleLeasebackFieldText("price", input.price),
  });
  const sentences = saleLeasebackClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${sentences.join(" ")}`;
}

/** FAMA-88 (D1336): the registry entry; one row; the whole-set rules are refused (as FA-42's). */
export const saleLeasebackScope = {
  accepts: acceptsSaleLeaseback,
  read: readSaleLeasebackContext,
  rows: () => 1,
  maxRows: 1,
  refusal: saleLeasebackRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "saleLeaseback" ? saleLeasebackClaimsInstruction(context) : "",
};
