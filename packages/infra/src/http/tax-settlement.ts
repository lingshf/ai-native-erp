import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ApplicationServices, TaxConfirmResult } from "@erp/core/application";
import {
  type ContractSchema,
  taxCancelCommandSchema,
  taxCancelConfirmSchema,
  taxCancelPreviewSchema,
  taxCompanyQuerySchema,
  taxConfirmResultSchema,
  taxEventIdSchema,
  taxEventPageSchema,
  taxEventsQuerySchema,
  taxPaymentCommandSchema,
  taxPaymentConfirmSchema,
  taxPaymentPreviewSchema,
  taxPositionSchema,
  taxReconciliationSchema,
  taxSettingsCommandSchema,
  taxSettingsResponseSchema,
  taxSettlementSettingsSchema,
  taxStatementCommandSchema,
  taxStatementConfirmSchema,
  taxStatementPreviewSchema,
} from "@erp/core/contracts";
import type { LocalFinanceBoundary } from "./legacy.ts";
import { parse, tradeDocumentReady } from "./trade-document-http.ts";

// TAX-03: monthly tax settlement endpoints (tax design §4, §6); the company is in the body or query.
type TaxService = ApplicationServices["tax"];
type EventRoute = { Params: { id: string } };
interface TaxPost<B> {
  readonly path: string;
  readonly body: ContractSchema<B>;
  readonly response: { parse(value: unknown): unknown };
  /** A confirm answers 201 when it recorded an event and 200 when nothing changed. */
  readonly confirms: boolean;
  readonly run: (app: TaxService, body: B, request: FastifyRequest<EventRoute>) => Promise<unknown>;
}

const base = "/api/v1/tax-settlements";
const eventId = (request: FastifyRequest<EventRoute>) => parse(taxEventIdSchema, request.params.id);

export function registerTaxSettlementRoutes(
  server: FastifyInstance,
  service: TaxService | undefined,
  boundary: LocalFinanceBoundary,
): void {
  const ready = tradeDocumentReady(service);
  const company = (request: FastifyRequest) => parse(taxCompanyQuerySchema, request.query).company;
  const saveSettings = async (request: FastifyRequest, reply: FastifyReply) => {
    const settings = await ready(request).saveSettings(
      parse(taxSettingsCommandSchema, request.body),
    );
    return reply.send(taxSettlementSettingsSchema.parse(settings));
  };
  server.all(`${base}/settings`, async (request, reply) => {
    boundary.assert(request, reply, ["GET", "POST"]);
    if (request.method === "POST") return saveSettings(request, reply);
    const app = ready(request);
    return taxSettingsResponseSchema.parse(await app.settings(company(request)));
  });
  server.all(`${base}/position`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    return taxPositionSchema.parse(await app.position(company(request)));
  });
  server.all(`${base}/events`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    const { company: code, cursor } = parse(taxEventsQuerySchema, request.query);
    return taxEventPageSchema.parse(await app.events(code, cursor ? { cursor } : {}));
  });
  server.all(`${base}/reconciliation`, async (request, reply) => {
    boundary.assert(request, reply, ["GET"]);
    const app = ready(request);
    return taxReconciliationSchema.parse(await app.reconciliation(company(request)));
  });
  const post = <B>(route: TaxPost<B>) =>
    server.all<EventRoute>(route.path, async (request, reply) => {
      boundary.assert(request, reply, ["POST"]);
      const app = ready(request);
      const result = await route.run(app, parse(route.body, request.body), request);
      const recorded = route.confirms && (result as TaxConfirmResult).status === "recorded";
      return reply.code(recorded ? 201 : 200).send(route.response.parse(result));
    });
  post({
    path: `${base}/preview`,
    body: taxStatementCommandSchema,
    response: taxStatementPreviewSchema,
    confirms: false,
    run: (app, body) => app.previewStatement(body),
  });
  post({
    path: `${base}/confirm`,
    body: taxStatementConfirmSchema,
    response: taxConfirmResultSchema,
    confirms: true,
    run: (app, body) => app.confirmStatement(body),
  });
  post({
    path: `${base}/payments/preview`,
    body: taxPaymentCommandSchema,
    response: taxPaymentPreviewSchema,
    confirms: false,
    run: (app, body) => app.previewPayment(body),
  });
  post({
    path: `${base}/payments/confirm`,
    body: taxPaymentConfirmSchema,
    response: taxConfirmResultSchema,
    confirms: true,
    run: (app, body) => app.confirmPayment(body),
  });
  post({
    path: `${base}/events/:id/cancel/preview`,
    body: taxCancelCommandSchema,
    response: taxCancelPreviewSchema,
    confirms: false,
    run: (app, body, request) => app.previewCancel({ ...body, eventId: eventId(request) }),
  });
  post({
    path: `${base}/events/:id/cancel/confirm`,
    body: taxCancelConfirmSchema,
    response: taxConfirmResultSchema,
    confirms: true,
    run: (app, body, request) => app.confirmCancel({ ...body, eventId: eventId(request) }),
  });
}
