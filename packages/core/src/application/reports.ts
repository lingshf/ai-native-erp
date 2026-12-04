import {
  DomainError,
  buildReports,
  reportCheck,
  withCashFlow,
  type CashFlowVoucher,
  type CashFlowLine,
  type IndirectBasisStage,
  checkedReportSnapshot,
  checkedCode,
  checkedAccountCode,
  checkedTeachingMonth,
  checkedPage,
  type ReportRow,
  type TrialStage,
  type LedgerQuery,
  type LedgerPage,
  type ReportSnapshot,
  type Company,
} from "@erp/core/domain";
import type { MasterDataStore } from "./master-data.ts";

export interface ReportRepository {
  reportSnapshot(company: string): Promise<ReportSnapshot>;
  reportBalances(
    company: string,
    month: string,
    stage: TrialStage,
    watermark?: number,
  ): Promise<readonly ReportRow[]>;
  reportStages(
    company: string,
    month: string,
    watermark?: number,
  ): Promise<Readonly<Record<TrialStage, readonly ReportRow[]>>>;
  /** FAMA-04: the month's posted vouchers that touch cash, summed per account. */
  cashFlowVouchers(
    company: string,
    month: string,
    stage: TrialStage,
    watermark?: number,
  ): Promise<readonly CashFlowVoucher[]>;
  /** FAMA-11: the month's posted vouchers without cash, excluding closing journals, per account. */
  cashFlowNonCashLines(
    company: string,
    month: string,
    stage: IndirectBasisStage,
    watermark?: number,
  ): Promise<readonly CashFlowLine[]>;
  ledgerPage(
    company: string,
    account: string,
    month: string,
    query: LedgerQuery,
  ): Promise<LedgerPage>;
}
/** The company reports for one stage; post-closing income still comes from the adjusted stage. */
export async function stageReport(
  repo: Pick<ReportRepository, "reportBalances" | "cashFlowVouchers" | "cashFlowNonCashLines">,
  owner: Company,
  month: string,
  stage: TrialStage,
  watermark?: number,
) {
  const rows = await repo.reportBalances(owner.code, month, stage, watermark);
  const incomeRows =
    stage === incomeStage(stage)
      ? rows
      : await repo.reportBalances(owner.code, month, incomeStage(stage), watermark);
  const vouchers = await repo.cashFlowVouchers(owner.code, month, stage, watermark);
  const basis = await indirectBasis(
    repo,
    owner.code,
    month,
    incomeStage(stage),
    incomeRows,
    watermark,
  );
  return withCashFlow(buildReports(owner, month, stage, rows, incomeRows), rows, vouchers, basis);
}
/** FAMA-11: the indirect method reads the income stage, so post-closing uses the adjusted rows. */
async function indirectBasis(
  repo: Pick<ReportRepository, "cashFlowNonCashLines">,
  company: string,
  month: string,
  stage: IndirectBasisStage,
  rows: readonly ReportRow[],
  watermark?: number,
) {
  const nonCashLines = await repo.cashFlowNonCashLines(company, month, stage, watermark);
  return { stage, rows, nonCashLines };
}
/** The month's profit for a stage, from the single read its income statement uses. */
export async function stageProfit(
  repo: Pick<ReportRepository, "reportBalances">,
  owner: Company,
  month: string,
  stage: TrialStage,
) {
  const rows = await repo.reportBalances(owner.code, month, incomeStage(stage));
  return buildReports(owner, month, incomeStage(stage), rows).income.month.profit;
}
const incomeStage = (stage: TrialStage): IndirectBasisStage =>
  stage === "postClosing" ? "adjusted" : stage;
function checkedScope(company: string, month: string, stage: TrialStage) {
  checkedCode(company);
  checkedTeachingMonth(month);
  if (!["unadjusted", "adjusted", "postClosing"].includes(stage))
    throw new DomainError("INVALID_INPUT");
}
export class ReportService {
  private readonly store: MasterDataStore;
  constructor(store: MasterDataStore) {
    this.store = store;
  }
  report(
    company: string,
    month: string,
    stage: TrialStage = "adjusted",
    requestedSnapshot?: ReportSnapshot,
  ) {
    checkedScope(company, month, stage);
    return this.store.read(async (repo) => {
      const owner = await repo.company(company);
      if (!owner || !(await repo.period(company, month))) throw new DomainError("NOT_FOUND");
      const latest = await repo.reportSnapshot(company),
        snapshot = checkedReportSnapshot(requestedSnapshot, latest);
      const historical = snapshot.watermark === latest.watermark ? undefined : snapshot.watermark;
      return { ...(await stageReport(repo, owner, month, stage, historical)), ...snapshot };
    });
  }
  reconciliation(
    company: string,
    month: string,
    stage: TrialStage = "adjusted",
    requestedSnapshot?: ReportSnapshot,
  ) {
    checkedScope(company, month, stage);
    return this.store.read(async (repo) => {
      const owner = await repo.company(company);
      if (!owner || !(await repo.period(company, month))) throw new DomainError("NOT_FOUND");
      const latest = await repo.reportSnapshot(company),
        snapshot = checkedReportSnapshot(requestedSnapshot, latest),
        historical = snapshot.watermark === latest.watermark ? undefined : snapshot.watermark;
      const stages = await repo.reportStages(company, month, historical);
      const unadjusted = buildReports(owner, month, "unadjusted", stages.unadjusted);
      const adjusted = buildReports(owner, month, "adjusted", stages.adjusted);
      const postClosing = buildReports(
        owner,
        month,
        "postClosing",
        stages.postClosing,
        adjusted.trial.rows,
      );
      const vouchers = await repo.cashFlowVouchers(company, month, stage, historical);
      const basisStage = incomeStage(stage);
      const basis = await indirectBasis(
        repo,
        company,
        month,
        basisStage,
        stages[basisStage],
        historical,
      );
      const selected = withCashFlow(
        stage === "unadjusted" ? unadjusted : stage === "postClosing" ? postClosing : adjusted,
        stages[stage],
        vouchers,
        basis,
      );
      const checks = [
        reportCheck("tb.unadjusted", unadjusted.trial.debit, unadjusted.trial.credit),
        reportCheck("tb.adjusted", adjusted.trial.debit, adjusted.trial.credit),
        reportCheck("tb.postClosing", postClosing.trial.debit, postClosing.trial.credit),
        ...selected.reconciliation.checks.filter((check) => check.id !== "trial"),
      ];
      return {
        ...selected,
        ...snapshot,
        reconciliation: { checks, allPass: checks.every((check) => check.pass) },
      };
    });
  }
  ledger(company: string, account: string, month: string, query: LedgerQuery) {
    checkedScope(company, month, query.stage ?? "adjusted");
    checkedAccountCode(account);
    checkedPage(query);
    if ((query.dimension === undefined) !== (query.value === undefined))
      throw new DomainError("INVALID_INPUT");
    if (query.dimension !== undefined) {
      checkedCode(query.dimension);
      if (query.value !== null && query.value !== undefined) checkedCode(query.value);
    }
    return this.store.read(async (repo) => {
      const owner = await repo.company(company);
      if (!owner || !(await repo.period(company, month)) || !(await repo.account(company, account)))
        throw new DomainError("NOT_FOUND");
      if (
        query.dimension &&
        (!(await repo.dimension(company, "dimension", query.dimension)) ||
          (query.value !== null &&
            !(await repo.dimension(company, "value", query.value ?? "", query.dimension))))
      )
        throw new DomainError("NOT_FOUND");
      return {
        company,
        account,
        month,
        currency: owner.currency,
        scale: owner.scale,
        ...(await repo.ledgerPage(company, account, month, query)),
      };
    });
  }
}
