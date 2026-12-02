// FX-02 acceptance 8 (FX-AC-18): one success per FX endpoint, each response parsed by its contract.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import {
  type ContractSchema,
  errorSchema,
  fxAccountCurrencyPageSchema,
  fxAccountCurrencySchema,
  fxCurrencyPageSchema,
  fxCurrencySchema,
  fxRatePageSchema,
  fxRateSchema,
  fxSettingsPageSchema,
  fxSettingsSchema,
} from "@erp/core/contracts";
import { openApiDocument } from "@erp/core/contracts/openapi";
import { MasterDataService, type MasterDataStore } from "@erp/core/application";
import { accountsByUse, fxSettingsInput } from "../support/fx-fixture.ts";
import { fxApi, fxHttpTemplate, seedLongLists } from "../support/fx-http.ts";

const otherRoot = "/api/v1/companies/JP";
const createOtherCompany = (store: MasterDataStore) =>
  new MasterDataService(store).createCompany({
    code: "JP",
    name: "Fictional JP",
    currency: "JPY",
    scale: 0,
    year: 2026,
    closeMode: "annual",
  });

let template: string, cleanup: () => Promise<void>;
beforeAll(async () => {
  ({ template, cleanup } = await fxHttpTemplate());
});
afterAll(() => cleanup?.());

/** Asserts the status and returns the body parsed by the endpoint's contract. */
function ok<T>(
  response: { status: number; body: unknown },
  status: number,
  schema: ContractSchema<T>,
) {
  expect(response.status, JSON.stringify(response.body)).toBe(status);
  return schema.parse(response.body);
}
const usd = { code: "USD", scale: 2 };
type Call = Awaited<ReturnType<typeof fxApi>>["call"];

/** Follows `nextCursor` from the first page; returns every item and each page's size. */
async function everyPage<T>(
  call: Call,
  path: string,
  schema: ContractSchema<{ items: readonly T[]; nextCursor: string | null }>,
) {
  const items: T[] = [];
  const sizes: number[] = [];
  let cursor: string | null = null;
  do {
    const query: string = cursor ? `&cursor=${cursor}` : "";
    const page = ok(await call("GET", `${path}?limit=500${query}`), 200, schema);
    items.push(...page.items);
    sizes.push(page.items.length);
    cursor = page.nextCursor;
  } while (cursor);
  return { items, sizes };
}
const usdRate = { type: "spot", currency: "USD", validFrom: "2026-07-01", rate: "0.9", factor: 1 };
const codesFrom = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) => String(start + index));

/** Copies a DEFAULT non-control account as each of `codes` in `company`, tied to USD, in storage. */
function seedCashAccounts(filename: string, company: string, codes: readonly string[]) {
  const db = new Database(filename);
  try {
    const columns = db
      .prepare("SELECT name FROM pragma_table_info('accounts')")
      .pluck()
      .all() as string[];
    const values = columns.map((name) =>
      name === "code" ? "@code" : name === "company_id" ? "@company" : name,
    );
    const account = db.prepare(
      `INSERT INTO accounts(${columns.join(",")}) SELECT ${values.join(",")} FROM accounts
        WHERE company_id='DEFAULT' AND purpose<>'control' ORDER BY code LIMIT 1`,
    );
    const cash = db.prepare(
      "INSERT INTO account_currencies(company_id,account,currency,recorded_at) VALUES(@company,@code,'USD','2026-07-01T00:00:00.000Z')",
    );
    db.transaction(() => {
      for (const code of codes) {
        account.run({ company, code });
        cash.run({ company, code });
      }
    })();
  } finally {
    db.close();
  }
}

describe("FX-02 FX routes", () => {
  it("register, list and deactivate currencies", async () => {
    const { call } = await fxApi(template);
    expect(ok(await call("POST", "currencies", usd), 201, fxCurrencySchema)).toMatchObject(usd);
    const listed = ok(await call("GET", "currencies"), 200, fxCurrencyPageSchema);
    expect(listed.items.map(({ code }) => code)).toEqual(["CNY", "USD"]);
    const deactivated = ok(
      await call("POST", "currencies/USD/deactivate", {}),
      200,
      fxCurrencySchema,
    );
    expect(deactivated).toMatchObject({ code: "USD", active: false });
  });

  it("read one currency by code, active or not, only within its company (FX-03 AC 2b, D777)", async () => {
    const { store, call } = await fxApi(template);
    await call("POST", "currencies", usd);
    await call("POST", "currencies", { code: "EUR", scale: 3 });
    await call("POST", "currencies/EUR/deactivate", {});
    expect(ok(await call("GET", "currencies/USD"), 200, fxCurrencySchema)).toMatchObject({
      ...usd,
      active: true,
    });
    const eur = ok(await call("GET", "currencies/EUR"), 200, fxCurrencySchema);
    expect(eur).toMatchObject({ code: "EUR", scale: 3, active: false });
    const missing = await call("GET", "currencies/XYZ");
    expect([missing.status, errorSchema.parse(missing.body).code]).toEqual([404, "NOT_FOUND"]);
    const malformed = errorSchema.parse((await call("GET", "currencies/usd")).body);
    expect(malformed.fieldErrors).toEqual([
      { path: "currency", messageKey: "api.error.fx.format" },
    ]);
    await createOtherCompany(store);
    await call("POST", `${otherRoot}/currencies`, { code: "GBP", scale: 2 });
    expect((await call("GET", "currencies/GBP")).status).toBe(404);
    expect(
      ok(await call("GET", `${otherRoot}/currencies/GBP`), 200, fxCurrencySchema),
    ).toMatchObject({ code: "GBP" });
    const path = openApiDocument.paths["/api/v1/companies/{company}/currencies/{code}"];
    expect(path.get.responses[200]).toMatchObject({
      content: { "application/json": { schema: { $ref: "#/components/schemas/FxCurrency" } } },
    });
  });

  it("add, list and select rate versions", async () => {
    const { call } = await fxApi(template);
    await call("POST", "currencies", usd);
    const added = ok(await call("POST", "fx-rates", usdRate), 201, fxRateSchema);
    expect(added).toMatchObject({ version: 1, rate: "0.90000000", note: "" });
    const page = ok(
      await call("GET", "fx-rates?type=spot&currency=USD&limit=10"),
      200,
      fxRatePageSchema,
    );
    expect(page).toEqual({ items: [added], nextCursor: null });
    const effective = await call(
      "GET",
      "fx-rates/effective?type=spot&currency=USD&date=2026-07-31",
    );
    expect(ok(effective, 200, fxRateSchema)).toEqual(added);
  });

  it("register a foreign-currency account", async () => {
    const { filename, call } = await fxApi(template);
    await call("POST", "currencies", usd);
    const account = accountsByUse(filename).unused[0];
    const registered = await call("POST", "account-currencies", { account, currency: "USD" });
    expect(ok(registered, 201, fxAccountCurrencySchema)).toMatchObject({
      account,
      currency: "USD",
    });
  });

  it("list cash accounts by code, 100 a page, within one company (FX-08c c3a)", async () => {
    const { filename, store, call } = await fxApi(template);
    const list = (query = "") => call("GET", `account-currencies${query}`);
    expect(ok(await list(), 200, fxAccountCurrencyPageSchema)).toEqual({
      items: [],
      nextCursor: null,
    });
    await call("POST", "currencies", usd);
    const account = accountsByUse(filename).unused[0];
    const registered = await call("POST", "account-currencies", { account, currency: "USD" });
    expect(ok(await list(), 200, fxAccountCurrencyPageSchema)).toEqual({
      items: [ok(registered, 201, fxAccountCurrencySchema)],
      nextCursor: null,
    });
    await createOtherCompany(store);
    await call("POST", `${otherRoot}/currencies`, usd);
    seedCashAccounts(filename, "JP", ["9990"]);
    seedCashAccounts(filename, "DEFAULT", codesFrom(9000, 100));
    const first = ok(await list(), 200, fxAccountCurrencyPageSchema);
    expect([first.items.length, first.nextCursor]).toEqual([100, first.items[99]?.account]);
    const second = ok(await list(`?cursor=${first.nextCursor}`), 200, fxAccountCurrencyPageSchema);
    expect([second.items.length, second.nextCursor]).toEqual([1, null]);
    const codes = [...first.items, ...second.items].map((row) => row.account);
    expect(codes).toEqual([...new Set([account, ...codesFrom(9000, 100)])].sort());
    expect(codes).not.toContain("9990");
    // The domain's INVALID_INPUT reads as 400 INVALID_REQUEST naming the field (errors.ts).
    for (const [query, path] of [
      ["?limit=101", "limit"],
      ["?limit=0", "limit"],
      ["?cursor=abc", "cursor"],
    ]) {
      const rejected = await list(query);
      const body = errorSchema.parse(rejected.body);
      expect([rejected.status, body.code, body.fieldErrors]).toEqual([
        400,
        "INVALID_REQUEST",
        [{ path, messageKey: "api.error.fx.format" }],
      ]);
    }
    const path = openApiDocument.paths["/api/v1/companies/{company}/account-currencies"];
    expect(path.get.responses[200]).toMatchObject({
      content: {
        "application/json": { schema: { $ref: "#/components/schemas/FxAccountCurrencyPage" } },
      },
    });
  });

  it("save, list and select FX settings", async () => {
    const { filename, call } = await fxApi(template);
    const input = fxSettingsInput(filename, "2026-07-01");
    const saved = ok(await call("POST", "fx-settings", input), 201, fxSettingsSchema);
    expect(saved).toMatchObject({ ...input, revision: 1 });
    expect(ok(await call("GET", "fx-settings"), 200, fxSettingsPageSchema)).toEqual({
      items: [saved],
      nextCursor: null,
    });
    const effective = await call("GET", "fx-settings/effective?date=2026-07-31");
    expect(ok(effective, 200, fxSettingsSchema)).toEqual(saved);
  });

  it("page currencies and settings past 500 rows without dropping any history", async () => {
    const { filename, call } = await fxApi(template);
    seedLongLists(filename, 501);
    const currencies = await everyPage(call, "currencies", fxCurrencyPageSchema);
    expect(currencies.sizes).toEqual([500, 2]);
    expect(new Set(currencies.items.map(({ code }) => code)).size).toBe(502);
    const settings = await everyPage(call, "fx-settings", fxSettingsPageSchema);
    expect(settings.sizes).toEqual([500, 1]);
    expect(settings.items.map(({ revision }) => revision)).toEqual(
      Array.from({ length: 501 }, (_, index) => index + 1),
    );
  });
});
