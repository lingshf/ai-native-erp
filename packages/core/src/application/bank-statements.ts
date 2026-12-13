// FG26-A (D1177, D1178): bank accounts and imported bank statements — canonical CSV v1 import
// with its validation, duplicate and continuity checks, the statement list and detail, and void.
// FG26-B (D1177): automatic and manual matching, unmatch, and the read-only reconciliation view.
// FG26-C (D1177, D1194): adjustments and corrections through the BANK adapter, their reversal,
// and completing or reopening a statement.
import type {
  BankAdjustmentConfirm,
  BankAdjustmentRequest,
  BankReopenRequest,
  BankReversalRequest,
} from "@erp/core/contracts/bank-closing";
import type { BankMatchRequest } from "@erp/core/contracts/bank-matching";
import type {
  BankAccountRequest,
  BankStatementConfirm,
  BankStatementForm,
} from "@erp/core/contracts/bank-statement";
import { bankAccountList, registerBankAccount } from "./bank-accounts.ts";
import { confirmAdjustment, previewAdjustment } from "./bank-adjustment.ts";
import { reverseAdjustment } from "./bank-adjustment-reversal.ts";
import { lineCandidates } from "./bank-match-candidates.ts";
import { autoMatchStatement, matchLine, unmatchLine } from "./bank-match-commands.ts";
import { bankReconciliation } from "./bank-match-reads.ts";
import type { BankPostingContext } from "./bank-posting.ts";
import { completeStatement, reopenStatement } from "./bank-reconcile.ts";
import { confirmStatement, previewStatement } from "./bank-statement-import.ts";
import { bankStatementDetail, bankStatementList, voidStatement } from "./bank-statement-reads.ts";
import { bankScopeOf, bankStatementSummary } from "./bank-statement-summary.ts";
import type { BankStatementScope, BankStatementStore } from "./bank-statement-repository.ts";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";
import type { ExecutionLane } from "./use-cases.ts";

export class BankStatementService {
  private readonly store: BankStatementStore;
  private readonly tools: JournalTools;
  private readonly sha256: (text: string) => string;
  private readonly journals: JournalService;
  constructor(
    store: BankStatementStore,
    tools: JournalTools,
    sha256: (text: string) => string,
    journals: JournalService,
  ) {
    this.store = store;
    this.tools = tools;
    this.sha256 = sha256;
    this.journals = journals;
  }

  accounts(company: string) {
    return this.store.read((repo) => bankAccountList(repo, company));
  }
  register(company: string, request: BankAccountRequest) {
    return this.store.write((repo) => registerBankAccount(this.context(repo), company, request));
  }
  preview(company: string, form: BankStatementForm) {
    return this.store.read((repo) => previewStatement(this.context(repo), company, form));
  }
  confirm(company: string, request: BankStatementConfirm) {
    return this.store.write((repo) => confirmStatement(this.context(repo), company, request));
  }
  statements(company: string, query: { bankAccount: string; cursor?: string }) {
    return this.store.read((repo) => bankStatementList(repo, company, query));
  }
  statement(company: string, id: string, query: { page?: string }) {
    return this.store.read((repo) => bankStatementDetail(repo, company, id, query));
  }
  void(company: string, id: string) {
    return this.store.write((repo) => voidStatement(this.context(repo), company, id));
  }
  autoMatch(company: string, id: string) {
    return this.store.write((repo) => autoMatchStatement(this.context(repo), company, id));
  }
  candidates(
    company: string,
    target: { id: string; lineNo: number },
    query: { cursor?: string; amount?: string },
  ) {
    return this.store.read((repo) => lineCandidates(this.context(repo), company, target, query));
  }
  match(company: string, request: BankMatchRequest) {
    return this.store.write((repo) => matchLine(this.context(repo), company, request));
  }
  unmatch(company: string, matchId: string) {
    return this.store.write((repo) => unmatchLine(this.context(repo), company, matchId));
  }
  reconciliation(company: string, id: string, query: { cursor?: string }) {
    return this.store.read((repo) => bankReconciliation(repo, company, id, query));
  }
  adjustmentPreview(company: string, request: BankAdjustmentRequest) {
    return this.store.read((repo) => previewAdjustment(this.context(repo), company, request));
  }
  adjust(company: string, request: BankAdjustmentConfirm) {
    return this.store.write((repo) => confirmAdjustment(this.context(repo), company, request));
  }
  reverse(company: string, adjustmentId: string, request: BankReversalRequest) {
    return this.store.write((repo) =>
      reverseAdjustment(this.context(repo), company, adjustmentId, request),
    );
  }
  complete(company: string, id: string) {
    return this.store.write((repo) => completeStatement(this.context(repo), company, id));
  }
  reopen(company: string, id: string, request: BankReopenRequest) {
    return this.store.write((repo) => reopenStatement(this.context(repo), company, id, request));
  }

  /** §10: the ✦ `bankStatement` counts and figures on the interpretation's own read (✦ only). */
  bankStatementSummaryOn(repo: MasterDataRepository, company: string, id: string) {
    return bankStatementSummary(bankScopeOf(repo), company, id);
  }

  private context(repo: BankStatementScope): BankPostingContext {
    return { repo, tools: this.tools, sha256: this.sha256, journals: this.journals };
  }
}

export const bankStatementLanes = {
  accounts: "light",
  register: "write",
  preview: "heavy",
  confirm: "write",
  statements: "light",
  statement: "light",
  void: "write",
  autoMatch: "write",
  candidates: "light",
  match: "write",
  unmatch: "write",
  reconciliation: "light",
  adjustmentPreview: "heavy",
  adjust: "write",
  reverse: "write",
  complete: "write",
  reopen: "write",
} as const satisfies Record<string, ExecutionLane>;

export { BankAmountRangeError } from "./bank-statement-summary.ts";
export type { BankStatementSummary } from "./bank-statement-summary.ts";
export type BankStatementApi = Pick<BankStatementService, keyof typeof bankStatementLanes>;
