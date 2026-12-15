import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-60 (D1232 ①): MA-25's field rules, shared by the page and the wire schema. Every field is
// required and judged on its trimmed text of at most 20 characters; amounts are yuan and rates
// the percent itself, each with at most two decimals; the collection period is whole days. The
// one cross-field rule is judged only when both fields it involves are valid on their own.

/** The two plans compared, in Tab order: the current credit terms, then the proposed ones. */
export const creditPolicyPlans = ["current", "proposed"] as const;
export type CreditPolicyPlan = (typeof creditPolicyPlans)[number];

/** One plan's six inputs as typed, in Tab order. */
export interface CreditPolicyPlanInput {
  readonly sales: string;
  readonly collectionDays: string;
  readonly badDebtRate: string;
  readonly discountRate: string;
  readonly discountShare: string;
  readonly collectionCost: string;
}
/** The shared variable cost and capital cost rates, then each plan's inputs. */
export interface CreditPolicyInput {
  readonly variableCostRate: string;
  readonly capitalCostRate: string;
  readonly current: CreditPolicyPlanInput;
  readonly proposed: CreditPolicyPlanInput;
}
export type CreditPolicySharedField = "variableCostRate" | "capitalCostRate";
export type CreditPolicyPlanField = keyof CreditPolicyPlanInput;

export type CreditPolicyFieldCode =
  | "required"
  | "invalid"
  | "out_of_range"
  | "share_without_discount";
/** A shared field's path is its key; a plan field's is the plan, then its key. */
export type CreditPolicyPath =
  | readonly [CreditPolicySharedField]
  | readonly [CreditPolicyPlan, CreditPolicyPlanField];
export interface CreditPolicyIssue {
  readonly path: CreditPolicyPath;
  readonly code: CreditPolicyFieldCode;
}

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const CREDIT_POLICY_MAX_TEXT = 20;
/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const creditPolicyText = (value: string) => value.trim();

type Kind = "decimal" | "days";
type Rule = readonly [Kind, bigint, bigint];
const MAX_AMOUNT = 9_999_999_999_999n;
const WHOLE_PERCENT = 10_000n;
/** Each field's kind and range: amounts in cents, rates in 0.01 percent, days whole. */
const sharedRules: Readonly<Record<CreditPolicySharedField, Rule>> = {
  variableCostRate: ["decimal", 0n, WHOLE_PERCENT],
  capitalCostRate: ["decimal", 0n, 5_000n],
};
const planRules: Readonly<Record<CreditPolicyPlanField, Rule>> = {
  sales: ["decimal", 1n, MAX_AMOUNT],
  collectionDays: ["days", 1n, 360n],
  badDebtRate: ["decimal", 0n, WHOLE_PERCENT],
  discountRate: ["decimal", 0n, 1_000n],
  discountShare: ["decimal", 0n, WHOLE_PERCENT],
  collectionCost: ["decimal", 0n, MAX_AMOUNT],
};
export const creditPolicySharedFields = Object.keys(sharedRules) as CreditPolicySharedField[];
export const creditPolicyPlanFields = Object.keys(planRules) as CreditPolicyPlanField[];

/** A sign parses so that −1 reads as out of range; days never have a decimal point. */
const patterns: Readonly<Record<Kind, RegExp>> = {
  decimal: /^-?\d+(?:\.\d{1,2})?$/u,
  days: /^-?\d+$/u,
};
const parseUnits = (kind: Kind, text: string) =>
  kind === "decimal" ? hundredths(text) : BigInt(text);

type Code = CreditPolicyFieldCode | undefined;

/** One field on its own: required, at most 20 characters, well formed and within its range. */
function ownIssue([kind, low, high]: Rule, value: string): Code {
  const text = creditPolicyText(value);
  if (text === "") return "required";
  if (text.length > CREDIT_POLICY_MAX_TEXT || !patterns[kind].test(text)) return "invalid";
  const units = parseUnits(kind, text);
  return units < low || units > high ? "out_of_range" : undefined;
}

const unitsOf = ([kind]: Rule, value: string) => parseUnits(kind, creditPolicyText(value));

/** d = 0 with p > 0, judged only when both are valid on their own; the issue sits on p. */
function shareWithoutDiscount(plan: CreditPolicyPlanInput, own: Map<string, Code>): Code {
  if (own.get("discountRate") || own.get("discountShare")) return undefined;
  const discount = unitsOf(planRules.discountRate, plan.discountRate);
  const share = unitsOf(planRules.discountShare, plan.discountShare);
  return discount === 0n && share > 0n ? "share_without_discount" : undefined;
}

/** One plan's problems in Tab order. */
function planIssues(plan: CreditPolicyPlan, input: CreditPolicyPlanInput): CreditPolicyIssue[] {
  const own = new Map<string, Code>(
    creditPolicyPlanFields.map((field) => [field, ownIssue(planRules[field], input[field])]),
  );
  const cross = shareWithoutDiscount(input, own);
  if (cross) own.set("discountShare", cross);
  return creditPolicyPlanFields.flatMap((field): CreditPolicyIssue[] => {
    const code = own.get(field);
    return code ? [{ path: [plan, field], code }] : [];
  });
}

/** Every field's problem in Tab order: v, k, then the current plan's and the proposed plan's. */
export function creditPolicyFieldIssues(input: CreditPolicyInput): CreditPolicyIssue[] {
  const shared = creditPolicySharedFields.flatMap((field): CreditPolicyIssue[] => {
    const code = ownIssue(sharedRules[field], input[field]);
    return code ? [{ path: [field], code }] : [];
  });
  return [...shared, ...creditPolicyPlans.flatMap((plan) => planIssues(plan, input[plan]))];
}

/** One plan in cents, 0.01 percent and whole days. */
export type CreditPolicyPlanUnits = Readonly<Record<CreditPolicyPlanField, bigint>>;
/** A valid input as units. */
export interface CreditPolicyUnits {
  readonly variableCostRate: bigint;
  readonly capitalCostRate: bigint;
  readonly current: CreditPolicyPlanUnits;
  readonly proposed: CreditPolicyPlanUnits;
}

const planUnits = (plan: CreditPolicyPlanInput): CreditPolicyPlanUnits =>
  Object.fromEntries(
    creditPolicyPlanFields.map((field) => [field, unitsOf(planRules[field], plan[field])]),
  ) as CreditPolicyPlanUnits;

/** The input as units; only for input without field issues. */
export function creditPolicyUnits(input: CreditPolicyInput): CreditPolicyUnits {
  return {
    variableCostRate: unitsOf(sharedRules.variableCostRate, input.variableCostRate),
    capitalCostRate: unitsOf(sharedRules.capitalCostRate, input.capitalCostRate),
    current: planUnits(input.current),
    proposed: planUnits(input.proposed),
  };
}
