// Loopback stub of the ERP API for the runner rehearsal (D1022 ①; release docs, not product code). Env: ERP_PORT, STUB_LOG (JSON-lines
// request log), STUB_STEAL_AFTER=<n> (after the n-th write the stub gives its port to a holder process, so the runner's owner check must fail), STUB_EXIT_AFTER=<n> (the stub exits after the n-th write and nobody listens any more).
// Rules copied from the product, so a seed that the real API would reject is rejected here too:
//   trade-inventory-lines.ts:18  AP lines need an expense or stock product, AR lines a service or stock product -> 400 api.error.tradeDocument.product\n//   trade-master-product.ts requiredProductAccounts; required fields; party / product / tax code must exist; an invoice needs a preview and confirmation POST;\n//   any write route the seeds do not use answers 404, so an unknown request cannot pass silently.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, writeFileSync } from "node:fs";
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

function route(method, path, body) {
  if (method === "GET" && path === "/") return [200, {}];
  if (method === "GET" && path === "/api/v1/ai/status") return [200, { provider: "demo", modes: ["interpret"] }];
  if (method === "PUT" && path === "/api/v1/periods") return [200, {}];
  const master = method === "POST" ? /^\/api\/v1\/trade\/(tradeTerms|taxCode|tradeProfile|tradeParty|tradeProduct)$/u.exec(path) : null;
  if (master) {
    const [, kind] = master;
    if (missing(body, ["code", "data"])) return reject("code", "api.error.required");
    const needed = kind === "tradeProduct" ? REQUIRED_ACCOUNTS[body.data.type] : [];
    if (!needed) return reject("data.type", "api.error.tradeMaster.type");
    const gap = missing(body.data, needed);
    if (gap) return reject(`data.${gap}`, "api.error.tradeMaster.requiredAccount");
    masters[kind].set(body.code, body.data);
    return [200, {}];
  }
  if (method === "POST" && path === "/api/v1/trade/invoices/preview") {
    const error = checkDocument(body, body.side, ["documentId", "side", "party", "accountingDate", "externalInvoice"]);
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
    const [code, payload] = route(request.method, path, text ? JSON.parse(text) : {});
    requests += 1;
    if (write) writes += 1;
    log({ n: requests, method: request.method, path, write, code, holder: holderMode });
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

if (holderMode) {
  const parent = process.ppid;
  setInterval(() => {
    try { process.kill(parent, 0); } catch { process.exit(0); }
  }, 500);
}
