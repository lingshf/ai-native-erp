import { DomainError } from "@erp/core/domain";
import type {
  BankStatementConfirm,
  BankStatementConfirmOutcome,
  BankStatementForm,
  BankStatementIssue,
  BankStatementLine,
  BankStatementPreview,
} from "@erp/core/contracts/bank-statement";
import {
  bankStatementConfirmSchema,
  bankStatementFormSchema,
} from "@erp/core/contracts/bank-statement";
import { checkStatementHistory } from "./bank-statement-checks.ts";
import { canonicalCsv, csvTotals, decimalMinor, minorText } from "./bank-statement-csv.ts";
import { type CheckedStatementForm, checkStatementForm } from "./bank-statement-form.ts";
import { bankStatementFingerprint, bankStatementId } from "./bank-statement-keys.ts";
import type { BankStatementFacts, BankStatementScope } from "./bank-statement-repository.ts";
import { checkedShape } from "./costing-posting-command.ts";
import type { JournalTools } from "./journals.ts";

// FG26-A §4: preview and confirm run the same evaluation. A confirm reads the committed statement
// first, so a retried command answers with what it wrote even after the statement was voided.

export interface BankStatementContext {
  readonly repo: BankStatementScope;
  readonly tools: JournalTools;
  /** Hex SHA-256 of the UTF-8 text; injected because core reaches no `node:` module. */
  readonly sha256: (text: string) => string;
}

interface Evaluation {
  readonly checked: CheckedStatementForm;
  readonly issues: readonly BankStatementIssue[];
  /** Set only when there are no issues. */
  readonly accepted: { readonly facts: BankStatementFacts; readonly fingerprint: string } | null;
}

async function evaluate(
  ctx: BankStatementContext,
  company: string,
  form: BankStatementForm,
): Promise<Evaluation> {
  const account = await ctx.repo.bankAccount(company, form.bankAccount);
  if (account === null) throw new DomainError("NOT_FOUND");
  const checked = checkStatementForm(form);
  const fileSha256 = ctx.sha256(checked.csv.canonical);
  const history = await checkStatementHistory(ctx.repo, company, account, checked, fileSha256);
  const issues = [...checked.issues, ...history.issues];
  const { number, startDate, endDate, openingMinor, closingMinor } = checked;
  // Each null below already produced an issue; the test narrows the types.
  const complete =
    number !== null && startDate !== null && endDate !== null && history.basis !== null;
  if (issues.length || !complete || openingMinor === null || closingMinor === null)
    return { checked, issues, accepted: null };
  const facts: BankStatementFacts = {
    bankAccount: account.id,
    number,
    startDate,
    endDate,
    openingMinor: Number(openingMinor),
    closingMinor: Number(closingMinor),
    fileSha256,
    replacesNumber: checked.replacesNumber,
  };
  const fingerprint = bankStatementFingerprint(ctx.tools.hash, company, facts, history.basis);
  return { checked, issues, accepted: { facts, fingerprint } };
}

const wireLines = (checked: CheckedStatementForm): BankStatementLine[] =>
  checked.csv.lines.map(({ lineNo, date, amount, reference, description, bankRef }) => ({
    lineNo,
    date,
    amount,
    reference,
    description,
    bankRef,
  }));

/** §4: every issue in order, or the totals and the fingerprint a confirm must present. */
export async function previewStatement(
  ctx: BankStatementContext,
  company: string,
  form: BankStatementForm,
): Promise<BankStatementPreview> {
  const { checked, issues, accepted } = await evaluate(
    ctx,
    company,
    checkedShape(bankStatementFormSchema, form),
  );
  const lineCount = checked.csv.lineCount;
  const lines = wireLines(checked);
  const totals = csvTotals(checked.csv.lines);
  if (accepted === null || totals === null)
    return { status: "invalid", lineCount, lines, issues: [...issues] };
  return {
    status: "ok",
    lineCount,
    deposits: minorText(totals.deposits),
    withdrawals: minorText(totals.withdrawals),
    lines,
    fingerprint: accepted.fingerprint,
  };
}

/** The request's own facts, so a retry is compared without reading the ledger (§4 step 5). */
function requestFacts(
  ctx: BankStatementContext,
  request: BankStatementConfirm,
): BankStatementFacts {
  const minor = (text: string) => {
    const value = decimalMinor(text);
    return value === null ? Number.NaN : Number(value);
  };
  return {
    bankAccount: request.bankAccount,
    number: request.number,
    startDate: request.startDate,
    endDate: request.endDate,
    openingMinor: minor(request.opening),
    closingMinor: minor(request.closing),
    fileSha256: ctx.sha256(canonicalCsv(request.csv)),
    replacesNumber: request.replacesNumber ?? null,
  };
}

const factKeys = [
  "bankAccount",
  "number",
  "startDate",
  "endDate",
  "openingMinor",
  "closingMinor",
  "fileSha256",
  "replacesNumber",
] as const satisfies readonly (keyof BankStatementFacts)[];
const sameFacts = (a: BankStatementFacts, b: BankStatementFacts) =>
  factKeys.every((key) => a[key] === b[key]);

/** §4 step 5: replay, then validation, then the fingerprint; only then the one write. */
export async function confirmStatement(
  ctx: BankStatementContext,
  company: string,
  request: BankStatementConfirm,
): Promise<BankStatementConfirmOutcome> {
  const { commandKey, fingerprint, ...form } = checkedShape(bankStatementConfirmSchema, request);
  const id = bankStatementId(ctx.tools.hash, company, commandKey);
  const committed = await ctx.repo.bankStatement(company, id);
  if (committed !== null)
    return sameFacts(committed, requestFacts(ctx, request))
      ? { status: "replayed", id }
      : { status: "conflict", reason: "command_reused" };
  const { checked, issues, accepted } = await evaluate(ctx, company, form);
  const [issue] = issues;
  if (issue) return { status: "invalid", issue };
  if (accepted === null || accepted.fingerprint !== fingerprint)
    return { status: "conflict", reason: "stale" };
  const lines = checked.csv.lines.map((line) => ({
    lineNo: line.lineNo,
    date: line.date,
    amountMinor: Number(line.amountMinor),
    reference: line.reference,
    description: line.description,
    bankRef: line.bankRef,
  }));
  const row = {
    ...accepted.facts,
    id,
    commandKey,
    lineCount: lines.length,
    createdAt: ctx.tools.now(),
  };
  await ctx.repo.insertBankStatement(company, row, lines);
  return { status: "created", id };
}
