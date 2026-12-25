// Loopback stub of the ERP API for the runner rehearsal (D1022 ①; release docs, not product code). Env: ERP_PORT, STUB_LOG (JSON-lines
// request log), STUB_STEAL_AFTER=<n> (after the n-th write the stub gives its port to a holder process, so the runner's owner check must fail), STUB_EXIT_AFTER=<n> (the stub exits after the n-th write and nobody listens any more).
// Rules copied from the product, so a seed that the real API would reject is rejected here too:
//   trade-inventory-lines.ts:18  AP lines need an expense or stock product, AR lines a service or stock product -> 400 api.error.tradeDocument.product\n//   trade-master-product.ts requiredProductAccounts; required fields; party / product / tax code must exist; an invoice needs a preview and confirmation POST;\n//   any write route the seeds do not use answers 404, so an unknown request cannot pass silently.
//   v0.39.0: services, posting rules, cash events (preview, then confirm with the same fingerprint), currencies and fx rates (block above `route`).
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const port = Number(process.env.ERP_PORT);
const logFile = process.env.STUB_LOG;
const stealAfter = Number(process.env.STUB_STEAL_AFTER ?? 0);
const exitAfter = Number(process.env.STUB_EXIT_AFTER ?? 0);
const holderMode = process.argv.includes("--holder");

const log = (entry) => logFile && appendFileSync(logFile, `${JSON.stringify(entry)}\n`);
const masters = { tradeTerms: new Map(), taxCode: new Map(), tradeProfile: new Map(), tradeParty: new Map(), tradeProduct: new Map() };
let requests = 0;
let writes = 0;
const previewed = new Set();

const reject = (path, messageKey) => [400, { fieldErrors: [{ path, messageKey }] }];
const missing = (body, fields) => fields.find((field) => body[field] === undefined || body[field] === null || body[field] === "");

// trade-master-product.ts requiredProductAccounts: stock needs revenue/inventory/cogs/shrinkage/overage, service revenue, expense expense.
const REQUIRED_ACCOUNTS = {
  stock: ["revenueAccount", "inventoryAccount", "cogsAccount", "shrinkageAccount", "overageAccount"],
  service: ["revenueAccount"],
  expense: ["expenseAccount"],
};

/** Checks the lines of any trade document against the masters created earlier in this run; returns an error response or null. */
function checkLines(side, lines) {
  if (!Array.isArray(lines) || lines.length === 0) return reject("lines", "api.error.required");
  for (const [index, line] of lines.entries()) {
    const product = masters.tradeProduct.get(line.product);
    if (!product) return reject(`lines.${index}.product`, "api.error.tradeDocument.unknownReference");
    if (!masters.taxCode.has(line.taxCode)) return reject(`lines.${index}.taxCode`, "api.error.tradeDocument.unknownReference");
    // trade-inventory-lines.ts:18 AP lines need an expense or stock product, AR lines a service or stock product.
    const allowed = side === "AP" ? product.type === "expense" || product.type === "stock" : product.type === "service" || product.type === "stock";
    if (!allowed) return reject(`lines.${index}.product`, "api.error.tradeDocument.product");
    const required = missing(line, ["lineId", "quantity", "unitPrice"]);
    if (required) return reject(`lines.${index}.${required}`, "api.error.required");
  }
  return null;
}

function checkDocument(body, side, fields) {
  const required = missing(body, fields);
  if (required) return reject(required, "api.error.required");
  for (const key of ["orderId", "quoteId"]) if (typeof body[key] === "string" && !/^[A-Z0-9][A-Z0-9_.:-]{0,59}$/u.test(body[key])) return reject(key, "api.error.tradeDocument.shape");
  if (!masters.tradeParty.has(body.party)) return reject("party", "api.error.tradeDocument.unknownReference");
  return checkLines(side, body.lines);
}

// v0.39.0 seeds (contracts: core/contracts/business-events.ts, fx.ts; routes: infra/http/business-event-*.ts, fx.ts). A contract failure is
// api.error.business.shape (path "form") / api.error.fx.format (path = first bad field); a missing posting rule is 400 api.error.business.missing;
// an unknown service is 404; an unregistered currency is 400 api.error.fx.currencyUnknown. Created masters answer 200, currencies and rates 201.
const CODE = /^[A-Z0-9][A-Z0-9_.:-]{0,59}$/u;
const DAY = /^\d{4}-\d{2}-\d{2}$/u;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const SCOPES = ["exact", "group", "all"];
const isText = (value, max) => typeof value === "string" && value.length >= 1 && value.length <= max;
const shape = () => reject("form", "api.error.business.shape");
const strict = (body, keys) => body !== null && typeof body === "object" && !Array.isArray(body) && Object.keys(body).every((key) => keys.includes(key)) && keys.every((key) => key in body);
const events = { services: new Map(), rules: [], previews: new Map(), confirmed: new Set(), currencies: new Map(), rates: new Map() };
const stable = (value) => JSON.stringify(value, (_key, item) => (item && typeof item === "object" && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : item));
/** Like the real business-plan hash: company + the whole event + the matched rules and service, recomputed at confirm. */
function fingerprintOf(company, event) {
  const matched = ["cash", "offset"].map((meaning) => events.rules.find((rule) => rule.active && rule.direction === event.direction && rule.meaning === meaning && event.date >= rule.from && event.date <= rule.to));
  return createHash("sha256").update(stable(["business-plan-v1", company, event, events.services.get(event.service), matched])).digest("hex");
}

function saveService(body) {
  const value = body.value;
  const keys = ["code", "name", "group", "active", "revision", "dimensions"];
  if (!strict(body, ["company", "value"]) || !CODE.test(body.company) || !strict(value, keys)) return shape();
  if (!CODE.test(value.code) || !isText(value.name, 80) || !CODE.test(value.group) || typeof value.active !== "boolean" || !Number.isInteger(value.revision) || value.revision < 0 || typeof value.dimensions !== "object" || value.dimensions === null) return shape();
  events.services.set(value.code, value);
  return [200, value];
}

function saveRule(body) {
  const value = body.value;
  const keys = ["code", "active", "revision", "direction", "meaning", "objectScope", "objectCode", "partyScope", "partyCode", "account", "dimensions", "from", "to"];
  if (!strict(body, ["company", "value"]) || !CODE.test(body.company) || !strict(value, keys)) return shape();
  const valid = CODE.test(value.code) && typeof value.active === "boolean" && Number.isInteger(value.revision) && value.revision >= 0 && ["receive", "pay"].includes(value.direction) && ["cash", "offset"].includes(value.meaning) && SCOPES.includes(value.objectScope) && SCOPES.includes(value.partyScope) && isText(value.objectCode, 60) && isText(value.partyCode, 60) && /^[1-9]\d{3}$/u.test(value.account) && DAY.test(value.from) && DAY.test(value.to) && typeof value.dimensions === "object" && value.dimensions !== null;
  if (!valid) return shape();
  events.rules = [...events.rules.filter((rule) => rule.code !== value.code), value];
  return [200, value];
}

/** The cash service event: valid shape, a known service, and one active matching rule per meaning on the event day (else 400 missing). */
function checkEvent(body) {
  const keys = ["id", "sourceRef", "date", "memo", "operation", "direction", "service", "party", "currency", "amount", "dimensions"];
  const event = body.event;
  if (!CODE.test(body.company ?? "") || !strict(event, keys) || event.operation !== "cash_service") return shape();
  const valid = UUID.test(event.id) && /^[ -~]{1,100}$/u.test(event.sourceRef) && DAY.test(event.date) && isText(event.memo, 200) && ["receive", "pay"].includes(event.direction) && CODE.test(event.service) && (event.party === null || CODE.test(event.party)) && /^[A-Z]{3}$/u.test(event.currency) && isText(event.amount, 40) && typeof event.dimensions === "object" && event.dimensions !== null;
  if (!valid) return shape();
  if (event.currency !== "CNY") return shape();
  if (!events.services.has(event.service)) return [404, { error: "stub: unknown service" }];
  for (const meaning of ["cash", "offset"]) {
    const rule = events.rules.find((candidate) => candidate.active && candidate.direction === event.direction && candidate.meaning === meaning && event.date >= candidate.from && event.date <= candidate.to);
    if (!rule) return reject(`rules.${meaning}`, "api.error.business.missing");
  }
  return null;
}

function previewEvent(body) {
  const error = checkEvent(body);
  if (error) return error;
  const fingerprint = fingerprintOf(body.company, body.event);
  return [200, { fingerprint, plan: { journals: [] }, statistics: null, clearing: [], matches: [] }];
}

function confirmEvent(body) {
  const { fingerprint, idempotencyKey, confirmation, ...request } = body;
  if (confirmation !== "POST" || !UUID.test(idempotencyKey ?? "") || !/^[a-f0-9]{64}$/u.test(fingerprint ?? "")) return shape();
  const error = checkEvent(request);
  if (error) return error;
  if (fingerprintOf(request.company, request.event) !== fingerprint) return [409, { fieldErrors: [{ path: "fingerprint", messageKey: "api.error.business.stale" }] }];
  events.confirmed.add(request.event.id);
  return [200, { status: "posted", event: request.event, journalIds: [randomUUID()] }];
}

const fxFormat = (path) => reject(path, "api.error.fx.format");

function registerCurrency(body) {
  if (!strict(body, ["code", "scale"])) return fxFormat("form");
  if (!/^[A-Z]{3}$/u.test(body.code)) return fxFormat("code");
  if (!Number.isInteger(body.scale) || body.scale < 0 || body.scale > 4) return fxFormat("scale");
  events.currencies.set(body.code, body.scale);
  return [201, { code: body.code, scale: body.scale, active: true, recordedAt: "stub" }];
}

function addRate(body) {
  const keys = ["type", "currency", "validFrom", "rate", "factor", "note"];
  if (body === null || typeof body !== "object" || Object.keys(body).some((key) => !keys.includes(key))) return fxFormat("form");
  const field = [["type", ["spot", "closing"].includes(body.type)], ["currency", /^[A-Z]{3}$/u.test(body.currency ?? "")], ["validFrom", DAY.test(body.validFrom ?? "")], ["rate", isText(body.rate, 40)], ["factor", [1, 10, 100, 1000, 10000].includes(body.factor)]].find(([, ok]) => !ok);
  if (field) return fxFormat(field[0]);
  if (!/^\d+(?:\.\d{1,8})?$/u.test(body.rate) || !(Number(body.rate) > 0)) return fxFormat("rate");
  if (!events.currencies.has(body.currency)) return reject("currency", "api.error.fx.currencyUnknown");
  const key = `${body.type}|${body.currency}|${body.validFrom}`;
  const version = (events.rates.get(key) ?? 0) + 1;
  events.rates.set(key, version);
  const [whole, decimals = ""] = body.rate.split(".");
  return [201, { type: body.type, currency: body.currency, validFrom: body.validFrom, version, rate: `${whole}.${decimals.padEnd(8, "0")}`, factor: body.factor, note: body.note ?? "", recordedAt: "stub" }];
}

function saveDimension(body) {
  const config = body.config;
  const keys = ["kind", "code", "name", "revision", "active", "from", "to"];
  if (!strict(body, ["company", "config"]) || !CODE.test(body.company) || !strict(config, keys)) return shape();
  if (config.kind !== "dimension" || !CODE.test(config.code) || !isText(config.name, 80) || !Number.isInteger(config.revision) || config.revision < 0 || typeof config.active !== "boolean" || !DAY.test(config.from) || !DAY.test(config.to)) return shape();
  return [200, config];
}

function route(method, path, body) {
  if (method === "POST" && path === "/api/v1/dimensions") return saveDimension(body);
  if (method === "POST" && path === "/api/v1/services") return saveService(body);
  if (method === "POST" && path === "/api/v1/posting-rules") return saveRule(body);
  if (method === "POST" && path === "/api/v1/events/preview") return previewEvent(body);
  if (method === "POST" && path === "/api/v1/events/confirm") return confirmEvent(body);
  const fx = method === "POST" ? /^\/api\/v1\/companies\/[A-Z0-9][A-Z0-9_.:-]{0,59}\/(currencies|fx-rates)$/u.exec(path) : null;
  if (fx) return fx[1] === "currencies" ? registerCurrency(body) : addRate(body);
  if (method === "GET" && path === "/") return [200, {}];
  if (method === "GET" && path === "/api/v1/ai/status") return [200, { provider: "demo", modes: ["interpret"] }];
  // v0.44.0: the writes of seed-s65.mjs (fictional companies, manual journals, the cash-forecast trade data, the bank-statement commands).
  if (method === "POST" && path === "/api/v1/companies") return [201, {}];
  if (method === "POST" && path === "/api/v1/accounts") return [201, {}];
  if (method === "GET" && path === "/api/v1/periods") return [200, { items: Array.from({ length: 12 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, "0")}`, revision: 1 })) }];
  if (method === "POST" && path === "/api/v1/journals/drafts") return [201, { revision: 1 }];
  if (method === "POST" && path === "/api/v1/journals/preview") return [200, { fingerprint: "f".repeat(64) }];
  if (method === "POST" && path === "/api/v1/journals/confirm") return [200, {}];
  if (method === "POST" && path === "/api/v1/trade/actions/preview") return [200, { fingerprint: "f".repeat(64) }];
  if (method === "POST" && path === "/api/v1/trade/actions") return [201, {}];
  const bank = method === "POST" ? /^\/api\/v1\/companies\/[A-Z0-9][A-Z0-9_.:-]{0,59}\/(bank-accounts|bank-statements\/preview|bank-statements|bank-statements\/[^/]+\/(?:void|auto-match)|bank-matches|bank-adjustments\/preview|bank-adjustments)$/u.exec(path) : null;
  if (bank) {
    const [, what] = bank;
    if (what.endsWith("/preview")) return [200, { fingerprint: "f".repeat(64) }];
    if (/\/(void|auto-match)$/u.test(what)) return [200, {}];
    if (what === "bank-matches" && (body.lineNo === 2 || body.lineNo === 3) && body.confirmCrossPeriod !== true) return reject("confirmCrossPeriod", "api.error.required");
    return [201, what === "bank-accounts" || what === "bank-statements" ? { id: `stub-${what}` } : {}];
  }
  if (method === "PUT" && path === "/api/v1/periods") return [200, {}];
  // v0.44.0 (S66): the writes of seed-s66.mjs (accrual preview and create, the accrual detail read, the deferral schedule preview and create).
  const accrual = /^\/api\/v1\/companies\/[A-Z0-9][A-Z0-9_.:-]{0,59}\/(accruals|deferral-schedules)(\/preview|\/[^/]+)?$/u.exec(path);
  if (accrual) {
    const [, what, tail] = accrual;
    // The real contract nests the fingerprint: { status: "ok", preview: { fingerprint, ... } }; a create without a well-formed fingerprint is refused like the service would.
    if (method === "POST" && tail === "/preview") return [200, { status: "ok", preview: { fingerprint: "f".repeat(64) } }];
    if (method === "POST" && !tail && !/^[0-9a-f]{64}$/u.test(String(body.fingerprint ?? ""))) return reject("fingerprint", "api.error.fingerprint");
    if (method === "POST" && !tail) return [201, what === "accruals" ? { accrualId: "stub-accrual" } : { scheduleId: "stub-schedule" }];
    if (method === "GET" && what === "accruals" && tail) return [200, { accrualEntryId: "stub-accrual-entry" }];
  }
  const master = method === "POST" ? /^\/api\/v1\/trade\/(tradeTerms|taxCode|tradeProfile|tradeParty|tradeProduct)$/u.exec(path) : null;
  if (master) {
    const [, kind] = master;
    if (body.company && body.company !== "DEFAULT") return [201, {}];
    if (missing(body, ["code", "data"])) return reject("code", "api.error.required");
    const needed = kind === "tradeProduct" ? REQUIRED_ACCOUNTS[body.data.type] : [];
    if (!needed) return reject("data.type", "api.error.tradeMaster.type");
    const gap = missing(body.data, needed);
    if (gap) return reject(`data.${gap}`, "api.error.tradeMaster.requiredAccount");
    masters[kind].set(body.code, body.data);
    return [200, {}];
  }
  if (method === "POST" && path === "/api/v1/trade/invoices/preview") {
    const scoped = body.company && body.company !== "DEFAULT";
    const error = scoped ? null : checkDocument(body, body.side, ["documentId", "side", "party", "accountingDate", "externalInvoice"]);
    if (error) return error;
    previewed.add(body.documentId);
    return [200, { fingerprint: "f".repeat(64), calculation: { gross: "1130" } }];
  }
  if (method === "POST" && path === "/api/v1/trade/invoices") {
    if (body.confirmation !== "POST" || body.fingerprint !== "f".repeat(64) || !previewed.has(body.command?.documentId)) {
      return reject("confirmation", "api.error.tradeDocument.notPreviewed");
    }
    return [201, { journalIds: ["J-STUB-1"] }];
  }
  if (method === "POST" && path === "/api/v1/trade/orders") {
    return checkDocument(body, body.side, ["orderId", "side", "party", "orderDate"]) ?? [200, {}];
  }
  if (method === "POST" && path === "/api/v1/trade/quotes") {
    const error = checkDocument(body, "AR", ["quoteId", "party", "quoteDate", "validUntil"]);
    if (error) return error;
    return body.validUntil < body.quoteDate ? reject("validUntil", "api.error.tradeQuote.validUntil") : [200, {}];
  }
  return method === "GET" ? [404, {}] : [404, { error: "stub: unknown write route" }];
}
function handle(request, response) {
  const chunks = [];
  request.on("data", (chunk) => chunks.push(chunk));
  request.on("end", () => {
    const path = new URL(request.url, "http://stub").pathname;
    const write = request.method !== "GET";
    const text = Buffer.concat(chunks).toString("utf8");
    const body = text ? JSON.parse(text) : {};
    const [code, payload] = route(request.method, path, body);
    requests += 1;
    if (write) writes += 1;
    const terms = write && path === "/api/v1/trade/tradeTerms" ? { termsCode: body.code, allowPartialDiscount: body.data?.allowPartialDiscount } : {};
    log({ n: requests, method: request.method, path, write, code, holder: holderMode, ...terms });
    response.writeHead(code, { "content-type": holderMode ? "text/plain" : "application/json" });
    const send = () => response.end(holderMode ? "holder" : JSON.stringify(payload));
    if (!holderMode && stealAfter && writes === stealAfter) handOverPort(send);
    else send();
    if (!holderMode && exitAfter && writes === exitAfter) response.on("finish", () => process.exit(0));
  });
}
const server = createServer(handle);

/**
 * Stops listening and lets a detached holder take the same port, as another process taking over the slot would. The response
 * of the triggering write is held back until the holder is really listening (it drops `<log>.ready`), so the runner's next owner check sees the holder.
 */
function handOverPort(respond) {
  server.close();
  const holder = spawn(process.execPath, [import.meta.filename, "--holder"], { detached: true, stdio: "ignore", env: process.env });
  holder.unref();
  writeFileSync(`${logFile}.holder`, `${holder.pid}\n`);
  const wait = setInterval(() => {
    if (!existsSync(`${logFile}.ready`)) return;
    clearInterval(wait);
    respond();
  }, 50);
}
function listen() {
  server.once("error", () => setTimeout(listen, 200));
  server.listen(port, "127.0.0.1", () => holderMode && writeFileSync(`${logFile}.ready`, "ready\n"));
}
listen();

if (holderMode && !process.env.STUB_HOLDER_STAYS) {
  const parent = process.ppid;
  setInterval(() => {
    try { process.kill(parent, 0); } catch { process.exit(0); }
  }, 500);
}
