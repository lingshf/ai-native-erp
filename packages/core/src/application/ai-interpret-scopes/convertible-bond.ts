import {
  type ConvertibleBondContextResult,
  type ConvertibleBondFinancingInput,
  type ConvertibleBondFinancingInvalid,
  calculateConvertibleBondFinancing,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondContextResult,
  convertibleBondInputSchema,
  convertibleBondTeaching,
} from "../convertible-bond.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-85 `convertibleBond` (D1327): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-37's).
 */
export interface ConvertibleBondContext {
  readonly scope: "convertibleBond";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ConvertibleBondFinancingInput;
  readonly result: ConvertibleBondContextResult | ConvertibleBondFinancingInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function convertibleBondInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "convertibleBond") return undefined;
  const parsed = convertibleBondInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the twelve inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsConvertibleBond(request: AiInterpretRequest): boolean {
  return convertibleBondInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1327). */
export async function readConvertibleBondContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ConvertibleBondContext> {
  const input = convertibleBondInputOf(request);
  const calculated = input ? calculateConvertibleBondFinancing(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("convertibleBond scope expected");
  return {
    scope: "convertibleBond",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : convertibleBondContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function convertibleBondRefusal(context: AiInterpretContext) {
  if (context.scope !== "convertibleBond" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `convertibleBondClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const convertibleBondInstructions = [
  "Interpret MA-39's convertible bond financing in `context.result` for a manager, from the",
  "investor's side, in plain text only. `input.faceValue`, `issuePrice`, `sharePrice` and",
  "`callPrice` are amounts per bond or share; `couponRate`, `growthRate`, `straightRate` (the",
  "yield of a comparable straight bond), `taxRate` and `equityCost` (the after-tax cost of",
  "equity) are yearly percentages; `term` and `callYear` are years and `conversionRatio` the",
  "shares one bond converts into. `result.coupon` is the yearly coupon; `straightValueAtCall`,",
  "`conversionValueAtCall` and `floorValueAtCall` are the straight-bond value, the conversion",
  "value (share price grown at the growth rate × the ratio) and the larger of the two at the call",
  "year; `investorReceives` is the conversion value if it is above the call price, else the call",
  "price; `preTaxCost` is the investor's internal rate of return on the coupons and that amount",
  "against the issue price, and `preTaxEquityCost` is equityCost ÷ (1 − taxRate), both in",
  "percent. Each is rounded on its own from exact values, and the claims are judged on the exact",
  "values, so equal shown rates may still differ. Answer in this order (D1327): the facts (the",
  "twelve inputs); the method sentence and the claims listed at the end of this instruction; then",
  "the principles. Say only those claims. Never discuss the issuer's split of the bond into its",
  "parts or its bookkeeping, per-share earnings effects, attached rights to buy shares, whether",
  "the share price will rise, and never advise what to do. Do not discuss posting. Figures are",
  "decimal strings.",
  ...convertibleBondTeaching("en"),
].join(" ");

/** The claims this result allows: the method and claim words for `result`, in the answer's order. */
export function convertibleBondClaimsInstruction(
  input: ConvertibleBondFinancingInput,
  result: ConvertibleBondContextResult,
) {
  const figures = convertibleBondClaimFigures(result, input);
  const text = convertibleBondClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-85 (D1327): the registry entry; one row; the whole-set rules are refused (as MA-37's). */
export const convertibleBondScope = {
  accepts: acceptsConvertibleBond,
  read: readConvertibleBondContext,
  rows: () => 1,
  maxRows: 1,
  refusal: convertibleBondRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "convertibleBond" && !("status" in context.result)
      ? convertibleBondClaimsInstruction(context.input, context.result)
      : "",
};
