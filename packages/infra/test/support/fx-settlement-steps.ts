// FX-06: the settlement ledger behind the foreign settlement and action tests — the FX-05 template
// plus the fictional gain and loss accounts 6511–6622, a USD cash account 1010 and a JPY one 1020,
// settings versions, foreign settlements and actions confirmed at the previewed rate, the U fixture
// and side-table reads (fx-settlement-reads.ts).
import { randomUUID } from "node:crypto";
import { FxService, MasterDataService, TradeMasterService } from "@erp/core/application";
import type {
  TradeActionCommand,
  TradeActionPreview,
  TradeSettlementCommand,
  TradeSide,
  TradeWrite,
} from "@erp/core/domain";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { reconciliationCheckpoints } from "./fx-reconciliation-checkpoints.ts";
import { fxSettlementReads, fxUnrealizedFixture } from "./fx-settlement-reads.ts";
import { company, fxSteps, seedFxTradeTemplate } from "./fx-trade-fixture.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";
import { configBase } from "./trade-ledger.ts";

/** Settings version 1 and the example 7b version 2 (fx design §6.6; account codes fictional). */
export const policies = {
  1: { realizedGain: "6511", realizedLoss: "6521", unrealizedGain: "6611", unrealizedLoss: "6621" },
  2: { realizedGain: "6512", realizedLoss: "6522", unrealizedGain: "6612", unrealizedLoss: "6622" },
} as const;
const cashAccounts = [
  ["1010", "USD"],
  ["1020", "JPY"],
] as const;

/** The FX-05 template plus the settings accounts and the unused USD and JPY cash accounts. */
export async function seedFxSettlementTemplate(filename: string): Promise<void> {
  await seedFxTradeTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const master = new MasterDataService(store);
    const revenue = await master.account(company, "4000");
    const expense = await master.account(company, "5000");
    for (const policy of Object.values(policies))
      for (const [key, code] of Object.entries(policy)) {
        const template = key.endsWith("Gain") ? revenue : expense;
        await master.saveAccount(company, { ...template, code, name: `FX ${key} ${code}` }, 0);
      }
    const cash = await master.account(company, "1000");
    for (const [code, currency] of cashAccounts) {
      await master.saveAccount(company, { ...cash, code, name: `${currency} cash` }, 0);
      await new FxService(store).registerAccountCurrency(company, { account: code, currency });
    }
  } finally {
    await store.close();
  }
}

const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
const confirmRate = (fx: { rate?: { validFrom: string; version: number } } | undefined) =>
  fx?.rate && { rate: { validFrom: fx.rate.validFrom, version: fx.rate.version } };
export type Paid = [itemId: string, gross: number, takeDiscount?: boolean];

/**
 * Settings, foreign settlements and actions, the U fixture and side-table reads on the ledger. With
 * `checkpoints`, every confirmed settlement, action and U fixture then checks reconciliation
 * (acceptance 10).
 */
export function fxSettlementSteps(env: InventoryTestLedger, { checkpoints = false } = {}) {
  const steps = fxSteps(env);
  const checkpoint = reconciliationCheckpoints(env);
  const checked =
    <A extends unknown[], R>(step: (...args: A) => Promise<R>) =>
    async (...args: A) => {
      const result = await step(...args);
      if (checkpoints) await checkpoint.check();
      return result;
    };
  const { unrealized } = fxUnrealizedFixture(env);
  const confirming = fxConfirmSteps(env);
  const act = checked(confirming.act);
  return {
    ...steps,
    unrealized: checked(async (...args: Parameters<typeof unrealized>) => {
      const { controlAccount, signed } = await unrealized(...args);
      checkpoint.addFixture(controlAccount, signed);
    }),
    ...fxSettlementReads(env),
    ...fxSettingsSteps(env),
    settlementCommand: confirming.settlementCommand,
    settle: checked(confirming.settle),
    act,
    ...fxActionSteps(env, act),
  };
}

/** Settings versions, profile and terms revisions and USD rates. */
function fxSettingsSteps(env: InventoryTestLedger) {
  const saveSettings = (version: 1 | 2, effectiveFrom: string) =>
    new FxService(env.store).saveSettings(company, { ...policies[version], effectiveFrom });
  async function revise(kind: "tradeProfile" | "tradeTerms", code: string, changes: object) {
    const trade = new TradeMasterService(env.store);
    const record = await trade.get(company, kind, code);
    if (record.kind !== kind) throw new Error(`Missing ${code}`);
    const data = { ...record.data, ...changes };
    await trade.save({
      ...configBase,
      kind,
      code,
      expectedRevision: record.revision,
      data,
    } as TradeWrite);
  }
  return {
    saveSettings,
    /** A new revision of profile `code` paying from `cashAccount`. */
    useCash: (code: "PAY" | "REC", cashAccount: string) =>
      revise("tradeProfile", code, { cashAccount }),
    /** A new revision of terms N30 with `discountPercent`. */
    discountTerms: (discountPercent: string) => revise("tradeTerms", "N30", { discountPercent }),
    rate: (validFrom: string, value: string) =>
      fxSteps(env).addRate({ type: "spot", currency: "USD", validFrom, rate: value, factor: 1 }),
  };
}

/** Settlement commands, and settlements and actions confirmed at the previewed rate. */
function fxConfirmSteps(env: InventoryTestLedger) {
  const { ledger } = env;
  const { current } = fxSteps(env);
  /** The settlement command paying `picks` from `party` in `currency` on `day`. */
  async function settlementCommand(
    side: TradeSide,
    party: string,
    currency: string,
    day: string,
    picks: Paid[],
  ) {
    const items = [];
    for (const [itemId, gross, takeDiscount = false] of picks)
      items.push({ itemId, revision: (await current(itemId)).revision, gross, takeDiscount });
    return {
      company,
      paymentId: randomUUID(),
      side,
      party,
      currency,
      ...dated(day),
      items,
    } as TradeSettlementCommand;
  }
  async function settle(...args: Parameters<typeof settlementCommand>) {
    const command = await settlementCommand(...args);
    const preview = await ledger.service.previewSettlement(command);
    const receipt = await ledger.service.confirmSettlement({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
      ...confirmRate(preview.fx),
    });
    return { command, preview, receipt, entry: receipt.journalIds[0] as string };
  }
  /** Previews and confirms `command`, passing the preview's rate when it has one (an advance). */
  async function act(command: TradeActionCommand) {
    const preview: TradeActionPreview = await ledger.service.previewAction(command);
    const fx =
      preview.fx && "grossAccMinor" in preview.fx && !("netAccMinor" in preview.fx)
        ? preview.fx
        : undefined;
    const receipt = await ledger.service.confirmAction({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
      ...confirmRate(fx),
    });
    return { preview, receipt, entry: receipt.journalIds[0] as string };
  }
  return { settlementCommand, settle, act };
}

/** Advance, apply, cancel and reverse commands at the items' current revisions. */
function fxActionSteps(env: InventoryTestLedger, act: ReturnType<typeof fxConfirmSteps>["act"]) {
  const { current } = fxSteps(env);
  const header = (day: string) => ({ company, actionId: randomUUID(), ...dated(day) });
  const revision = async (itemId: string) => (await current(itemId)).revision;
  return {
    advance: (side: TradeSide, party: string, currency: string, gross: number, day: string) =>
      act({ ...header(day), kind: "advance", side, party, currency, gross, dimensions: {} }),
    apply: async (sourceId: string, targetId: string, gross: number, day: string) =>
      act({
        ...header(day),
        kind: "apply",
        sourceId,
        sourceRevision: await revision(sourceId),
        targetId,
        targetRevision: await revision(targetId),
        gross,
      }),
    cancel: async (itemId: string, day: string) =>
      act({
        ...header(day),
        kind: "cancel",
        itemId,
        revision: await revision(itemId),
        relatedRevision: null,
        reason: "Fictional cancellation",
      }),
    reverse: async (settlementId: string, itemIds: string[], day: string) => {
      const items = [];
      for (const itemId of itemIds) items.push({ itemId, revision: await revision(itemId) });
      return act({
        ...header(day),
        kind: "reverse",
        settlementId,
        items,
        reason: "Fictional reversal",
      });
    },
  };
}
