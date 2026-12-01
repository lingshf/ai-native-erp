// FX-02 acceptance 8 (FX-AC-18): one failure per error code, each body parsed by the shared error
// contract with the FX reason in params, like every other route's DomainError responses.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { errorSchema } from "@erp/core/contracts";
import { accountsByUse, fxSettingsInput } from "../support/fx-fixture.ts";
import { fxApi, fxHttpTemplate } from "../support/fx-http.ts";

let template: string, cleanup: () => Promise<void>;
beforeAll(async () => {
  ({ template, cleanup } = await fxHttpTemplate());
});
afterAll(() => cleanup?.());

type Api = Awaited<ReturnType<typeof fxApi>>;
interface ErrorCase {
  name: string;
  status: number;
  code: string;
  reason?: string;
  fieldError: string;
  request(api: Api): Promise<{ status: number; body: unknown }>;
}
const usd = { code: "USD", scale: 2 };
const julyRate = { type: "spot", currency: "USD", validFrom: "2026-07-01", rate: "0.9", factor: 1 };
const settingsOn = ({ filename, call }: Api, day: string) =>
  call("POST", "fx-settings", fxSettingsInput(filename, day));

const cases: ErrorCase[] = [
  {
    name: "INVALID_INPUT",
    status: 400,
    code: "INVALID_REQUEST",
    fieldError: "api.error.fx.format",
    request: ({ call }) => call("POST", "currencies", { code: "usd", scale: 2 }),
  },
  {
    name: "CONFLICT",
    status: 409,
    code: "CONFLICT",
    fieldError: "",
    request: ({ call }) => call("POST", "currencies/CNY/deactivate", {}),
  },
  {
    name: "FX_CURRENCY_UNKNOWN",
    status: 400,
    code: "INVALID_REQUEST",
    reason: "FX_CURRENCY_UNKNOWN",
    fieldError: "api.error.fx.currencyUnknown",
    request: ({ call }) => call("POST", "fx-rates", julyRate),
  },
  {
    name: "FX_RATE_MISSING",
    status: 404,
    code: "NOT_FOUND",
    reason: "FX_RATE_MISSING",
    fieldError: "api.error.fx.rateMissing",
    async request({ call }) {
      await call("POST", "currencies", usd);
      await call("POST", "fx-rates", julyRate);
      return call("GET", "fx-rates/effective?type=spot&currency=USD&date=2026-06-30");
    },
  },
  {
    name: "FX_POLICY_MISSING",
    status: 404,
    code: "NOT_FOUND",
    reason: "FX_POLICY_MISSING",
    fieldError: "api.error.fx.policyMissing",
    request: ({ call }) => call("GET", "fx-settings"),
  },
  {
    name: "FX_ACCOUNT_IN_USE",
    status: 409,
    code: "CONFLICT",
    reason: "FX_ACCOUNT_IN_USE",
    fieldError: "api.error.fx.accountInUse",
    async request({ filename, call }) {
      await call("POST", "currencies", usd);
      const account = accountsByUse(filename).used[0];
      return call("POST", "account-currencies", { account, currency: "USD" });
    },
  },
  {
    name: "FX_SETTINGS_BACKDATED",
    status: 409,
    code: "CONFLICT",
    reason: "FX_SETTINGS_BACKDATED",
    fieldError: "api.error.fx.settingsBackdated",
    async request(api) {
      await settingsOn(api, "2026-08-15");
      return settingsOn(api, "2026-08-01");
    },
  },
];

describe("FX-02 FX route errors", () => {
  it.each(cases)(
    "answer $name with $status",
    async ({ status, code, reason, fieldError, request }) => {
      const response = await request(await fxApi(template));
      expect(response.status, JSON.stringify(response.body)).toBe(status);
      const body = errorSchema.parse(response.body);
      expect(body.code).toBe(code);
      expect(body.params.reason).toBe(reason);
      expect(body.fieldErrors.map(({ messageKey }) => messageKey)).toEqual(
        fieldError ? [fieldError] : [],
      );
    },
  );
});
