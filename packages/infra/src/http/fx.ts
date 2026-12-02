import type { FastifyInstance, FastifyRequest } from "fastify";
import { DomainError } from "@erp/core/domain";
import type { ApplicationServices } from "@erp/core/application";
import {
  companyCodeSchema,
  fxAccountCurrencyInputSchema,
  fxAccountCurrencyListQuerySchema,
  fxAccountCurrencyPageSchema,
  fxAccountCurrencySchema,
  fxCurrencyCodeSchema,
  fxCurrencyInputSchema,
  fxCurrencyListQuerySchema,
  fxCurrencyPageSchema,
  fxDeactivateInputSchema,
  fxCurrencySchema,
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
  type ContractSchema,
} from "@erp/core/contracts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { tradeDocumentReady } from "./trade-document-http.ts";

type FxApp = ApplicationServices["fx"];
type CompanyRoute = { Params: { company: string } };
type CurrencyRoute = { Params: { company: string; code: string } };
const base = "/api/v1/companies/:company";

/** Contract failures name the first rejected field, like the service's own `fx` issues. */
export function parseFx<T>(schema: ContractSchema<T>, value: unknown, fallback = "form"): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const path = parsed.error.issues[0]?.path.join(".") || fallback;
  throw new DomainError("INVALID_INPUT", { scope: "fx", path, rule: "format" });
}
export const companyOf = (request: FastifyRequest<CompanyRoute>) =>
  parseFx(companyCodeSchema, request.params.company, "company");
/** A `limit`/`cursor` list query as the service's page query. */
function pageQueryOf(schema: ContractSchema<{ limit: string; cursor?: string }>, query: unknown) {
  const { limit, cursor } = parseFx(schema, query);
  return { limit: Number(limit), ...(cursor ? { cursor } : {}) };
}

/** FX-02 master data: currencies, rate versions, foreign-currency accounts and FX settings. */
export function registerFxRoutes(
  server: FastifyInstance,
  service: FxApp | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady<FxApp>(service);
  server.all<CompanyRoute>(`${base}/currencies`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET")
      return fxCurrencyPageSchema.parse(
        await app.currencies(company, pageQueryOf(fxCurrencyListQuerySchema, request.query)),
      );
    const created = await app.registerCurrency(
      company,
      parseFx(fxCurrencyInputSchema, request.body),
    );
    return reply.code(201).send(fxCurrencySchema.parse(created));
  });
  server.all<CurrencyRoute>(`${base}/currencies/:code`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const code = parseFx(fxCurrencyCodeSchema, request.params.code, "currency");
    return fxCurrencySchema.parse(await app.currency(companyOf(request), code));
  });
  server.all<CurrencyRoute>(`${base}/currencies/:code/deactivate`, async (request, reply) => {
    boundary.assert(request, reply, ["POST"]);
    const app = ready(request);
    const code = parseFx(fxCurrencyCodeSchema, request.params.code, "currency");
    parseFx(fxDeactivateInputSchema, request.body);
    return fxCurrencySchema.parse(await app.deactivateCurrency(companyOf(request), code));
  });
  server.all<CompanyRoute>(`${base}/fx-rates`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET") {
      const { limit, from, to, cursor, ...filter } = parseFx(fxRateListQuerySchema, request.query);
      const optional = {
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
        ...(cursor ? { cursor } : {}),
      };
      return fxRatePageSchema.parse(
        await app.rates(company, { ...filter, ...optional, limit: Number(limit) }),
      );
    }
    const created = await app.addRate(company, parseFx(fxRateInputSchema, request.body));
    return reply.code(201).send(fxRateSchema.parse(created));
  });
  server.all<CompanyRoute>(`${base}/fx-rates/effective`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const query = parseFx(fxEffectiveRateQuerySchema, request.query);
    return fxRateSchema.parse(await app.effectiveRate(companyOf(request), query));
  });
  server.all<CompanyRoute>(`${base}/account-currencies`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET")
      return fxAccountCurrencyPageSchema.parse(
        await app.accountCurrencies(
          company,
          pageQueryOf(fxAccountCurrencyListQuerySchema, request.query),
        ),
      );
    const input = parseFx(fxAccountCurrencyInputSchema, request.body);
    const created = await app.registerAccountCurrency(company, input);
    return reply.code(201).send(fxAccountCurrencySchema.parse(created));
  });
  server.all<CompanyRoute>(`${base}/fx-settings`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    const app = ready(request);
    const company = companyOf(request);
    if (request.method === "GET")
      return fxSettingsPageSchema.parse(
        await app.settings(company, pageQueryOf(fxSettingsListQuerySchema, request.query)),
      );
    const saved = await app.saveSettings(company, parseFx(fxSettingsInputSchema, request.body));
    return reply.code(201).send(fxSettingsSchema.parse(saved));
  });
  server.all<CompanyRoute>(`${base}/fx-settings/effective`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { date } = parseFx(fxEffectiveSettingsQuerySchema, request.query);
    return fxSettingsSchema.parse(await app.effectiveSettings(companyOf(request), date));
  });
}
