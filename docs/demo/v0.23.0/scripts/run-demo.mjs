// Demo v0.23.0 运行脚本（Demo 证据脚本，按 D446 例外，不属于产品与 CI 代码；只用虚构数据）。
// 经真实 HTTP API 走库存与报价路径并记录每一步的真实响应，再用浏览器拍截图。
// 用法：node docs/demo/v0.23.0/scripts/run-demo.mjs <地址> <输出目录> <日期 yyyy-mm-dd> [--no-shots]
// 前提：账套已由 prepare.mjs 与 docs/demo/v0.4.0/scripts/seed-trade.mjs 预置（DEFAULT 公司、期间已开、PARTY/PARTY2、VAT）。
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [address, out, day] = process.argv.slice(2);
const noShots = process.argv.includes("--no-shots");
if (!address || !out || !/^\d{4}-\d{2}-\d{2}$/u.test(day ?? "")) throw new Error("usage: run-demo.mjs <address> <outDir> <yyyy-mm-dd>");
await mkdir(out, { recursive: true });
const span = { from: `${day.slice(0, 4)}-01-01`, to: `${day.slice(0, 4)}-12-31` };
const steps = [];

async function call(method, path, body) {
  const response = await fetch(new URL(path, address), {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: response.status, json };
}
function record(no, what, expect, result, ok, extra) {
  steps.push({ no, what, expect, status: result?.status, ok, ...extra });
  console.log(`${ok ? "OK  " : "FAIL"} ${no} ${what} -> HTTP ${result?.status} ${ok ? "" : JSON.stringify(result?.json).slice(0, 400)}`);
}
const master = (kind, code, data) =>
  call("POST", `/api/v1/trade/${kind}`, { company: "DEFAULT", code, active: true, expectedRevision: 0, kind, data: { name: `虚构 ${code}`, ...span, ...data } });

const stock = await master("tradeProduct", "STOCK", {
  type: "stock", expenseAccount: null, revenueAccount: "4000", inventoryAccount: "1310", cogsAccount: "5000",
  allowedTaxCodes: ["VAT"], defaultDimensions: {},
});
record(1, "新增库存商品 STOCK", "201", stock, stock.status === 201);
const lock = await call("PUT", "/api/v1/trade/tradeProduct/STOCK", {
  company: "DEFAULT", code: "STOCK", active: true, expectedRevision: 1, kind: "tradeProduct",
  data: { name: "虚构 STOCK", ...span, type: "service", expenseAccount: null, revenueAccount: "4000", inventoryAccount: null, cogsAccount: null, allowedTaxCodes: ["VAT"], defaultDimensions: {} },
});
record(2, "把已保存的库存商品改类型", "400 typeLocked", lock, lock.status === 400 && JSON.stringify(lock.json).includes("typeLocked"), { body: lock.json });
const service = await master("tradeProduct", "SERVICE", {
  type: "service", expenseAccount: null, revenueAccount: "4000", allowedTaxCodes: ["VAT"], defaultDimensions: {},
});
record("2b", "新增服务商品 SERVICE（报价用）", "201", service, service.status === 201);

const invoice = (side, party, external, quantity, unitPrice, accountingDate = day) => ({
  company: "DEFAULT", documentId: randomUUID(), side, party, externalInvoice: external, currency: "CNY",
  accountingDate, documentDate: accountingDate, taxDate: accountingDate, orderId: null, priceIncludesTax: false, rounding: "line",
  headerDimensions: {}, matchingException: null,
  lines: [{ lineId: "L1", product: "STOCK", taxCode: "VAT", quantity, unitPrice, discountPercent: "0", taxableCharge: "0", orderLineId: null, dimensions: {} }],
});
async function post(command) {
  const preview = await call("POST", "/api/v1/trade/invoices/preview", command);
  if (preview.status !== 200) return { preview };
  const receipt = await call("POST", "/api/v1/trade/invoices", {
    command, fingerprint: preview.json.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST",
  });
  return { preview, receipt };
}

const buy = invoice("AP", "PARTY", "AP-STOCK-1", "5", "10");
const bought = await post(buy);
record(3, "采购发票：5 件库存商品，预览", "200，入库成本", bought.preview, bought.preview.status === 200, { inventory: bought.preview.json?.inventory });
record(4, "确认过账采购发票", "201，成本层 L1", bought.receipt, bought.receipt?.status === 201, { inventory: bought.receipt?.json?.inventory });

const sell = invoice("AR", "PARTY2", "AR-STOCK-1", "3", "30");
const sold = await post(sell);
record(6, "销售发票：3 件，预览", "200，出库成本与毛利", sold.preview, sold.preview.status === 200, { inventory: sold.preview.json?.inventory });
record(9, "确认过账销售发票", "201，回执含成本", sold.receipt, sold.receipt?.status === 201, { inventory: sold.receipt?.json?.inventory });

const over = await call("POST", "/api/v1/trade/invoices/preview", invoice("AR", "PARTY2", "AR-STOCK-2", "10", "30"));
record(7, "销售发票：10 件（库存只有 2 件），预览", "4xx 库存不足", over, over.status >= 400 && over.status < 500, { body: over.json });
const early = await call("POST", "/api/v1/trade/invoices/preview", invoice("AR", "PARTY2", "AR-STOCK-3", "1", "30", `${day.slice(0, 7)}-01`));
record(8, "销售发票：记账日期取当月 1 日（可能早于入库日）", "若与入库同日则不会被拒；以 body 为准", early, true, { body: early.json });

const inv = await call("GET", "/api/v1/trade/inventory?company=DEFAULT");
record(5, "库存列表", "STOCK 在库 2 件", inv, inv.status === 200, { body: inv.json });
const moves = await call("GET", "/api/v1/trade/inventory/STOCK/movements?company=DEFAULT");
record("5b", "库存移动账", "receipt + issue", moves, moves.status === 200, { body: moves.json });
const layers = await call("GET", "/api/v1/trade/inventory/STOCK/layers?company=DEFAULT");
record("5c", "成本层", "1 层剩余 2 件", layers, layers.status === 200, { body: layers.json });
const recon = await call("GET", "/api/v1/trade/reports/reconciliation?company=DEFAULT");
record(10, "GL 核对", "含存货科目、差异 0", recon, recon.status === 200, { body: recon.json });

async function openItems() {
  const r = await call("GET", "/api/v1/trade/open-items?company=DEFAULT&limit=100");
  return { r, rows: r.json?.items ?? [] };
}
async function cancel(external, no) {
  const { r, rows } = await openItems();
  const item = rows.find((row) => JSON.stringify(row).includes(external));
  if (!item) { record(no, `取消 ${external}`, "找到未结项", r, false, { note: "open item not found", sample: rows[0] }); return {}; }
  const command = {
    company: "DEFAULT", actionId: randomUUID(), accountingDate: day, documentDate: day, taxDate: day,
    kind: "cancel", itemId: item.itemId ?? item.id, revision: item.revision, relatedRevision: null, reason: "Fictional cancellation",
  };
  const preview = await call("POST", "/api/v1/trade/actions/preview", command);
  if (preview.status !== 200) return { preview };
  const done = await call("POST", "/api/v1/trade/actions", { command, fingerprint: preview.json.fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" });
  return { preview, done };
}
const wrongOrder = await cancel("AP-STOCK-1", 11);
if (wrongOrder.preview) record(11, "先取消采购发票（有后续销售）", "预览被拒", wrongOrder.preview, wrongOrder.preview.status >= 400 && wrongOrder.preview.status < 500, { body: wrongOrder.preview.json });
const cancelSell = await cancel("AR-STOCK-1", "12a");
if (cancelSell.done) record("12a", "取消销售发票", "2xx", cancelSell.done, cancelSell.done.status < 300, { body: cancelSell.done.json });
else if (cancelSell.preview) record("12a", "取消销售发票（预览被拒）", "2xx", cancelSell.preview, false, { body: cancelSell.preview.json });
const cancelBuy = await cancel("AP-STOCK-1", "12b");
if (cancelBuy.done) record("12b", "再取消采购发票", "2xx", cancelBuy.done, cancelBuy.done.status < 300, { body: cancelBuy.done.json });
else if (cancelBuy.preview) record("12b", "再取消采购发票（预览被拒）", "2xx", cancelBuy.preview, false, { body: cancelBuy.preview.json });
const inv0 = await call("GET", "/api/v1/trade/inventory?company=DEFAULT");
record("12c", "取消后库存", "在库 0", inv0, inv0.status === 200, { body: inv0.json });

const bd = await call("GET", "/api/v1/trade/business-day");
record(13, "服务器业务日", "200", bd, bd.status === 200, { body: bd.json });
const businessDay = bd.json?.day ?? bd.json?.businessDay ?? day;
const until = new Date(Date.parse(`${businessDay}T00:00:00Z`) + 14 * 86400000).toISOString().slice(0, 10);
const quote = {
  company: "DEFAULT", quoteId: "Q-DEMO-1", party: "PARTY2", currency: "CNY", quoteDate: businessDay, validUntil: until,
  priceIncludesTax: false, rounding: "line",
  lines: [{ lineId: "L1", product: "SERVICE", taxCode: "VAT", quantity: "2", unitPrice: "100", discountPercent: "0", taxableCharge: "0" }],
};
const qp = await call("POST", "/api/v1/trade/quotes/preview", quote);
record("13a", "报价预览", "200", qp, qp.status === 200, { body: qp.json });
const qc = await call("POST", "/api/v1/trade/quotes", quote);
record("13b", "保存报价", "201，状态 open", qc, qc.status === 201, { body: qc.json });
const cv = await call("POST", "/api/v1/trade/quotes/Q-DEMO-1/convert", { company: "DEFAULT", orderId: "Q-DEMO-1", orderDate: businessDay });
record(14, "转为销售订单", "201", cv, cv.status === 201, { body: cv.json });
const cv2 = await call("POST", "/api/v1/trade/quotes/Q-DEMO-1/convert", { company: "DEFAULT", orderId: "Q-DEMO-2", orderDate: businessDay });
record("14b", "再次转换同一报价", "4xx（只能转一次）", cv2, cv2.status >= 400 && cv2.status < 500, { body: cv2.json });
const ql = await call("GET", "/api/v1/trade/quotes?company=DEFAULT&limit=50");
record("14c", "报价列表", "Q-DEMO-1 已转订单", ql, ql.status === 200, { body: ql.json });

await writeFile(join(out, "demo-log.json"), JSON.stringify(steps, null, 2));
if (noShots) process.exit(steps.some((s) => !s.ok) ? 1 : 0);

const { chromium } = await import("playwright");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const shots = [];
const pages = [
  ["inventory", "#/inventory?company=DEFAULT"],
  ["quotes", "#/trade-quotes?company=DEFAULT"],
  ["invoices", "#/trade-invoices?company=DEFAULT"],
  ["reports", "#/trade-reports?company=DEFAULT"],
  ["adjustments", "#/trade-adjustments?company=DEFAULT"],
];
for (const [lang, theme] of [["zh", "red"], ["en", "green"]])
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    await context.addInitScript((value) => window.localStorage.setItem("erp.workspace.preferences.v1", value), JSON.stringify({ language: lang, theme, teaching: true }));
    for (const [name, hash] of pages) {
      if (width === 390 && name !== "inventory") continue;
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      page.on("response", (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()} ${new URL(r.url()).pathname}`));
      await page.goto(`${address}/${hash}`);
      await page.waitForTimeout(1500);
      const info = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        theme: document.querySelector(".workspace")?.dataset.theme,
        heading: document.querySelector(".page-header h2")?.textContent?.trim(),
        overflowPx: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      const file = `${name}-${lang}-${theme}-${width}.png`;
      await page.screenshot({ path: join(out, file), fullPage: true });
      shots.push({ file, hash, width, ...info, errors });
      console.log("shot", file, JSON.stringify(info), errors.length ? errors : "");
      await page.close();
    }
    await context.close();
  }
await browser.close();
await writeFile(join(out, "shots-log.json"), JSON.stringify(shots, null, 2));
process.exit(steps.some((s) => !s.ok) ? 1 : 0);
