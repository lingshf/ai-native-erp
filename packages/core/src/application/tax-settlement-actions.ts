import {
  type Company,
  DomainError,
  type JournalReceipt,
  TAX_SETTLEMENT_TOO_LARGE,
  type TaxSettlementGroup,
  type TaxSettlementPlan,
  type TaxDetail,
  settlementPlan,
} from "@erp/core/domain";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";
import { TAX_SETTLEMENT_DATE, TaxSettlementError } from "./tax-settlement-errors.ts";
import {
  type TaxJournalInput,
  type TaxJournalLine,
  planTaxJournal,
  taxPeriodEnd,
} from "./tax-settlement-journal.ts";
import {
  type TaxLedgerState,
  checkedPosition,
  nextEventId,
  positionEvents,
  requiredSettings,
  statementOutcome,
} from "./tax-settlement-position.ts";
import type { TaxPaymentRequest, TaxStatementRequest } from "./tax-settlement-requests.ts";

// TAX-03 (tax design §4 R6–R12): what a statement or payment would record. Cancels are in
// tax-settlement-cancel.ts.

export interface TaxActionContext {
  readonly repo: MasterDataRepository;
  readonly company: Company;
  readonly state: TaxLedgerState;
  readonly journals: JournalService;
  readonly tools: JournalTools;
}

/** A planned event: its preview, what the fingerprint covers, its journal and its insert. */
export interface TaxActionPlan<View> {
  readonly eventId: string;
  readonly view: View;
  /** Values beyond the request that the fingerprint covers (R8). */
  readonly payload: unknown;
  /** Null when there is nothing to record (R11). */
  readonly journal: JournalPreview | null;
  readonly insert: (receipt: JournalReceipt, recordedAt: string) => Promise<number>;
}

export interface TaxStatementGroupView extends Omit<TaxSettlementGroup, "details"> {
  readonly detailCount: number;
}

export interface TaxStatementView {
  readonly status: "ready" | "unchanged";
  readonly taxPeriod: string;
  readonly accountingDate: string;
  readonly taxDate: string;
  readonly groups: readonly TaxStatementGroupView[];
  readonly lines: readonly TaxJournalLine[];
  readonly inputMinor: number;
  readonly outputMinor: number;
  readonly amountMinor: number;
  readonly earlierPeriods: readonly string[];
  readonly legacy: { readonly count: number; readonly netMinor: number };
}

/** TAX-06 (§7): the preview adds what the statement leaves; confirm never computes it. */
export interface TaxStatementPreview extends TaxStatementView {
  /** Carry-forward credits this statement would use (R9 ①). */
  readonly creditOffsetMinor: number;
  readonly payableAfterMinor: number;
}

export const statementPreview = (
  state: TaxLedgerState,
  view: TaxStatementView,
): TaxStatementPreview => ({
  ...view,
  ...statementOutcome(state, view.taxPeriod, view.amountMinor),
});

export interface TaxPaymentView {
  readonly status: "ready";
  readonly accountingDate: string;
  readonly amountMinor: number;
  readonly lines: readonly TaxJournalLine[];
  readonly payableMinor: number;
}

const statementMemo = (taxPeriod: string) => `Tax settlement ${taxPeriod}`;

function checkedPlan(details: readonly TaxDetail[], settlementAccount: string): TaxSettlementPlan {
  const plan = settlementPlan(details, settlementAccount);
  if (plan.ok) return plan;
  if (plan.code === TAX_SETTLEMENT_TOO_LARGE)
    throw new TaxSettlementError(TAX_SETTLEMENT_TOO_LARGE, { lineCount: String(plan.lineCount) });
  throw new DomainError("OVERFLOW");
}

export function earliestDate(accountingDate: string, earliest: string): void {
  if (accountingDate < earliest)
    throw new TaxSettlementError(TAX_SETTLEMENT_DATE, { earliestDate: earliest });
}

export function planJournal(ctx: TaxActionContext, input: Omit<TaxJournalInput, "draftId">) {
  const draft = { ...input, draftId: ctx.tools.id() };
  return planTaxJournal(ctx.journals, ctx.repo, ctx.company, draft);
}

const groupView = ({ details, ...group }: TaxSettlementGroup): TaxStatementGroupView => ({
  ...group,
  detailCount: details.length,
});

/** The reads a statement is planned from; AI-12's interpretation shares them (D893). */
export interface TaxStatementReading {
  readonly details: readonly TaxDetail[];
  readonly plan: TaxSettlementPlan;
  readonly earlierPeriods: readonly string[];
  readonly legacy: { readonly count: number; readonly netMinor: number };
}

/** R2–R7, R12: the unclaimed details of a tax period grouped and checked, read only. */
export async function readStatement(
  repo: MasterDataRepository,
  company: string,
  settlementAccount: string,
  taxPeriod: string,
): Promise<TaxStatementReading> {
  const details = await repo.taxUnsettledDetails(company, taxPeriod);
  const plan = checkedPlan(details, settlementAccount);
  const earlierPeriods = await repo.taxEarlierUnsettledPeriods(company, taxPeriod);
  const legacy = await repo.taxLegacyDetails(company, taxPeriod);
  return { details, plan, earlierPeriods, legacy };
}

/** R2–R8, R11, R12: settle the unclaimed details of a tax period. */
export async function planStatement(
  ctx: TaxActionContext,
  request: TaxStatementRequest,
): Promise<TaxActionPlan<TaxStatementView>> {
  const { repo, company, state } = ctx;
  const { taxPeriod, accountingDate } = request;
  const settings = requiredSettings(state);
  const taxDate = taxPeriodEnd(taxPeriod);
  earliestDate(accountingDate, taxDate);
  const reading = await readStatement(repo, company.code, settings.settlementAccount, taxPeriod);
  const { details, plan } = reading;
  const eventId = nextEventId(state, "statement");
  const journal =
    details.length === 0
      ? null
      : await planJournal(ctx, {
          eventId,
          accountingDate,
          taxDate,
          memo: statementMemo(taxPeriod),
          lines: plan.lines,
          reverses: null,
          cancel: false,
        });
  const view: TaxStatementView = {
    status: journal ? "ready" : "unchanged",
    taxPeriod,
    accountingDate,
    taxDate,
    groups: plan.groups.map(groupView),
    lines: plan.lines,
    inputMinor: plan.inputMinor,
    outputMinor: plan.outputMinor,
    amountMinor: plan.amountMinor,
    earlierPeriods: reading.earlierPeriods,
    legacy: reading.legacy,
  };
  const insert = (receipt: JournalReceipt, recordedAt: string) =>
    repo.insertTaxStatement({
      company: company.code,
      eventId,
      accountingDate,
      settingsRevision: settings.revision,
      recordedAt,
      taxPeriod,
      amountMinor: plan.amountMinor,
      settlementAccount: settings.settlementAccount,
      journalId: receipt.journalIds[0] ?? null,
      groups: plan.groups,
    });
  return { eventId, view, payload: plan.groups, journal, insert };
}

/** R10: pay part or all of the payable; debit the settlement account, credit the payment account. */
export async function planPayment(
  ctx: TaxActionContext,
  request: TaxPaymentRequest,
): Promise<TaxActionPlan<TaxPaymentView>> {
  const { repo, company, state } = ctx;
  const { accountingDate, amountMinor } = request;
  const settings = requiredSettings(state);
  const payment = { kind: "payment", sequence: state.lastSequence + 1, amountMinor } as const;
  const after = checkedPosition([...positionEvents(state), payment]);
  const lines: TaxJournalLine[] = [
    {
      account: settings.settlementAccount,
      dimensions: {},
      debitMinor: amountMinor,
      creditMinor: 0,
    },
    { account: settings.paymentAccount, dimensions: {}, debitMinor: 0, creditMinor: amountMinor },
  ];
  const eventId = nextEventId(state, "payment");
  const journal = await planJournal(ctx, {
    eventId,
    accountingDate,
    taxDate: accountingDate,
    memo: "Tax payment",
    lines,
    reverses: null,
    cancel: false,
  });
  const view: TaxPaymentView = {
    status: "ready",
    accountingDate,
    amountMinor,
    lines,
    payableMinor: after.payableMinor,
  };
  const insert = (receipt: JournalReceipt, recordedAt: string) =>
    repo.insertTaxPayment({
      company: company.code,
      eventId,
      accountingDate,
      settingsRevision: settings.revision,
      recordedAt,
      amountMinor,
      settlementAccount: settings.settlementAccount,
      journalId: receipt.journalIds[0],
    });
  return { eventId, view, payload: [settings.paymentAccount], journal, insert };
}
