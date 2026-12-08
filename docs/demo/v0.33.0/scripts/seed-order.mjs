// Demo v0.33.0 订单预置（虚构数据）：在 seed-trade.mjs 之后，通过真实 HTTP API 保存一张采购订单 PO-DEMO33（两行、未开票），
// 供场景 21 的“AI 解读这张订单”使用。订单本身不过账。写入属于 runner，不在 capture 里。
// 用法：node docs/demo/v0.33.0/scripts/seed-order.mjs http://127.0.0.1:4474 2026-12-07
const [address, day] = process.argv.slice(2);
if (!address || !day) throw new Error("usage: seed-order.mjs <address> <yyyy-mm-dd>");

const line = (lineId, quantity, unitPrice) => ({
  lineId,
  product: "EXPENSE",
  taxCode: "VAT",
  quantity,
  unitPrice,
  discountPercent: "0",
  taxableCharge: "0",
});
const command = {
  company: "DEFAULT",
  orderId: "PO-DEMO33",
  side: "AP",
  party: "PARTY",
  currency: "CNY",
  orderDate: day,
  priceIncludesTax: false,
  rounding: "line",
  lines: [line("OL1", "10", "10"), line("OL2", "4", "25")],
};
const response = await fetch(new URL("/api/v1/trade/orders", address), {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(command),
});
const result = await response.json();
if (!response.ok) throw new Error(`POST /api/v1/trade/orders: ${response.status} ${JSON.stringify(result)}`);
console.log("saved order", command.orderId);
