import {
  type AssetGroupImpairmentContextResult,
  type AssetGroupImpairmentInput,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentContextResult,
  assetGroupImpairmentForm,
  assetGroupImpairmentInputSchema,
  assetGroupImpairmentPrinciple,
  calculateAssetGroupImpairment,
} from "../asset-group-impairment.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-55 `assetGroupImpairment` (D1192): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included. The per-asset allocation never travels.
 */
export interface AssetGroupImpairmentContext {
  readonly scope: "assetGroupImpairment";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: AssetGroupImpairmentInput;
  readonly result: AssetGroupImpairmentContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function assetGroupImpairmentInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "assetGroupImpairment") return undefined;
  const parsed = assetGroupImpairmentInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly `goodwill`, `groupNetFairValue`, `valueInUse` and `assets`, every field valid. */
export function acceptsAssetGroupImpairment(request: AiInterpretRequest): boolean {
  return assetGroupImpairmentInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1192). */
export async function readAssetGroupImpairmentContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<AssetGroupImpairmentContext> {
  const input = assetGroupImpairmentInputOf(request);
  const calculated = input
    ? calculateAssetGroupImpairment(assetGroupImpairmentForm(input))
    : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("assetGroupImpairment scope expected");
  return {
    scope: "assetGroupImpairment",
    teaching: request.teaching,
    language: request.language,
    input,
    result: assetGroupImpairmentContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `assetGroupImpairmentClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const assetGroupImpairmentInstructions = [
  "Interpret FA-28's asset group impairment test with goodwill in `context.result` for an",
  "accountant, in plain text only. `input` is the goodwill G allocated to the group, the group's",
  "fair value less costs of disposal (null when it cannot be measured reliably), its value in",
  "use, and each asset's carrying amount and own fair value less costs of disposal (its floor,",
  "null meaning 0). `recoverable` is the higher of the two group values; `loss` is the",
  "shortfall before allocation, max(0, groupCarrying − recoverable); it goes first to goodwill",
  "(`goodwillLoss`), then to the assets by carrying amount, each bearing at most",
  "max(0, carrying amount − floor) (an asset at or below its floor keeps its carrying amount),",
  "the excess shared again among the others (`assetLossTotal`); what no",
  "asset can bear is `unallocated` and is not recognised. Answer in this order: recoverable",
  "amount and its basis, the group's carrying amount and the shortfall, goodwill, the assets",
  "and their limits, anything unallocated. Say only the claims listed at the end of this",
  "instruction. Never call `loss` the impairment loss or the impairment recognised (that is",
  "loss − unallocated); never say the shortfall is shared with goodwill pro rata, that an",
  "impairment can be reversed, that IAS 36 forbids reversal, or that an annual test needs the",
  "group without goodwill tested first. Do not discuss depreciation, income tax, ratios or",
  "posting. Amounts are decimal strings.",
  assetGroupImpairmentPrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function assetGroupImpairmentClaimsInstruction({
  input,
  result,
}: Pick<AssetGroupImpairmentContext, "input" | "result">): string {
  const figures = assetGroupImpairmentClaimFigures(result, input);
  const text = assetGroupImpairmentClaimText("en", result.claims, figures);
  const allowed = [text.basis, text.impairment, text.goodwill, text.floor, text.unallocated];
  return `Claims allowed for this result: ${allowed.filter(Boolean).join(" ")}`;
}

/** FAMA-55 (D1192): the registry entry; one row; there is no refusal, only field problems. */
export const assetGroupImpairmentScope = {
  accepts: acceptsAssetGroupImpairment,
  read: readAssetGroupImpairmentContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "assetGroupImpairment" ? assetGroupImpairmentClaimsInstruction(context) : "",
};
