// FAMA-08 (D846, D861): `budget-draft` turns one sentence into budget candidates for the month's
// budgetable accounts. The payload is the §2.1 row only; the reply is checked by the PUT rules and
// is all or nothing. Nothing is written: the page fills its budget column and the user saves.
import {
  DomainError,
  budgetable,
  checkBudgetRows,
  checkedCode,
  checkedTeachingMonth,
  reportGroups,
  type BudgetRowInput,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import { AiFailure, callAi, checkedAiTimeout, type AiPort } from "./ai-call.ts";
import { budgetAmount } from "./management-accounting/budgets.ts";

export interface AiBudgetDraftRequest {
  readonly company: string;
  readonly month: string;
  readonly prompt: string;
  /** Narrows the accounts to these report groups when the company has more than 200. */
  readonly reportGroups?: readonly string[] | undefined;
}
export interface BudgetDraftContext {
  readonly month: string;
  readonly accounts: readonly {
    readonly code: string;
    readonly name: string;
    readonly reportGroup: string;
    /** The previous month's posted net on the account's normal side. */
    readonly previousNet: string;
    readonly budget?: string;
  }[];
}
/** The context sent to the model and the company scale the reply is checked against. */
export interface BudgetDraftScope {
  readonly context: BudgetDraftContext;
  readonly scale: number;
}
export interface AiBudgetDraftReads {
  context(input: AiBudgetDraftRequest): Promise<BudgetDraftScope>;
}
export type AiBudgetDraftIssue = { readonly path: (string | number)[]; readonly code: string };
export const aiBudgetDraftLimits = { prompt: 500, accounts: 200, bytes: 65536, issues: 20 };
const budgetGroups: readonly string[] = [...reportGroups.REVENUE, ...reportGroups.EXPENSE];

export function checkedBudgetDraftRequest(input: AiBudgetDraftRequest): void {
  checkedCode(input.company);
  checkedTeachingMonth(input.month);
  const groups = input.reportGroups;
  if (
    typeof input.prompt !== "string" ||
    !input.prompt.trim() ||
    input.prompt.length > aiBudgetDraftLimits.prompt ||
    (groups !== undefined &&
      (!Array.isArray(groups) ||
        groups.length < 1 ||
        new Set(groups).size !== groups.length ||
        groups.some((group) => !budgetGroups.includes(group))))
  )
    throw new DomainError("INVALID_INPUT");
}

function previousMonth(month: string): string {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return number === 1 ? `${year - 1}-12` : `${year}-${String(number - 1).padStart(2, "0")}`;
}

/** Read-only; only budgetable accounts, optionally in the chosen report groups. */
export async function readBudgetDraftContext(
  repo: Pick<MasterDataRepository, "company" | "reportBalances" | "budgetMonth">,
  input: AiBudgetDraftRequest,
): Promise<BudgetDraftScope> {
  checkedBudgetDraftRequest(input);
  const owner = await repo.company(input.company);
  if (!owner) throw new DomainError("NOT_FOUND");
  const saved = await repo.budgetMonth(input.company, input.month);
  const budgets = new Map(saved.lines.map((line) => [line.account, line.amountMinor]));
  const rows = await repo.reportBalances(input.company, previousMonth(input.month), "adjusted");
  const accounts = rows
    .filter((row) => budgetable(row))
    .filter((row) => !input.reportGroups || input.reportGroups.includes(row.reportGroup))
    .map((row) => {
      const net = row.normalSide === "CREDIT" ? row.credit - row.debit : row.debit - row.credit;
      const budget = budgets.get(row.code);
      return {
        code: row.code,
        name: row.name,
        reportGroup: row.reportGroup,
        previousNet: budgetAmount(net, owner.scale),
        ...(budget === undefined ? {} : { budget: budgetAmount(budget, owner.scale) }),
      };
    });
  return { context: { month: input.month, accounts }, scale: owner.scale };
}

type DraftReply =
  | { kind: "budget"; rows: BudgetRowInput[]; explanation?: string }
  | { kind: "unsupported"; reason: string };
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const hasKeys = (value: Record<string, unknown>, required: string[], optional: string[] = []) =>
  required.every((key) => Object.hasOwn(value, key)) &&
  Object.keys(value).every((key) => required.includes(key) || optional.includes(key));
const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

/** The model's reply in its narrow shape; anything else is undefined. */
export function parseBudgetDraft(reply: string): DraftReply | undefined {
  let value: unknown;
  try {
    value = JSON.parse(reply);
  } catch {
    return undefined;
  }
  if (!isRecord(value)) return undefined;
  if (value.kind === "unsupported")
    return hasKeys(value, ["kind", "reason"]) && text(value.reason, 2000)
      ? { kind: "unsupported", reason: value.reason as string }
      : undefined;
  if (value.kind !== "budget" || !hasKeys(value, ["kind", "rows"], ["explanation"]))
    return undefined;
  const { rows, explanation } = value;
  if (
    !Array.isArray(rows) ||
    !rows.every((row) => isRecord(row) && hasKeys(row, ["account", "amount"]))
  )
    return undefined;
  if (explanation !== undefined && !text(explanation, 2000)) return undefined;
  return {
    kind: "budget",
    rows,
    ...(explanation === undefined ? {} : { explanation: explanation as string }),
  };
}

const invalid = (issues: readonly AiBudgetDraftIssue[]) => ({
  status: "invalid" as const,
  issues: issues.slice(0, aiBudgetDraftLimits.issues),
});

export class AiBudgetDraftService {
  private readonly reads: AiBudgetDraftReads;
  private readonly port: AiPort;
  private readonly timeoutMs: number;
  constructor(reads: AiBudgetDraftReads, port: AiPort, timeoutMs = 30000) {
    this.reads = reads;
    this.port = port;
    this.timeoutMs = timeoutMs;
  }
  async budgetDraft(input: AiBudgetDraftRequest, signal?: AbortSignal) {
    checkedAiTimeout(this.timeoutMs);
    checkedBudgetDraftRequest(input);
    if (signal?.aborted) throw new AiFailure("cancelled");
    const { context, scale } = await this.reads.context(input);
    if (context.accounts.length > aiBudgetDraftLimits.accounts)
      return invalid([{ path: ["reportGroups"], code: "too_many_accounts" }]);
    const payload = { mode: "budget-draft" as const, prompt: input.prompt.trim(), context };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > aiBudgetDraftLimits.bytes)
      return invalid([{ path: [], code: "scope_too_large" }]);
    const reply = parseBudgetDraft(await callAi(this.port, this.timeoutMs, payload, signal));
    if (!reply) return invalid([{ path: [], code: "invalid" }]);
    if (reply.kind === "unsupported")
      return { status: "unsupported" as const, reason: reply.reason };
    const eligible = new Set(context.accounts.map((account) => account.code));
    const checked = checkBudgetRows(reply.rows, eligible, scale);
    if (checked.issues.length)
      return invalid(checked.issues.map(({ path, rule }) => ({ path, code: rule })));
    return {
      status: "candidate" as const,
      rows: checked.lines.map((line) => ({
        account: line.account,
        amount: budgetAmount(line.amountMinor, scale),
      })),
      ...(reply.explanation === undefined ? {} : { explanation: reply.explanation }),
    };
  }
}
