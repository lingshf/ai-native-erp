import { randomUUID } from "node:crypto";
import { statSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { LegacyTeachingQueryService, RuntimeInfoService } from "@erp/core/application";
import type { LegacyTeachingReader, RuntimeInfoPort } from "@erp/core/application";
import type {
  ApplicationServices,
  AiAssistantService,
  AiIntentService,
  AiInterpretService,
  AiSettlementSuggestService,
} from "@erp/core/application";
import { registerDimensionRoutes } from "./dimensions.ts";
import { registerJournalRoutes } from "./journals.ts";
import { registerBusinessRoutes } from "./business-events.ts";
import { registerReportRoutes } from "./reports.ts";
import { registerManagementAccountingRoutes, type MaApiOptions } from "./management-accounting.ts";
import { registerInsightsRoutes } from "./insights.ts";
import { registerSegmentsRoutes } from "./ma-segments.ts";
import { registerPeriodCloseRoutes } from "./period-close.ts";
import { registerAiRoutes } from "./ai-assistant.ts";
import { registerAiIntentRoute } from "./ai-intent.ts";
import { registerAiInterpretRoute } from "./ai-interpret.ts";
import { registerAiSettlementSuggestRoute } from "./ai-settlement-suggest.ts";
import { registerTradeRoutes } from "./trade-master.ts";
import { registerTradeDocumentRoutes } from "./trade-documents.ts";
import { registerCashForecastRoutes } from "./cash-forecast.ts";
import { registerTradeQuoteRoutes } from "./trade-document-quotes.ts";
import { registerInventoryRoutes } from "./inventory.ts";
import { registerInventoryCountRoutes } from "./inventory-counts.ts";
import { registerFxRoutes } from "./fx.ts";
import { registerTaxSettlementRoutes } from "./tax-settlement.ts";
import { registerFxRevaluationRoutes } from "./fx-revaluation.ts";
import { registerCostingPostingRoutes } from "./costing-posting.ts";
import { registerBankStatementRoutes } from "./bank-statements.ts";
import { registerBankMatchingRoutes } from "./bank-matching.ts";
import { registerBankClosingRoutes } from "./bank-closing.ts";
import { registerDeferralScheduleRoutes } from "./deferral-schedules.ts";
import { registerAccrualRoutes } from "./accruals.ts";
import { isMasterDataPath, registerMasterDataRoutes } from "./master-data.ts";
import { registerDemoRoutes } from "./demo.ts";
import { healthSchema, migrationStatusSchema, type MigrationStatus } from "@erp/core/contracts";
import { LocalRuntimeInfo, parseRuntimeConfiguration } from "@erp/infra";
import type { RuntimeConfiguration, RuntimeEnvironment } from "@erp/infra";
import { defaultErrorLogger, httpError, sendHttpError } from "./errors.ts";
import type { SafeErrorLogger } from "./errors.ts";
import {
  LEGACY_PATHS,
  registerLegacyRoutes,
  LocalFinanceBoundary,
  financeHeaders,
  validateDevOrigin,
} from "./legacy.ts";

export type { SafeErrorEvent, SafeErrorLogger } from "./errors.ts";
export { validateDevOrigin } from "./legacy.ts";

const HEALTH_PATH = "/api/v1/health";

export interface CreateApiOptions extends MaApiOptions {
  readonly migration?: { latest(): Promise<MigrationStatus> };
  readonly trade?: ApplicationServices["trade"];
  readonly tradeDocs?: ApplicationServices["tradeDocs"];
  readonly cashForecast?: ApplicationServices["cashForecast"];
  readonly tradeQuotes?: ApplicationServices["tradeQuotes"];
  readonly inventory?: ApplicationServices["inventory"];
  readonly inventoryCounts?: ApplicationServices["inventoryCounts"];
  readonly fx?: ApplicationServices["fx"];
  readonly tax?: ApplicationServices["tax"];
  readonly fxRevaluation?: ApplicationServices["fxRevaluation"];
  readonly costingPosting?: ApplicationServices["costingPosting"];
  readonly bankStatement?: ApplicationServices["bankStatement"];
  readonly deferralSchedule?: ApplicationServices["deferralSchedule"];
  readonly accrual?: ApplicationServices["accrual"];
  readonly environment?: RuntimeEnvironment;
  readonly allowPortZero?: boolean;
  readonly webRoot?: string;
  readonly runtimeInfoPort?: RuntimeInfoPort;
  readonly logError?: SafeErrorLogger;
  /** Borrowed explicit snapshot: the composition root retains ownership. */
  readonly legacyReader?: LegacyTeachingReader;
  readonly devOrigin?: string;
  readonly masterData?: ApplicationServices["masterData"];
  readonly dimensions?: ApplicationServices["dimensions"];
  readonly journals?: ApplicationServices["journals"];
  readonly events?: ApplicationServices["events"];
  readonly reports?: ApplicationServices["reports"];
  readonly insights?: ApplicationServices["insights"];
  readonly segments?: ApplicationServices["segments"];
  readonly closing?: ApplicationServices["closing"];
  /** FAMA-02b: `/api/v1/demo/textbook` teaching-sample catalogue and generator (D842). */
  readonly textbook?: ApplicationServices["textbook"];
  readonly assistant?: AiAssistantService;
  /** Reported by `GET /api/v1/ai/status`; defaults to copilot when an assistant is given. */
  readonly aiProvider?: "off" | "copilot" | "demo";
  /** AI-02: `POST /api/v1/ai/intent`; composed on the assistant's adapter (D851). */
  readonly aiIntent?: AiIntentService;
  /** AI-04: `POST /api/v1/ai/interpret`; composed on the same adapter (D852). */
  readonly aiInterpret?: AiInterpretService;
  /** AI-08: `POST /api/v1/ai/settlement-suggest`, mode `match` (D866). */
  readonly aiSettlementSuggest?: AiSettlementSuggestService;
  /** Factory-only test seam. The CLI never registers extra routes. */
  readonly registerTestRoutes?: (server: FastifyInstance) => void | Promise<void>;
}

export interface LocalApi {
  readonly app: FastifyInstance;
  readonly server: FastifyInstance;
  readonly configuration: RuntimeConfiguration;
  listen(): Promise<string>;
  close(): Promise<void>;
}

export function defaultWebRoot(): string {
  return fileURLToPath(new URL("../../../web/dist/", import.meta.url));
}

export async function createApi(options: CreateApiOptions = {}): Promise<LocalApi> {
  const configuration = parseRuntimeConfiguration(options.environment ?? {}, {
    allowPortZero: options.allowPortZero === true,
  });
  const log = options.logError ?? defaultErrorLogger;
  const boundary = new LocalFinanceBoundary(validateDevOrigin(options.devOrigin));
  const runtime = new RuntimeInfoService(
    options.runtimeInfoPort ??
      new LocalRuntimeInfo(configuration, options.masterData ? "configured" : "unconfigured"),
  );
  const server = Fastify({
    logger: false,
    requestIdHeader: false,
    genReqId: () => randomUUID(),
    exposeHeadRoutes: false,
    frameworkErrors(error: unknown, request: FastifyRequest, reply: FastifyReply) {
      // Router decoding can fail before onRequest and the error handler.
      if (request.url.split("?")[0]?.startsWith("/api/v1/legacy/")) financeHeaders(reply);
      sendHttpError(error, request, reply, log);
    },
  });
  try {
    server.setErrorHandler((error, request, reply) => sendHttpError(error, request, reply, log));
    server.setNotFoundHandler((request, reply) =>
      sendHttpError(httpError(404), request, reply, log),
    );
    server.addHook("onRequest", async (request, reply) => {
      const path = request.url.split("?")[0];
      if (path?.startsWith("/api/v1/legacy/")) financeHeaders(reply);
      if (path && LEGACY_PATHS.has(path)) {
        try {
          boundary.assert(request, reply);
        } catch (error) {
          sendHttpError(error, request, reply, log);
          return reply;
        }
      } else if (path === HEALTH_PATH && request.method !== "GET") {
        sendHttpError(httpError(405), request, reply, log);
        return reply;
      } else if (path === "/api" || path?.startsWith("/api/")) {
        if (path !== HEALTH_PATH && !isMasterDataPath(path)) {
          sendHttpError(httpError(404), request, reply, log);
          return reply;
        }
      }
    });
    server.get<{ Querystring: Record<string, unknown> }>(HEALTH_PATH, async (request) => {
      if (Object.keys(request.query).length) throw httpError(400);
      return healthSchema.parse({ ...runtime.getRuntimeInfo(), contractVersion: "1" });
    });
    registerLegacyRoutes(
      server,
      options.legacyReader ? new LegacyTeachingQueryService(options.legacyReader) : undefined,
      boundary,
    );
    server.all("/api/v1/migration", async (request, reply) => {
      boundary.assert(request, reply, ["GET"]);
      if (Object.keys(request.query as Record<string, unknown>).length) throw httpError(400);
      if (!options.migration) throw httpError(503);
      return migrationStatusSchema.parse(await options.migration.latest());
    });
    registerMasterDataRoutes(server, options.masterData, boundary);
    registerDimensionRoutes(server, options.dimensions, boundary);
    registerJournalRoutes(server, options.journals, boundary);
    registerBusinessRoutes(server, options.events, boundary);
    registerReportRoutes(server, options.reports, boundary);
    registerManagementAccountingRoutes(server, options, boundary);
    registerInsightsRoutes(server, options.insights, boundary);
    registerSegmentsRoutes(server, options.segments, boundary);
    registerPeriodCloseRoutes(server, options.closing, boundary);
    registerDemoRoutes(server, options.textbook, boundary);
    registerAiRoutes(
      server,
      options.assistant,
      boundary,
      options.aiProvider,
      !!options.aiIntent,
      !!options.aiInterpret,
      options.aiBudgetDraft,
      !!options.aiSettlementSuggest,
    );
    // AC9: intent is served exactly when `/ai/status` lists it; otherwise the route answers 503.
    const intentOn = !!options.assistant && options.aiProvider !== "off";
    registerAiIntentRoute(server, intentOn ? options.aiIntent : undefined, boundary);
    registerAiInterpretRoute(server, intentOn ? options.aiInterpret : undefined, boundary);
    registerAiSettlementSuggestRoute(
      server,
      intentOn ? options.aiSettlementSuggest : undefined,
      boundary,
    );
    registerTradeDocumentRoutes(server, options.tradeDocs, boundary);
    registerCashForecastRoutes(server, options.cashForecast, boundary);
    registerTradeQuoteRoutes(server, options.tradeQuotes, boundary);
    registerInventoryRoutes(server, options.inventory, boundary);
    registerInventoryCountRoutes(server, options.inventoryCounts, boundary);
    registerFxRoutes(server, options.fx, boundary);
    registerTaxSettlementRoutes(server, options.tax, boundary);
    registerFxRevaluationRoutes(server, options.fxRevaluation, boundary);
    registerCostingPostingRoutes(server, options.costingPosting, boundary);
    registerBankStatementRoutes(server, options.bankStatement, boundary);
    registerBankMatchingRoutes(server, options.bankStatement, boundary);
    registerBankClosingRoutes(server, options.bankStatement, boundary);
    registerDeferralScheduleRoutes(server, options.deferralSchedule, boundary);
    registerAccrualRoutes(server, options.accrual, boundary);
    registerTradeRoutes(server, options.trade, boundary);
    const root = options.webRoot ?? defaultWebRoot();
    if (!isAbsolute(root)) throw new TypeError("Web root must be absolute");
    let built = false;
    try {
      built = statSync(root).isDirectory() && statSync(join(root, "index.html")).isFile();
    } catch (error) {
      if (
        !(
          error !== null &&
          typeof error === "object" &&
          "code" in error &&
          (error.code === "ENOENT" || error.code === "ENOTDIR")
        )
      )
        throw error;
    }
    if (built) {
      server.register(fastifyStatic, { root, dotfiles: "deny", index: ["index.html"] });
    } else {
      server.get("/", async () => {
        throw httpError(503);
      });
      server.get("/*", async () => {
        throw httpError(503);
      });
    }
    await options.registerTestRoutes?.(server);
    await server.ready();
    let closing: Promise<void> | undefined;
    const close = (): Promise<void> => {
      boundary.origin = undefined;
      closing ??= server.close();
      return closing;
    };
    return {
      app: server,
      server,
      configuration,
      async listen() {
        try {
          const address = await server.listen({
            port: configuration.port,
            host: configuration.host,
          });
          boundary.origin = new URL(address).origin;
          return address;
        } catch (error) {
          await close();
          throw error;
        }
      },
      close,
    };
  } catch (error) {
    await server.close();
    throw error;
  }
}
