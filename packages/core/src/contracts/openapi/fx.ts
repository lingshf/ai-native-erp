import { z } from "zod";
import {
  fxAccountCurrencyInputSchema,
  fxAccountCurrencyListQuerySchema,
  fxAccountCurrencyPageSchema,
  fxAccountCurrencySchema,
  fxCurrencyCodeSchema,
  fxCurrencyInputSchema,
  fxCurrencyListQuerySchema,
  fxCurrencyPageSchema,
  fxCurrencySchema,
  fxDeactivateInputSchema,
  fxEffectiveRateQuerySchema,
  fxEffectiveSettingsQuerySchema,
  fxRateInputSchema,
  fxRateListQuerySchema,
  fxRatePageSchema,
  fxRateSchema,
  fxSettingsInputSchema,
  fxSettingsListQuerySchema,
  fxSettingsPageSchema,
  fxSettingsSchema,
} from "../fx.ts";
import { companyCodeSchema } from "../master-data.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
const currencyCode = fxCurrencyCodeSchema;
const base = "/api/v1/companies/{company}";
const companyParameter = [pathParam("company", companyCodeSchema)];
const readErrors = errors([400, 403, 404, 405, 500, 503]);
const writeErrors = errors([400, 403, 404, 405, 409, 415, 500, 503]);
const body = (schema: string) => ({ requestBody: { required: true, ...ref(schema) } });
const ok = (description: string, schema: string) => ({ description, ...ref(schema) });
const read = (operationId: string, response: ReturnType<typeof ok>, filter?: z.ZodObject) => ({
  operationId,
  parameters: filter ? [...companyParameter, ...query(filter)] : companyParameter,
  responses: { 200: response, ...readErrors },
});
const write = (operationId: string, input: string, response: ReturnType<typeof ok>) => ({
  operationId,
  parameters: companyParameter,
  ...body(input),
  responses: { 201: response, ...writeErrors },
});

export const fxOpenApi = {
  paths: {
    [`${base}/currencies`]: {
      get: read(
        "listFxCurrencies",
        ok("Registered currencies by code, keyset-paged.", "FxCurrencyPage"),
        fxCurrencyListQuerySchema,
      ),
      post: write("registerFxCurrency", "FxCurrencyInput", ok("Registered.", "FxCurrency")),
    },
    [`${base}/currencies/{code}`]: {
      get: {
        operationId: "getFxCurrency",
        parameters: [...companyParameter, pathParam("code", currencyCode)],
        responses: {
          200: ok("One registered currency, active or not.", "FxCurrency"),
          ...readErrors,
        },
      },
    },
    [`${base}/currencies/{code}/deactivate`]: {
      post: {
        operationId: "deactivateFxCurrency",
        parameters: [...companyParameter, pathParam("code", currencyCode)],
        ...body("FxDeactivateInput"),
        responses: {
          200: ok("Deactivated; history stays readable.", "FxCurrency"),
          ...writeErrors,
        },
      },
    },
    [`${base}/fx-rates`]: {
      get: read(
        "listFxRates",
        ok("Every version by valid_from, then version (history included).", "FxRatePage"),
        fxRateListQuerySchema,
      ),
      post: write("addFxRate", "FxRateInput", ok("A new rate or a new version.", "FxRate")),
    },
    [`${base}/fx-rates/effective`]: {
      get: read(
        "getEffectiveFxRate",
        ok("Latest valid_from on or before date, then highest version.", "FxRate"),
        fxEffectiveRateQuerySchema,
      ),
    },
    [`${base}/account-currencies`]: {
      get: read(
        "listFxAccountCurrencies",
        ok(
          "Registered cash accounts by account code, keyset-paged (≤ 100).",
          "FxAccountCurrencyPage",
        ),
        fxAccountCurrencyListQuerySchema,
      ),
      post: write(
        "registerFxAccountCurrency",
        "FxAccountCurrencyInput",
        ok("Registered foreign-currency account.", "FxAccountCurrency"),
      ),
    },
    [`${base}/fx-settings`]: {
      get: read(
        "listFxSettings",
        ok("Every revision, oldest first, keyset-paged.", "FxSettingsPage"),
        fxSettingsListQuerySchema,
      ),
      post: write("saveFxSettings", "FxSettingsInput", ok("The next revision.", "FxSettings")),
    },
    [`${base}/fx-settings/effective`]: {
      get: read(
        "getEffectiveFxSettings",
        ok("Latest effectiveFrom on or before date, then highest revision.", "FxSettings"),
        fxEffectiveSettingsQuerySchema,
      ),
    },
  },
  schemas: {
    FxCurrencyInput: z.toJSONSchema(fxCurrencyInputSchema),
    FxCurrency: z.toJSONSchema(fxCurrencySchema),
    FxCurrencyPage: z.toJSONSchema(fxCurrencyPageSchema),
    FxDeactivateInput: z.toJSONSchema(fxDeactivateInputSchema),
    FxRateInput: z.toJSONSchema(fxRateInputSchema),
    FxRate: z.toJSONSchema(fxRateSchema),
    FxRatePage: z.toJSONSchema(fxRatePageSchema),
    FxAccountCurrencyInput: z.toJSONSchema(fxAccountCurrencyInputSchema),
    FxAccountCurrency: z.toJSONSchema(fxAccountCurrencySchema),
    FxAccountCurrencyPage: z.toJSONSchema(fxAccountCurrencyPageSchema),
    FxSettingsInput: z.toJSONSchema(fxSettingsInputSchema),
    FxSettings: z.toJSONSchema(fxSettingsSchema),
    FxSettingsPage: z.toJSONSchema(fxSettingsPageSchema),
  },
};
