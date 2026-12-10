import {
  type Account,
  type CashFlowClass,
  checkedAccountCode,
  DomainError,
  defaultNormalSide,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";

/** AI-27 (D1104 ②): at most this many contra children are sent; the rest are only counted. */
export const CHART_ACCOUNT_MAX_CHILDREN = 20;

type Side = Account["normalSide"];
/**
 * AI-27 `chartAccount` (D1104 ③): the only keys sent — the account's master data itself, never its
 * revision, the company's close mode or name, a balance or any entry. `editableHere` is the
 * accounts page's own rule for its Edit button.
 */
export interface ChartAccountContext {
  readonly scope: "chartAccount";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly code: string;
  readonly name: string;
  readonly category: Account["category"];
  readonly reportGroup: Account["reportGroup"];
  readonly normalSide: Side;
  readonly purpose: Account["purpose"];
  readonly controlModule: Account["controlModule"];
  readonly manualAllowed: boolean;
  readonly active: boolean;
  readonly builtin: boolean;
  /** The category's default side, by the same function the account rules use. */
  readonly defaultSide: Side;
  /** Null follows `reportGroup`. */
  readonly cashFlowClassOverride: CashFlowClass | null;
  readonly editableHere: boolean;
  readonly contraOf: Pick<Account, "code" | "name" | "category" | "normalSide"> | null;
  /** By code ascending, at most 20; `omittedChildren` counts the rest. */
  readonly contraChildren: readonly Pick<Account, "code" | "name" | "normalSide" | "active">[];
  readonly omittedChildren: number;
}
export interface ChartAccountScope {
  readonly kind: "chartAccount";
  readonly code: string;
  readonly revision: number;
}

export function acceptsChartAccount({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "chartAccount") return false;
  try {
    checkedAccountCode(scope.code);
  } catch {
    return false;
  }
  return Number.isSafeInteger(scope.revision) && scope.revision >= 1;
}

/** The account row as the page shows it: unknown is 404, another revision is 409 (D1104 ②). */
async function shownAccount(repo: MasterDataRepository, company: string, scope: ChartAccountScope) {
  const account = required(await repo.account(company, scope.code));
  if (account.revision !== scope.revision) throw new DomainError("CONFLICT");
  return account;
}

/**
 * One account's master data on the interpretation's single read (D1104 ②): the account, its contra
 * parent and children and the company's close mode. Read only; no new query.
 */
export async function readChartAccountContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<ChartAccountContext> {
  if (input.scope.kind !== "chartAccount") throw new TypeError("chartAccount scope expected");
  const { company, teaching, language } = input;
  const owner = required(await repo.company(company));
  const account = await shownAccount(repo, company, input.scope);
  const parent = account.contraOf === null ? null : await repo.account(company, account.contraOf);
  const children = [...(await repo.contraChildren(company, account.code))].sort((a, b) =>
    a.code < b.code ? -1 : a.code > b.code ? 1 : 0,
  );
  const listed = children.slice(0, CHART_ACCOUNT_MAX_CHILDREN);
  return {
    scope: "chartAccount",
    teaching,
    language,
    code: account.code,
    name: account.name,
    category: account.category,
    reportGroup: account.reportGroup,
    normalSide: account.normalSide,
    purpose: account.purpose,
    controlModule: account.controlModule,
    manualAllowed: account.manualAllowed,
    active: account.active,
    builtin: account.builtin,
    defaultSide: defaultNormalSide(account.category),
    cashFlowClassOverride: account.cashFlowClass ?? null,
    editableHere: !(account.builtin && owner.closeMode === "monthly-teaching"),
    contraOf: parent && {
      code: parent.code,
      name: parent.name,
      category: parent.category,
      normalSide: parent.normalSide,
    },
    contraChildren: listed.map(({ code, name, normalSide, active }) => ({
      code,
      name,
      normalSide,
      active,
    })),
    omittedChildren: children.length - listed.length,
  };
}

/** D1104 ④: side claims come only from `normalSide` against `defaultSide`; never a category rule. */
export const chartAccountInstructions = [
  "Interpret one account of the chart of accounts in `context`, in plain text only; it is master",
  "data, so never mention balances or entries. Say the category and the normal side first, then",
  "the purpose and whether manual entries are allowed, then any contra relationship.",
  "Say whether `normalSide` matches `defaultSide`, the category's default; never state a rule for",
  "every account of a category, because an account without contra links may use the other side.",
  "Only when `purpose` is control call it a control account posted by `controlModule`; otherwise",
  "never mention a module. Clearing and suspense accounts should be zero at period end.",
  "`contraOf` is the account this one reduces, with the opposite side; `contraChildren` lists the",
  "accounts that reduce this one and `omittedChildren` counts those not listed.",
  "When `editableHere` is false, say the built-in account cannot be edited in this teaching",
  "company. Mention `cashFlowClassOverride` only when it is not null.",
].join(" ");

/** AI-27 (D1104): the registry entry; the listed children count against the row limit. */
export const chartAccountScope = {
  accepts: acceptsChartAccount,
  read: readChartAccountContext,
  rows: (context: { readonly scope: string }) =>
    context.scope === "chartAccount" ? (context as ChartAccountContext).contraChildren.length : 0,
  maxRows: CHART_ACCOUNT_MAX_CHILDREN,
};
