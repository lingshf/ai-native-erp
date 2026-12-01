import {
  type Account,
  DomainError,
  type Page,
  type TradeAccountRole,
  type TradeConfig,
  assertTradeAccount,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import { TaxSettlementError } from "./tax-settlement-errors.ts";
import { positionIsZero, taxLedgerState } from "./tax-settlement-position.ts";
import type { TaxSettingsRequest } from "./tax-settlement-requests.ts";
import type { TaxSettlementSettings } from "./tax-settlement-repository.ts";

// TAX-03 (tax design §4 R5): saving the settlement and payment accounts of a company.

const taxCodePageSize = 500;

function fitsRole(account: Account | null, role: TradeAccountRole): boolean {
  try {
    assertTradeAccount(account, role);
    return true;
  } catch (error) {
    if (error instanceof DomainError) return false;
    throw error;
  }
}

/** The input and output accounts of every current tax code; a settlement account must differ. */
async function taxCodeAccounts(repo: MasterDataRepository, company: string): Promise<Set<string>> {
  const accounts = new Set<string>();
  let cursor: string | undefined;
  do {
    const page: Page<TradeConfig> = await repo.tradePage(company, "taxCode", {
      limit: taxCodePageSize,
      cursor,
    });
    for (const config of page.items) {
      if (config.kind !== "taxCode") continue;
      for (const account of [config.data.inputAccount, config.data.outputAccount])
        if (account) accounts.add(account);
    }
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return accounts;
}

async function checkedAccounts(repo: MasterDataRepository, request: TaxSettingsRequest) {
  const { company, settlementAccount, paymentAccount } = request;
  const settlement = await repo.account(company, settlementAccount);
  const taxAccounts = await taxCodeAccounts(repo, company);
  if (!fitsRole(settlement, "outputAccount") || taxAccounts.has(settlementAccount))
    throw new TaxSettlementError("TAX_SETTLEMENT_ACCOUNT_INVALID", {}, "settlementAccount");
  if (!fitsRole(await repo.account(company, paymentAccount), "cashAccount"))
    throw new TaxSettlementError("TAX_SETTLEMENT_ACCOUNT_INVALID", {}, "paymentAccount");
}

/** R5: the accounts change only while the position is zero; the new revision starts a boundary. */
export async function saveTaxSettings(
  repo: MasterDataRepository,
  request: TaxSettingsRequest,
  recordedAt: string,
): Promise<TaxSettlementSettings> {
  await checkedAccounts(repo, request);
  const state = await taxLedgerState(repo, request.company);
  const current = state.settings;
  if (
    current?.settlementAccount === request.settlementAccount &&
    current.paymentAccount === request.paymentAccount
  )
    return current;
  if (!positionIsZero(state.position))
    throw new TaxSettlementError("TAX_SETTLEMENT_SETTINGS_LOCKED");
  return repo.insertTaxSettings({ ...request, recordedAt });
}
