// FG26-A (D1177, D1178): bank accounts and imported bank statements — canonical CSV v1 import
// with its validation, duplicate and continuity checks, the statement list and detail, and void.
import type {
  BankAccountRequest,
  BankStatementConfirm,
  BankStatementForm,
} from "@erp/core/contracts/bank-statement";
import { bankAccountList, registerBankAccount } from "./bank-accounts.ts";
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
} as const satisfies Record<string, ExecutionLane>;

export type BankStatementApi = Pick<BankStatementService, keyof typeof bankStatementLanes>;
