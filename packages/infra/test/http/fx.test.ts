// FX-02 acceptance 8 (FX-AC-18): one success per FX endpoint, each response parsed by its contract.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type ContractSchema,
  fxAccountCurrencySchema,
  fxCurrencyListSchema,
  fxCurrencySchema,
  fxRatePageSchema,
  fxRateSchema,
  fxSettingsListSchema,
  fxSettingsSchema,
} from "@erp/core/contracts";
import { accountsByUse, fxSettingsInput } from "../support/fx-fixture.ts";
import { fxApi, fxHttpTemplate } from "../support/fx-http.ts";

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
const usdRate = { type: "spot", currency: "USD", validFrom: "2026-07-01", rate: "0.9", factor: 1 };

describe("FX-02 FX routes", () => {
  it("register, list and deactivate currencies", async () => {
    const { call } = await fxApi(template);
    expect(ok(await call("POST", "currencies", usd), 201, fxCurrencySchema)).toMatchObject(usd);
    const listed = ok(await call("GET", "currencies"), 200, fxCurrencyListSchema);
    expect(listed.items.map(({ code }) => code)).toEqual(["CNY", "USD"]);
    const deactivated = ok(
      await call("POST", "currencies/USD/deactivate", {}),
      200,
      fxCurrencySchema,
    );
    expect(deactivated).toMatchObject({ code: "USD", active: false });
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

  it("save, list and select FX settings", async () => {
    const { filename, call } = await fxApi(template);
    const input = fxSettingsInput(filename, "2026-07-01");
    const saved = ok(await call("POST", "fx-settings", input), 201, fxSettingsSchema);
    expect(saved).toMatchObject({ ...input, revision: 1 });
    expect(ok(await call("GET", "fx-settings"), 200, fxSettingsListSchema)).toEqual({
      items: [saved],
    });
    const effective = await call("GET", "fx-settings/effective?date=2026-07-31");
    expect(ok(effective, 200, fxSettingsSchema)).toEqual(saved);
  });
});
