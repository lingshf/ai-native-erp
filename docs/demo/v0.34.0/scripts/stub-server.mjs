// Loopback stub of the ERP API for the runner rehearsal (D1022 ①; release docs, not product code). Env: ERP_PORT, STUB_LOG (JSON-lines
// request log), STUB_STEAL_AFTER=<n> (after the n-th write the stub gives its port to a holder process, so the runner's owner check must fail), STUB_EXIT_AFTER=<n> (the stub exits after the n-th write and nobody listens any more).
// Rules copied from the product, so a seed that the real API would reject is rejected here too:
//   trade-inventory-lines.ts:18  AP lines need an expense or stock product, AR lines a service or stock product -> 400 api.error.tradeDocument.product
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

const port = Number(process.env.ERP_PORT);
const logFile = process.env.STUB_LOG;
const stealAfter = Number(process.env.STUB_STEAL_AFTER ?? 0);
const exitAfter = Number(process.env.STUB_EXIT_AFTER ?? 0);
const holderMode = process.argv.includes("--holder");

const log = (entry) => logFile && appendFileSync(logFile, `${JSON.stringify(entry)}\n`);
const products = new Map();
let requests = 0;
let writes = 0;

const productError = (side, product) => {
  const data = products.get(product);
  const allowed = side === "AP" ? Boolean(data?.expenseAccount || data?.inventoryAccount) : Boolean(data?.revenueAccount);
  return allowed ? null : { fieldErrors: [{ path: "lines.0.product", messageKey: "api.error.tradeDocument.product" }] };
};

function route(method, path, body) {
  if (method === "GET" && path === "/") return [200, {}];
  if (method === "GET" && path === "/api/v1/ai/status") return [200, { provider: "demo", modes: ["interpret"] }];
  if (method === "POST" && /^\/api\/v1\/trade\/tradeProduct$/u.test(path)) products.set(body.code, body.data);
  if (method === "POST" && path === "/api/v1/trade/invoices/preview") {
    const error = body.lines.map((line) => productError(body.side, line.product)).find(Boolean);
    return error ? [400, error] : [200, { fingerprint: "f".repeat(64), calculation: { gross: "1130" } }];
  }
  if (method === "POST" && path === "/api/v1/trade/invoices") return [201, { journalIds: ["J-STUB-1"] }];
  return [method === "GET" ? 404 : 200, {}];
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
