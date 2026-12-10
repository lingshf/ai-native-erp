// AI-29 `dimensionConfig` (D1121) interpretation tests: one row of each kind in company AI, saved
// straight through the repository so a test can also hold rows whose related object is missing
// (the service would refuse them). DEFAULT holds a balance rule whose clearing account is missing.
import type { AccountInput, DimensionConfig } from "@erp/core/domain";
import Database from "better-sqlite3";
import type { aiHttpFixture } from "./ai-http.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;

const SAVED_AT = "2026-01-02T08:00:00.000Z";
const span = { revision: 1, active: true, from: "2026-01-01", to: "2026-12-31" } as const;

const account = (code: string, name: string, purpose: AccountInput["purpose"]): AccountInput => ({
  code,
  name,
  category: "ASSET",
  reportGroup: "otherAssets",
  normalSide: "DEBIT",
  purpose,
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
});
export const dimensionAccounts = {
  general: account("1300", "General asset", "general"),
  clearing: account("1900", "Clearing", "clearing"),
} as const;

const numbered = (count: number) =>
  Array.from({ length: count }, (_, index) => `V${String(index).padStart(2, "0")}`);
const allowed = numbered(25).map((value) => ({ DEPT: value }));
const conditionals = numbered(25).map((value) => ({
  when: { DEPT: value },
  required: ["SITE"],
  fixed: {},
}));
const structure = (code: string) =>
  ({
    ...span,
    kind: "structure",
    code,
    required: ["DEPT"],
    optional: ["SITE"],
    forbidden: [],
    allowed: [],
    fixed: { SITE: "HQ" },
    conditionals: [],
  }) as const;

/** Company AI's rows; `orphan…` rows name a parent dimension or account that does not exist. */
export const dimensionRows = {
  dimension: { ...span, kind: "dimension", code: "DEPT", name: "Department" },
  value: { ...span, kind: "value", dimension: "DEPT", code: "D01", name: "Sales" },
  orphanValue: { ...span, kind: "value", dimension: "GONE", code: "X1", name: "Orphan" },
  structure: { ...structure("1300"), allowed, conditionals },
  orphanStructure: structure("1399"),
  ledgerDefaults: { ...span, kind: "defaults", code: "LEDGER", values: { DEPT: "D01" } },
  accountDefaults: { ...span, kind: "defaults", code: "1300", values: { DEPT: null } },
  orphanDefaults: { ...span, kind: "defaults", code: "1398", values: { DEPT: "D01" } },
  derivation: {
    ...span,
    kind: "derivation",
    code: "R1",
    when: { DEPT: "D01" },
    values: { SITE: "HQ" },
    mode: "fill",
  },
  balance: { ...span, kind: "balance", code: "LEDGER", dimension: "DEPT", account: "1900" },
} as const satisfies Record<string, DimensionConfig>;

/** DEFAULT's balance rule, whose clearing account 1999 does not exist. */
export const orphanBalance = { ...dimensionRows.balance, account: "1999" } as const;

/** Objects the orphan rows point at: saved first so the rows pass the foreign keys, then deleted. */
const doomed = {
  dimension: { company: "AI", code: "GONE" },
  accounts: [
    { company: "AI", input: account("1399", "Gone structure account", "general") },
    { company: "DEFAULT", input: account("1999", "Gone clearing", "clearing") },
  ],
} as const;

/** Deletes the doomed objects on a connection of its own with foreign keys off. */
function deleteDoomed(filename: string) {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = OFF");
    const { dimension, accounts } = doomed;
    db.prepare("DELETE FROM dimensions WHERE company_id=? AND code=?").run(
      dimension.company,
      dimension.code,
    );
    const deleteAccount = db.prepare("DELETE FROM accounts WHERE company_id=? AND code=?");
    for (const { company, input } of accounts) deleteAccount.run(company, input.code);
  } finally {
    db.close();
  }
}

/** Saves the accounts and every row at revision 1, then leaves the orphan rows without targets. */
export async function seedDimensionRows(fixture: Fixture) {
  for (const input of Object.values(dimensionAccounts))
    await fixture.master.saveAccount("AI", input, 0);
  for (const { company, input } of doomed.accounts)
    await fixture.master.saveAccount(company, input, 0);
  const gone = { ...span, kind: "dimension", code: doomed.dimension.code, name: "Gone" } as const;
  await fixture.store.write(async (repo) => {
    await repo.saveDimension(doomed.dimension.company, gone, 0, SAVED_AT);
    for (const row of Object.values(dimensionRows))
      await repo.saveDimension("AI", row, 0, SAVED_AT);
    await repo.saveDimension("DEFAULT", dimensionRows.dimension, 0, SAVED_AT);
    await repo.saveDimension("DEFAULT", orphanBalance, 0, SAVED_AT);
  });
  deleteDoomed(fixture.filename);
}

/** The request scope that names `row` at its saved revision. */
export function dimensionScope(row: DimensionConfig, revision = row.revision) {
  const dimension = row.kind === "value" ? row.dimension : undefined;
  return { kind: "dimensionConfig", configKind: row.kind, code: row.code, dimension, revision };
}

export const dimensionConfigBody = (scope: object, company = "AI") => ({
  company,
  month: "2026-01",
  scope,
  teaching: true,
  language: "zh",
});
