import { checkedMinor, formatMinor, type TaxSettlementGroup } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { readStatement } from "../tax-settlement-actions.ts";
import {
  requiredSettings,
  statementOutcome,
  taxLedgerState,
  type TaxLedgerState,
} from "../tax-settlement-position.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";

/** At most this many earlier unsettled tax periods are listed; `total` counts them all. */
export const EARLIER_PERIODS_SENT = 12;
/** Over this many tax accounts the scope is `invalid` (D894). */
export const TAX_STATEMENT_MAX_ACCOUNTS = 50;

/**
 * AI-12 `taxStatement` (AI epic §2.1, D893): the only keys sent for this scope. The month is the
 * tax period; amounts are decimal strings at the company scale as the statement preview with the
 * period end as accounting date computes them. Never a fingerprint, journal line, dimension,
 * event id, invoice or party.
 */
export interface TaxStatementContext {
  readonly scope: "taxStatement";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  /** Settled when the tax period has a statement that is not cancelled. */
  readonly status: "unsettled" | "settled";
  readonly currency: string;
  readonly outputTax: string;
  readonly inputTax: string;
  /** Output − input; negative is a carry-forward credit. */
  readonly amount: string;
  readonly creditOffset: string;
  readonly payableAfter: string;
  readonly groups: readonly {
    readonly account: string;
    readonly name: string;
    readonly net: string;
    readonly detailCount: number;
  }[];
  readonly earlierPeriods: { readonly first: readonly string[]; readonly total: number };
  readonly legacy: { readonly count: number; readonly net: string };
  readonly position: {
    readonly payable: string;
    readonly creditBatches: number;
    readonly creditTotal: string;
  };
  readonly previousStatement: { readonly taxPeriod: string; readonly amount: string } | null;
}

type Money = (minor: number) => string;

/** The plan's (account, dimensions) groups merged per account, in account order. */
async function accountGroups(
  repo: MasterDataRepository,
  company: string,
  groups: readonly TaxSettlementGroup[],
  money: Money,
) {
  const totals = new Map<string, { net: bigint; detailCount: number }>();
  for (const group of groups) {
    const total = totals.get(group.account) ?? { net: 0n, detailCount: 0 };
    total.net += BigInt(group.netMinor);
    total.detailCount += group.details.length;
    totals.set(group.account, total);
  }
  // Over the limit the context is `invalid` and never sent, so its names are not read.
  const codes = [...totals.keys()];
  const names = new Map(
    codes.length > TAX_STATEMENT_MAX_ACCOUNTS
      ? []
      : (await repo.accountsByCodes(company, codes)).map((account) => [account.code, account.name]),
  );
  return [...totals.entries()].map(([account, { net, detailCount }]) => ({
    account,
    name: names.get(account) ?? "",
    net: money(checkedMinor(net, 0)),
    detailCount,
  }));
}

function positionView({ position }: TaxLedgerState, money: Money) {
  const credit = position.credits.reduce((sum, batch) => sum + batch.remainingMinor, 0);
  return {
    payable: money(position.payableMinor),
    creditBatches: position.credits.length,
    creditTotal: money(credit),
  };
}

/** The last effective statement of a tax period before `month`, or null. */
function previousStatement(state: TaxLedgerState, month: string, money: Money) {
  const earlier = state.effective.filter(
    (event) => event.kind === "statement" && (event.taxPeriod ?? "") < month,
  );
  const last = earlier.at(-1);
  return last ? { taxPeriod: last.taxPeriod ?? "", amount: money(last.amountMinor) } : null;
}

/** Missing tax settings fail with the statement preview's error code. */
export async function readTaxStatementContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<TaxStatementContext> {
  const owner = required(await repo.company(input.company));
  const money: Money = (minor) => formatMinor(minor, owner.scale);
  const state = await taxLedgerState(repo, owner.code);
  const { settlementAccount } = requiredSettings(state);
  const { plan, earlierPeriods, legacy } = await readStatement(
    repo,
    owner.code,
    settlementAccount,
    input.month,
  );
  const outcome = statementOutcome(state, input.month, plan.amountMinor);
  const settled = state.effective.some(
    (event) => event.kind === "statement" && event.taxPeriod === input.month,
  );
  return {
    scope: "taxStatement",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    status: settled ? "settled" : "unsettled",
    currency: owner.currency,
    outputTax: money(plan.outputMinor),
    inputTax: money(plan.inputMinor),
    amount: money(plan.amountMinor),
    creditOffset: money(outcome.creditOffsetMinor),
    payableAfter: money(outcome.payableAfterMinor),
    groups: await accountGroups(repo, owner.code, plan.groups, money),
    earlierPeriods: {
      first: earlierPeriods.slice(0, EARLIER_PERIODS_SENT),
      total: earlierPeriods.length,
    },
    legacy: { count: legacy.count, net: money(legacy.netMinor) },
    position: positionView(state, money),
    previousStatement: previousStatement(state, input.month, money),
  };
}
