// FG26-A (D1177, D1178): bank accounts and imported bank statements — canonical CSV v1 import
// with its validation, duplicate and continuity checks, the statement list and detail, and void.
// FG26-B (D1177): automatic and manual matching, unmatch, and the read-only reconciliation view.
import type { BankMatchRequest } from "@erp/core/contracts/bank-matching";
import type {
  BankAccountRequest,
  BankStatementConfirm,
  BankStatementForm,
} from "@erp/core/contracts/bank-statement";
import { bankAccountList, registerBankAccount } from "./bank-accounts.ts";
import { lineCandidates } from "./bank-match-candidates.ts";
import { autoMatchStatement, matchLine, unmatchLine } from "./bank-match-commands.ts";
import { bankReconciliation } from "./bank-match-reads.ts";
import {
  type BankStatementContext,
  confirmStatement,
  previewStatement,
} from "./bank-statement-import.ts";
import { bankStatementDetail, bankStatementList, voidStatement } from "./bank-statement-reads.ts";
import type { BankStatementScope, BankStatementStore } from "./bank-statement-repository.ts";
import type { JournalTools } from "./journals.ts";
import type { ExecutionLane } from "./use-cases.ts";

export class BankStatementService {
  private readonly store: BankStatementStore;
  private readonly tools: JournalTools;
  private readonly sha256: (text: string) => string;
  constructor(store: BankStatementStore, tools: JournalTools, sha256: (text: string) => string) {
    this.store = store;
    this.tools = tools;
    this.sha256 = sha256;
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
  candidates(company: string, target: { id: string; lineNo: number }, query: { cursor?: string }) {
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

  private context(repo: BankStatementScope): BankStatementContext {
    return { repo, tools: this.tools, sha256: this.sha256 };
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
} as const satisfies Record<string, ExecutionLane>;

export type BankStatementApi = Pick<BankStatementService, keyof typeof bankStatementLanes>;
