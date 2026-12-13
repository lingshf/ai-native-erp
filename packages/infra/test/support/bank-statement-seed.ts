// FG26 夹具时间与 ID: a deterministic bank ledger. The caller passes the day and the id counter;
// every id is `nextId` or derived from a command key it produced, never `randomUUID` or the clock.
import { createHash } from "node:crypto";
import {
  BankStatementService,
  type BankStatementStore,
  JournalService,
  MasterDataService,
  type MasterDataStore,
} from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import type { BankStatementForm } from "@erp/core/contracts/bank-statement";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { seedTradeTemplate } from "./trade-ledger.ts";

export interface BankSeedOptions {
  /** The `YYYY-MM-DD` every seeded row records as its creation day. */
  readonly today: string;
  /** Returns a fresh UUID v4 on each call. */
  readonly nextId: () => string;
  /** The statements to import, in order; March, then April, of {@link seededStatements} by default. */
  readonly statements?: readonly Omit<BankStatementForm, "bankAccount">[];
}

/** Counter-based UUID v4s: `00000000-0000-4000-8000-000000000001`, then …002, and so on. */
export function idCounter(): () => string {
  let next = 0;
  return () => {
    next += 1;
    return `00000000-0000-4000-8000-${String(next).padStart(12, "0")}`;
  };
}

export const sha256Hex = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

export const bankCsv = (...rows: readonly string[]) =>
  ["date,amount,reference,description,bank_ref", ...rows].join("\n");

/** The DEFAULT company's March and April statements on cash account 1000, opening at nil. */
export const seededStatements = {
  march: {
    number: "2026-03",
    startDate: "2026-03-01",
    endDate: "2026-03-31",
    opening: "0.00",
    closing: "1150.00",
    csv: bankCsv(
      "2026-03-02,1500.00,INV-1001,Customer receipt,BR-0301",
      "2026-03-10,-300.00,PAY-2001,Supplier payment,BR-0302",
      "2026-03-31,-50.00,,Bank fee,BR-0303",
    ),
  },
  april: {
    number: "2026-04",
    startDate: "2026-04-01",
    endDate: "2026-04-30",
    opening: "1150.00",
    closing: "1950.00",
    csv: bankCsv("2026-04-15,800.00,INV-1002,Customer receipt,BR-0401"),
  },
} as const;

const cashAccount = (code: string, name: string, changes: Partial<AccountInput>): AccountInput => ({
  code,
  name,
  category: "ASSET",
  reportGroup: "cash",
  controlModule: null,
  purpose: "general",
  normalSide: "DEBIT",
  contraOf: null,
  active: true,
  manualAllowed: true,
  ...changes,
});

/**
 * The trade template plus what §2's refusals need: an inactive cash account 1003, a clearing cash
 * account 1004, and a JPY
 * company whose currency has no minor unit.
 */
export async function seedBankTemplate(filename: string): Promise<void> {
  await seedTradeTemplate(filename);
  const store = createMasterDataStore({ filename });
  const master = new MasterDataService(store);
  try {
    await master.saveAccount("DEFAULT", cashAccount("1003", "Closed bank", { active: false }), 0);
    const clearing = cashAccount("1004", "Cash in transit", { purpose: "clearing" });
    await master.saveAccount("DEFAULT", clearing, 0);
    await master.createCompany({
      code: "JPY",
      name: "Fictional yen company",
      currency: "JPY",
      scale: 0,
      year: 2026,
      closeMode: "annual",
    });
  } finally {
    await store.close();
  }
}

/** One more eligible cash account in DEFAULT, for a flow that registers its own bank account. */
export async function addCashAccount(filename: string, code: string, name: string) {
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).saveAccount("DEFAULT", cashAccount(code, name, {}), 0);
  } finally {
    await store.close();
  }
}
/** Registers cash account 1000 as a bank account and imports March, then April, through the service. */
export async function seedBankStatements(
  store: MasterDataStore & BankStatementStore,
  options: BankSeedOptions,
) {
  const tools = {
    ...journalTools,
    id: options.nextId,
    now: () => `${options.today}T09:00:00.000Z`,
  };
  const service = new BankStatementService(
    store,
    tools,
    sha256Hex,
    new JournalService(store, tools),
  );
  const registered = await service.register("DEFAULT", {
    commandKey: options.nextId(),
    accountCode: "1000",
    name: "Main current account",
  });
  if (registered.status !== "created") throw new Error(`seed account: ${registered.status}`);
  const bankAccount = registered.account.id;
  const statementIds: string[] = [];
  const statements = options.statements ?? [seededStatements.march, seededStatements.april];
  for (const statement of statements) {
    const form: BankStatementForm = { bankAccount, ...statement };
    const preview = await service.preview("DEFAULT", form);
    if (preview.status !== "ok") throw new Error(`seed preview: ${JSON.stringify(preview.issues)}`);
    const { fingerprint } = preview;
    const confirmed = await service.confirm("DEFAULT", {
      ...form,
      commandKey: options.nextId(),
      fingerprint,
    });
    if (confirmed.status !== "created") throw new Error(`seed confirm: ${confirmed.status}`);
    statementIds.push(confirmed.id);
  }
  return { bankAccount, statementIds };
}
