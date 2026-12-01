import { type Company, DomainError, checkedCode } from "@erp/core/domain";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import {
  type TaxActionContext,
  type TaxActionPlan,
  planPayment,
  planStatement,
  statementPreview,
} from "./tax-settlement-actions.ts";
import { planCancel } from "./tax-settlement-cancel.ts";
import {
  TAX_SETTLEMENT_STALE,
  TaxSettlementError,
  taxShapeError,
} from "./tax-settlement-errors.ts";
import {
  type TaxLedgerState,
  taxLedgerState,
  taxReconciliation,
} from "./tax-settlement-position.ts";
import {
  type TaxConfirmResult,
  type TaxReplay,
  recordedEvent,
  recordsCancel,
  recordsPayment,
  recordsStatement,
  replayedConfirm,
} from "./tax-settlement-replay.ts";
import {
  type TaxCancelRequest,
  type TaxConfirm,
  type TaxPaymentRequest,
  type TaxSettingsRequest,
  type TaxStatementRequest,
  checkedCancelRequest,
  checkedConfirm,
  checkedPaymentRequest,
  checkedSettingsRequest,
  checkedStatementRequest,
} from "./tax-settlement-requests.ts";
import { saveTaxSettings } from "./tax-settlement-settings.ts";
import type { ExecutionLane } from "./use-cases.ts";

// TAX-03 (tax design §4, §6): the monthly tax settlement service behind /tax-settlements.

export const TAX_EVENTS_PAGE_SIZE = 100;

type TaxRequest = { readonly company: string; readonly accountingDate: string };
type TaxPlanner<R, V> = (ctx: TaxActionContext, request: R) => Promise<TaxActionPlan<V>>;

interface TaxAction<R extends TaxRequest, V, P = V> extends TaxReplay<R> {
  readonly check: (request: R) => void;
  readonly plan: TaxPlanner<R, V>;
  /** The previewed view; the confirm path plans only and never computes it. */
  readonly preview: (state: TaxLedgerState, view: V) => P;
}
const sameView = <V>(_state: TaxLedgerState, view: V) => view;

const statement = {
  name: "statement",
  records: recordsStatement,
  check: checkedStatementRequest,
  plan: planStatement,
  preview: statementPreview,
} as const;
const payment = {
  name: "payment",
  records: recordsPayment,
  check: checkedPaymentRequest,
  plan: planPayment,
  preview: sameView,
} as const;
const cancel = {
  name: "cancel",
  records: recordsCancel,
  check: checkedCancelRequest,
  plan: planCancel,
  preview: sameView,
} as const;

/** The request fields a fingerprint covers: everything but the fingerprint and receipt key. */
const requestFields = (request: object) =>
  Object.fromEntries(
    Object.entries(request).filter(([key]) => key !== "fingerprint" && key !== "idempotencyKey"),
  );

async function requiredCompany(repo: MasterDataRepository, code: string): Promise<Company> {
  const company = await repo.company(code);
  if (!company) throw new DomainError("NOT_FOUND");
  return company;
}

export class TaxSettlementService {
  private readonly store: MasterDataStore;
  private readonly journals: JournalService;
  private readonly tools: JournalTools;
  constructor(store: MasterDataStore, journals: JournalService, tools: JournalTools) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
  }

  settings(company: string) {
    return this.read(company, async (repo) => ({
      settings: await repo.taxSettlementSettings(company),
    }));
  }
  saveSettings(request: TaxSettingsRequest) {
    checkedSettingsRequest(request);
    return this.store.write(async (repo) => {
      await requiredCompany(repo, request.company);
      return saveTaxSettings(repo, request, this.tools.now());
    });
  }
  position(company: string) {
    return this.read(company, async (repo) => {
      const { position, effective } = await taxLedgerState(repo, company);
      const lastEvent = effective.at(-1) ?? null;
      return { payableMinor: position.payableMinor, credits: position.credits, lastEvent };
    });
  }
  /** History newest first; `cursor` is the sequence the previous page stopped before. */
  events(company: string, query: { readonly cursor?: string } = {}) {
    if (query.cursor !== undefined && !/^[1-9]\d{0,15}$/u.test(query.cursor))
      taxShapeError("cursor");
    const before = query.cursor === undefined ? null : Number(query.cursor);
    return this.read(company, async (repo) => {
      const page = await repo.taxEventsPage(company, before, TAX_EVENTS_PAGE_SIZE + 1);
      const items = page.slice(0, TAX_EVENTS_PAGE_SIZE);
      const more = page.length > TAX_EVENTS_PAGE_SIZE;
      return { items, nextCursor: more ? String(items.at(-1)?.sequence) : null };
    });
  }
  /** §6: ledger balances against unclaimed details, events and the position (D719). */
  reconciliation(company: string) {
    return this.read(company, (repo) => taxReconciliation(repo, company));
  }

  previewStatement(request: TaxStatementRequest) {
    return this.preview(statement, request);
  }
  confirmStatement(request: TaxConfirm<TaxStatementRequest>) {
    return this.confirm(statement, request);
  }
  previewPayment(request: TaxPaymentRequest) {
    return this.preview(payment, request);
  }
  confirmPayment(request: TaxConfirm<TaxPaymentRequest>) {
    return this.confirm(payment, request);
  }
  previewCancel(request: TaxCancelRequest) {
    return this.preview(cancel, request);
  }
  confirmCancel(request: TaxConfirm<TaxCancelRequest>) {
    return this.confirm(cancel, request);
  }

  private read<T>(company: string, view: (repo: MasterDataRepository) => Promise<T>): Promise<T> {
    checkedCode(company);
    return this.store.read(async (repo) => {
      await requiredCompany(repo, company);
      return view(repo);
    });
  }

  /** The plan and its R8 fingerprint: request, settings revision, last event, ledger setup, payload. */
  private async planned<R extends TaxRequest, V, P>(
    repo: MasterDataRepository,
    action: TaxAction<R, V, P>,
    request: R,
  ) {
    const company = await requiredCompany(repo, request.company);
    const state = await taxLedgerState(repo, request.company);
    const ctx = { repo, company, state, journals: this.journals, tools: this.tools };
    const plan = await action.plan(ctx, request);
    const fingerprint = this.tools.hash([
      "tax-settlement-v1",
      action.name,
      requestFields(request),
      state.settings?.revision ?? 0,
      state.lastSequence,
      await repo.journalConfigurationStamp(request.company),
      plan.payload,
    ]);
    return { plan, fingerprint, state };
  }

  private preview<R extends TaxRequest, V, P>(action: TaxAction<R, V, P>, request: R) {
    action.check(request);
    return this.store.read(async (repo) => {
      const { plan, fingerprint, state } = await this.planned(repo, action, request);
      return { ...action.preview(state, plan.view), fingerprint };
    });
  }

  private confirm<R extends TaxRequest, V, P>(
    action: TaxAction<R, V, P>,
    request: TaxConfirm<R>,
  ): Promise<TaxConfirmResult> {
    action.check(request);
    checkedConfirm(request);
    return this.store.write(async (repo) => {
      const replay = await replayedConfirm(repo, action, request);
      if (replay) return replay;
      await requiredCompany(repo, request.company);
      const { plan, fingerprint } = await this.planned(repo, action, request).catch(staleRejection);
      if (fingerprint !== request.fingerprint) throw new TaxSettlementError(TAX_SETTLEMENT_STALE);
      if (!plan.journal) return { status: "unchanged", event: null };
      const posted = { ...plan.journal, fingerprint };
      const receipt = await this.journals.commit(repo, posted, request.idempotencyKey);
      await plan.insert(receipt, receipt.postedAt);
      return {
        status: "recorded",
        event: await recordedEvent(repo, request.company, plan.eventId),
      };
    });
  }
}

/**
 * R8: planning succeeded when the fingerprint was previewed, so a rule rejection now means the
 * state moved on: the confirm is stale. A fresh preview reports the rule itself.
 */
function staleRejection(error: unknown): never {
  if (error instanceof DomainError) throw new TaxSettlementError(TAX_SETTLEMENT_STALE);
  throw error;
}

export const taxSettlementLanes = {
  settings: "light",
  position: "light",
  events: "light",
  saveSettings: "write",
  confirmStatement: "write",
  confirmPayment: "write",
  confirmCancel: "write",
  previewStatement: "heavy",
  previewPayment: "heavy",
  previewCancel: "heavy",
  reconciliation: "heavy",
} as const satisfies Record<string, ExecutionLane>;

export type TaxSettlementApi = Pick<TaxSettlementService, keyof typeof taxSettlementLanes>;
