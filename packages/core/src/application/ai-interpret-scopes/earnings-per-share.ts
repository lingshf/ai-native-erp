import {
  calculateEarningsPerShare,
  type EarningsPerShareClaims,
  earningsPerShareClaims,
  type EarningsPerShareFigures,
  type EarningsPerShareInput,
  earningsPerShareInputSchema,
} from "../earnings-per-share.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-46 `earningsPerShare` (D1135 ④): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the result the server recomputes from it with the page's own
 * function. Rows have no names; no company name or code, balance, voucher, ledger or sample id.
 */
export interface EarningsPerShareContext {
  readonly scope: "earningsPerShare";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: EarningsPerShareInput;
  readonly result: EarningsPerShareContextResult;
}

/** The whitelist (D1135 ④): the page's result without its `status`. */
export type EarningsPerShareContextResult = Omit<EarningsPerShareFigures, "status">;

const contextResult = (figures: EarningsPerShareFigures): EarningsPerShareContextResult => ({
  available: figures.available,
  weightedShares: figures.weightedShares,
  basic: figures.basic,
  steps: figures.steps,
  diluted: figures.diluted,
  loss: figures.loss,
});

/** The input when the shape and every field pass, or undefined. */
function earningsPerShareInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "earningsPerShare") return undefined;
  const parsed = earningsPerShareInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** At most 4 changes, 2 options and 2 bonds, every field well-formed, shares above 0 throughout. */
export function acceptsEarningsPerShare(input: AiInterpretRequest): boolean {
  return earningsPerShareInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readEarningsPerShareContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<EarningsPerShareContext> {
  const input = earningsPerShareInputOf(request);
  const calculated = input && calculateEarningsPerShare(input);
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("earningsPerShare scope expected");
  return {
    scope: "earningsPerShare",
    teaching: request.teaching,
    language: request.language,
    input,
    result: contextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. Which claim
 * holds for this result is not decided here: the registry's `claims` adds the list decided by
 * `earningsPerShareClaims` (S60 rule 23, D1135 ⑤).
 */
export const earningsPerShareInstructions = [
  "Interpret FA-23's basic and diluted earnings per share in `context.result` for an accountant,",
  "in plain text only. Options are O1 and O2, convertible bonds C1 and C2, in input order.",
  "`available` is profit less preferred dividends; `weightedShares` weights each change by the",
  "months it is outstanding; `basic` is their ratio. Items enter the trials in `steps` order,",
  "smallest incremental EPS first; an item stays in only when EPS strictly falls. Decide nothing",
  "about dilution yourself: make only the claims listed under “Claims for this result”, with",
  "their numbers, and no other claim about which item dilutes or is left out. Do not say options",
  "or bonds dilute as a rule, that diluted EPS can exceed basic EPS, or that items are added in",
  "order of issue; do not discuss bonus issues, share splits, contingent shares or posting.",
  "Amounts are decimal strings.",
].join(" ");

/** The claims that hold for this result, as sentences the model may use (none of the others). */
export function earningsPerShareClaimsInstruction(claims: EarningsPerShareClaims): string {
  const sentences = [
    "Claims for this result:",
    `Basic EPS is ${claims.basic} on ${claims.weightedShares} weighted average shares.`,
    ...claims.entering.map(
      (id) =>
        `${id}'s average price is above its exercise price, so it has positive incremental shares and enters the trials.`,
    ),
    ...claims.outOfMoney.map(
      (id) =>
        `${id}'s average price is not above its exercise price; it is left out of the calculation.`,
    ),
    ...claims.included.map(
      ({ id, epsAfter }) => `Including ${id} lowers EPS to ${epsAfter}; ${id} is dilutive.`,
    ),
    ...claims.antidilutive.map(
      (id) => `${id} is antidilutive (EPS rises when it is added) and is excluded.`,
    ),
    ...claims.noEffect.map(
      (id) => `Adding ${id} leaves EPS unchanged; ${id} is not dilutive and is excluded.`,
    ),
  ];
  if (claims.dilutedBelowBasic)
    sentences.push(`Diluted EPS ${claims.diluted} is below basic EPS ${claims.basic}.`);
  if (claims.noPotentialOrdinaryShares)
    sentences.push("There are no options or convertible bonds, so diluted EPS equals basic EPS.");
  else if (claims.noneDilutive)
    sentences.push("No item is dilutive, so diluted EPS equals basic EPS.");
  if (claims.lossAntidilutive)
    sentences.push(
      "With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive.",
    );
  return sentences.join(" ");
}

const isEarningsPerShare = (context: AiInterpretContext): context is EarningsPerShareContext =>
  context.scope === "earningsPerShare";

/** FAMA-46 (D1135): the registry entry; one row; there is no refusal, only field problems. */
export const earningsPerShareScope = {
  accepts: acceptsEarningsPerShare,
  read: readEarningsPerShareContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    isEarningsPerShare(context)
      ? earningsPerShareClaimsInstruction(earningsPerShareClaims(context.result))
      : "",
};
