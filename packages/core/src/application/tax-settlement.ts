import { type Company, DomainError, checkedCode, journalError } from "@erp/core/domain";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository, MasterDataStore } from "./master-data.ts";
import {
  type TaxActionContext,
  type TaxActionPlan,
  planPayment,
  planStatement,
} from "./tax-settlement-actions.ts";
import { planCancel } from "./tax-settlement-cancel.ts";
import {
  TAX_SETTLEMENT_STALE,
  TaxSettlementError,
  taxShapeError,
} from "./tax-settlement-errors.ts";
import {
  type TaxEventView,
  type TaxLedgerState,
  taxLedgerState,
  taxReconciliation,
} from "./tax-settlement-position.ts";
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

export interface TaxConfirmResult {
  readonly status: "recorded" | "unchanged";
  readonly event: TaxEventView | null;
}

type TaxPlanner<R, V> = (ctx: TaxActionContext, request: R) => Promise<TaxActionPlan<V>>;

interface TaxAction<R, V> {
  readonly name: "statement" | "payment" | "cancel";
  /** The event id prefix of the action, used to match idempotent replays. */
  readonly prefix: "TS" | "TP" | "TC";
  readonly check: (request: R) => void;
  readonly plan: TaxPlanner<R, V>;
}

const statement = {
  name: "statement",
  prefix: "TS",
  check: checkedStatementRequest,
  plan: planStatement,
} as const;
const payment = {
  name: "payment",
  prefix: "TP",
  check: checkedPaymentRequest,
  plan: planPayment,
} as const;
const cancel = {
  name: "cancel",
  prefix: "TC",
  check: checkedCancelRequest,
  plan: planCancel,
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
    return this.ledger(company, ({ settings }) => ({ settings }));
  }
  saveSettings(request: TaxSettingsRequest) {
    checkedSettingsRequest(request);
    return this.store.write(async (repo) => {
      await requiredCompany(repo, request.company);
      return saveTaxSettings(repo, request, this.tools.now());
    });
  }
  position(company: string) {
    return this.ledger(company, ({ position, effective }) => ({
      payableMinor: position.payableMinor,
      credits: position.credits,
      lastEvent: effective.at(-1) ?? null,
    }));
  }
  /** History newest first; `cursor` is the sequence the previous page stopped before. */
  events(company: string, query: { readonly cursor?: string } = {}) {
    if (query.cursor !== undefined && !/^[1-9]\d{0,15}$/u.test(query.cursor))
      taxShapeError("cursor");
    const before = query.cursor === undefined ? Number.POSITIVE_INFINITY : Number(query.cursor);
    return this.ledger(company, ({ events }) => {
      const older = events.filter((event) => event.sequence < before).reverse();
      const items = older.slice(0, TAX_EVENTS_PAGE_SIZE);
      const more = older.length > TAX_EVENTS_PAGE_SIZE;
      return { items, nextCursor: more ? String(items.at(-1)?.sequence) : null };
    });
  }
  /** §6: ledger balances against unclaimed details, events and the position (D719). */
  reconciliation(company: string) {
    checkedCode(company);
    return this.store.read(async (repo) => {
      await requiredCompany(repo, company);
      return taxReconciliation(repo, company);
    });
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

  private ledger<T>(company: string, view: (state: TaxLedgerState) => T): Promise<T> {
    checkedCode(company);
    return this.store.read(async (repo) => {
      await requiredCompany(repo, company);
      return view(await taxLedgerState(repo, company));
    });
  }

  /** The plan and its R8 fingerprint: request, settings revision, last event, ledger setup, payload. */
  private async planned<R extends { readonly company: string }, V>(
    repo: MasterDataRepository,
    action: TaxAction<R, V>,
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
    return { plan, fingerprint };
  }

  private preview<R extends { readonly company: string }, V>(action: TaxAction<R, V>, request: R) {
    action.check(request);
    return this.store.read(async (repo) => {
      const { plan, fingerprint } = await this.planned(repo, action, request);
      return { ...plan.view, fingerprint };
    });
  }

  private confirm<R extends { readonly company: string }, V>(
    action: TaxAction<R, V>,
    request: TaxConfirm<R>,
  ): Promise<TaxConfirmResult> {
    action.check(request);
    checkedConfirm(request);
    return this.store.write(async (repo) => {
      const replay = await this.replayed(repo, action, request);
      if (replay) return replay;
      const { plan, fingerprint } = await this.planned(repo, action, request);
      if (fingerprint !== request.fingerprint) throw new TaxSettlementError(TAX_SETTLEMENT_STALE);
      if (!plan.journal) return { status: "unchanged", event: null };
      const posted = { ...plan.journal, fingerprint };
      const receipt = await this.journals.commit(repo, posted, request.idempotencyKey);
      await plan.insert(receipt, receipt.postedAt);
      return { status: "recorded", event: await eventView(repo, request.company, plan.eventId) };
    });
  }

  /** A repeated idempotency key returns the original event; another request under it is rejected. */
  private async replayed<R extends { readonly company: string }, V>(
    repo: MasterDataRepository,
    action: TaxAction<R, V>,
    request: TaxConfirm<R>,
  ): Promise<TaxConfirmResult | null> {
    const receipt = await repo.journalReceipt(request.company, request.idempotencyKey);
    if (!receipt) return null;
    if (
      receipt.module !== "TAX" ||
      !receipt.sourceRef.startsWith(`TAX:${action.prefix}-`) ||
      receipt.fingerprint !== request.fingerprint
    )
      journalError("idempotencyKey", "source", true);
    const eventId = receipt.sourceRef.slice("TAX:".length);
    return { status: "recorded", event: await eventView(repo, request.company, eventId) };
  }
}

async function eventView(repo: MasterDataRepository, company: string, eventId: string) {
  const state = await taxLedgerState(repo, company);
  return state.events.find((event) => event.eventId === eventId) ?? null;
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
