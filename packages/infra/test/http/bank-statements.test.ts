// FG26-A (D1177, D1178) AC2 and AC3 over the HTTP API: §2 bank account
// registration, §4 import checks, idempotent confirm, void, and the 1 MiB request limit.
import Database from "better-sqlite3";
import { errorSchema } from "@erp/core/contracts";
import type { BankStatementForm, BankStatementPreview } from "@erp/core/contracts/bank-statement";
import { BankStatementService, JournalService } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { journalTools } from "../../src/storage/journals.ts";
import {
  bankCsv,
  idCounter,
  seedBankStatements,
  seedBankTemplate,
  seededStatements,
  sha256Hex,
} from "../support/bank-statement-seed.ts";
import { type Call, expectFxError, overApi, overServices } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fg26a-http", seedBankTemplate);
/** The bank routes over an in-process service; two tests keep {@link overApi}'s worker wiring. */
const overBank = (requests: (call: Call) => Promise<void>) => {
  const journals = new JournalService(env.store, journalTools);
  const bankStatement = new BankStatementService(env.store, journalTools, sha256Hex, journals);
  return overServices({ bankStatement }, requests);
};
const nextKey = idCounter();
const companyUrl = (company: string) => `/api/v1/companies/${company}`;
const statementsUrl = `${companyUrl("DEFAULT")}/bank-statements`;
const { march, april } = seededStatements;

function bankApi(call: Call) {
  const register = (
    accountCode: string,
    name = "Main",
    commandKey = nextKey(),
    company = "DEFAULT",
  ) => call("POST", `${companyUrl(company)}/bank-accounts`, { commandKey, accountCode, name });
  const preview = async (form: BankStatementForm) => {
    const reply = await call("POST", `${statementsUrl}/preview`, form);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body as BankStatementPreview;
  };
  /** Confirms `form` with its own preview's fingerprint unless one is given. */
  const confirm = async (form: BankStatementForm, commandKey = nextKey(), fingerprint?: string) => {
    const previewed = fingerprint ?? (await preview(form));
    const print = typeof previewed === "string" ? previewed : fingerprintOf(previewed);
    return call("POST", statementsUrl, { ...form, commandKey, fingerprint: print });
  };
  const voidStatement = (id: string) => call("POST", `${statementsUrl}/${id}/void`, {});
  return { register, preview, confirm, voidStatement };
}
const fingerprintOf = (preview: BankStatementPreview) =>
  preview.status === "ok" ? preview.fingerprint : "0".repeat(64);

/** Registers 1000 and returns the March form on it. */
async function registered(call: Call) {
  const created = await bankApi(call).register("1000");
  expect(created.status, JSON.stringify(created.body)).toBe(201);
  const bankAccount = (created.body as { id: string }).id;
  return {
    bankAccount,
    marchForm: { bankAccount, ...march },
    aprilForm: { bankAccount, ...april },
  };
}
const idOf = (reply: { body: unknown }) => (reply.body as { id: string }).id;

describe("FG26-A bank account registration (AC3)", () => {
  it("registers once per command key and refuses a second bank account on the same ledger account", async () => {
    await overBank(async (call) => {
      const api = bankApi(call);
      const key = nextKey();
      const created = await api.register("1000", "Main", key);
      expect(created.status).toBe(201);
      const again = await api.register("1000", "Main", key);
      expect(again).toEqual({ status: 200, body: created.body });
      expectFxError(await api.register("1000", "Other", key), 409, { reason: "command_reused" });
      expectFxError(await api.register("1000"), 409, { reason: "account_taken" });
      const list = await call("GET", `${companyUrl("DEFAULT")}/bank-accounts`);
      expect(list.body).toEqual({ items: [created.body] });
    });
  });

  it("refuses each ineligible ledger account with its §2 reason", async () => {
    const refusals = [
      ["DEFAULT", "1200", "account_not_cash"],
      ["DEFAULT", "9999", "account_not_cash"],
      ["DEFAULT", "1003", "account_inactive"],
      ["DEFAULT", "1004", "account_purpose"],
      ["JPY", "1000", "currency_scale"],
    ] as const;
    await overBank(async (call) => {
      for (const [company, accountCode, reason] of refusals) {
        const refused = await bankApi(call).register(accountCode, "Main", nextKey(), company);
        expectFxError(refused, 400, { reason });
      }
    });
  });
});

describe("FG26-A statement import (AC2)", () => {
  it("imports a statement, replays its command key and lists it", async () => {
    await overApi(env, async (call) => {
      const api = bankApi(call);
      const { bankAccount, marchForm } = await registered(call);
      const key = nextKey();
      const created = await api.confirm(marchForm, key);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      expect(await api.confirm(marchForm, key)).toEqual({ status: 200, body: created.body });
      const other = { ...marchForm, number: "2026-03-B" };
      expectFxError(await api.confirm(other, key), 409, { reason: "command_reused" });
      const list = await call("GET", `${statementsUrl}?bankAccount=${bankAccount}`);
      expect(list.body).toMatchObject({ items: [{ id: idOf(created), status: "open" }] });
      const detail = await call("GET", `${statementsUrl}/${idOf(created)}?page=9`);
      expect(detail.body).toMatchObject({
        page: 1,
        pageCount: 1,
        lineCount: 3,
        closing: "1150.00",
      });
    });
  });

  it("refuses an unbalanced file and a first opening that is not the ledger balance", async () => {
    await overBank(async (call) => {
      const api = bankApi(call);
      const { marchForm } = await registered(call);
      const unbalanced = { ...marchForm, closing: "1150.01" };
      expectFxError(await api.confirm(unbalanced), 400, {
        reason: "balance_mismatch",
        field: "closing",
      });
      const opening = { ...marchForm, opening: "10.00", closing: "1160.00" };
      expectFxError(await api.confirm(opening), 400, {
        reason: "opening_mismatch",
        field: "opening",
      });
    });
  });

  it("checks the next statement's opening, dates, file, bank references and number", async () => {
    await overBank(async (call) => {
      const api = bankApi(call);
      const { marchForm, aprilForm } = await registered(call);
      expect((await api.confirm(marchForm)).status).toBe(201);
      const cases: [Partial<BankStatementForm>, Record<string, string>][] = [
        [
          { opening: "1000.00", closing: "1800.00" },
          { reason: "opening_mismatch", field: "opening" },
        ],
        [{ startDate: "2026-04-02" }, { reason: "statement_gap", field: "startDate" }],
        [{ startDate: "2026-03-31" }, { reason: "statement_overlap", field: "startDate" }],
        [{ number: march.number }, { reason: "duplicate_number", field: "number" }],
        [
          { csv: bankCsv("2026-04-15,800.00,INV-1002,Customer receipt,BR-0301") },
          { reason: "duplicate_bank_ref", line: "1" },
        ],
      ];
      for (const [change, params] of cases)
        expectFxError(await api.confirm({ ...aprilForm, ...change }), 400, params);
      const sameFile = await api.preview({ ...aprilForm, csv: march.csv });
      expect(sameFile.status === "invalid" ? sameFile.issues : []).toContainEqual({
        code: "duplicate_file",
        field: "csv",
      });
    });
  });

  it("refuses a confirm that is not its preview as stale, and a raw request over 1 MiB", async () => {
    await overBank(async (call) => {
      const api = bankApi(call);
      const { marchForm } = await registered(call);
      expectFxError(await api.confirm(marchForm, nextKey(), "0".repeat(64)), 409, {
        reason: "stale",
      });
      const huge = { ...marchForm, csv: "x".repeat(1024 * 1024) };
      const refused = await call("POST", `${statementsUrl}/preview`, huge);
      expect(refused.status).toBe(413);
      expect(errorSchema.parse(refused.body).code).toBe("PAYLOAD_TOO_LARGE");
    });
  });
});
describe("FG26-A void (AC2)", () => {
  async function seeded() {
    return seedBankStatements(env.store, { today: "2026-05-01", nextId: idCounter() });
  }

  it("voids only the latest statement, and a replay still answers with the voided one", async () => {
    const { bankAccount, statementIds } = await seeded();
    const [marchId = "", aprilId = ""] = statementIds;
    await overBank(async (call) => {
      const api = bankApi(call);
      expectFxError(await api.voidStatement(marchId), 409, { reason: "void_blocked" });
      const voided = await api.voidStatement(aprilId);
      expect(voided.body).toMatchObject({ id: aprilId, status: "voided" });
      expectFxError(await api.voidStatement(aprilId), 409, { reason: "void_blocked" });
      const aprilForm = { bankAccount, ...april };
      expectFxError(await api.confirm(aprilForm), 400, {
        reason: "duplicate_number",
        field: "number",
      });
      const reimported = await api.confirm({ ...aprilForm, number: "2026-04-R" });
      expect(reimported.status, JSON.stringify(reimported.body)).toBe(201);
    });
  });

  it("replays a command key after its statement was voided", async () => {
    await overBank(async (call) => {
      const api = bankApi(call);
      const { marchForm } = await registered(call);
      const key = nextKey();
      const created = await api.confirm(marchForm, key);
      expect((await api.voidStatement(idOf(created))).status).toBe(200);
      expect(await api.confirm(marchForm, key)).toEqual({ status: 200, body: created.body });
    });
  });

  it("refuses to void a statement with a live match or one already completed", async () => {
    const { statementIds } = await seeded();
    const [, aprilId = ""] = statementIds;
    const db = new Database(env.ledger.filename);
    try {
      db.prepare(
        "INSERT INTO bank_matches VALUES('DEFAULT',?,?,1,NULL,NULL,'manual',NULL,0,0,'LOCAL','t')",
      ).run("m".repeat(36), aprilId);
    } finally {
      db.close();
    }
    await overApi(env, async (call) => {
      expectFxError(await bankApi(call).voidStatement(aprilId), 409, { reason: "void_blocked" });
    });
  });

  it("refuses to void a completed statement", async () => {
    const { statementIds } = await seeded();
    const [, aprilId = ""] = statementIds;
    const db = new Database(env.ledger.filename);
    try {
      db.prepare(
        "INSERT INTO bank_statement_events VALUES('DEFAULT',?,1,'completed',195000,0,0,NULL,'t')",
      ).run(aprilId);
    } finally {
      db.close();
    }
    await overBank(async (call) => {
      const refused = await bankApi(call).voidStatement(aprilId);
      expectFxError(refused, 409, { reason: "statement_completed" });
    });
  });
});
