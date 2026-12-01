// INV-06 库存页的文案，随本页的懒加载 chunk 下载（入口只增加导航 label `shell.inventory`）。
import { type Language, label } from "./labels.ts";

export const inventoryEn = {
  "inv.title": "Inventory",
  "inv.description":
    "On-hand quantity and value of each stock product, its movement ledger and its open cost layers.",
  "inv.teachingTitle": "Teaching note",
  "inv.teaching":
    "Stock is valued first in, first out (FIFO). Each receipt opens a cost layer; an issue consumes the oldest layers first, so its cost is the cost of those layers. Without a date the page shows the stock now; with a date it adds up the signed movements up to that day.",
  "inv.filter": "Filter inventory",
  "inv.filter.prefix": "Product code starts with",
  "inv.filter.asOf": "As of date",
  "inv.filter.apply": "Apply",
  "inv.filter.clear": "Clear filters",
  "inv.listRefresh": "Refresh list",
  "inv.filterLinkInvalid":
    "The filters in the address are not valid and were ignored; the list shows current stock.",
  "inv.deepLink.company": "No company with this code",
  "inv.company.choose": "Choose a company",
  "inv.deepLink.product": "The product in the address is not a valid code",
  "inv.deepLink.dismiss": "Close",
  "inv.list": "Stock products",
  "inv.listNow": "Stock now",
  "inv.listAsOf": "Stock as of {day}",
  "inv.listEmpty": "This company has no stock products.",
  "inv.listEmptyFiltered": "No stock product matches the filters.",
  "inv.product": "Product",
  "inv.name": "Name",
  "inv.quantity": "On hand",
  "inv.value": "Value",
  "inv.averageCost": "Average unit cost",
  "inv.open": "Open inventory of",
  "inv.detail.title": "Inventory · {product}",
  "inv.detail.close": "Close",
  "inv.detail.notFound": "This company has no stock product with this code.",
  "inv.movements": "Movements",
  "inv.movementsEmpty": "No movements.",
  "inv.date": "Date",
  "inv.kind": "Movement",
  "inv.kind.receipt": "Receipt",
  "inv.kind.issue": "Issue",
  "inv.kind.receipt_reversal": "Receipt reversed",
  "inv.kind.issue_reversal": "Issue reversed",
  "inv.kind.purchase_return": "Purchase return",
  "inv.kind.sales_return": "Sales return",
  "inv.kind.purchase_return_reversal": "Purchase return reversed",
  "inv.kind.sales_return_reversal": "Sales return reversed",
  "inv.kind.count_surplus": "Count surplus",
  "inv.kind.count_shortage": "Count shortage",
  "inv.kind.count_surplus_reversal": "Count surplus reversed",
  "inv.kind.count_shortage_reversal": "Count shortage reversed",
  "inv.source": "Invoice",
  "inv.quantityChange": "Quantity",
  "inv.costChange": "Cost",
  "inv.balanceQuantity": "Balance",
  "inv.balanceValue": "Balance value",
  "inv.layers": "Open cost layers (current, FIFO order)",
  "inv.layersEmpty": "No open cost layers.",
  "inv.layer.receivedOn": "Received",
  "inv.layer.account": "Account",
  "inv.layer.original": "Received qty",
  "inv.layer.originalCost": "Received cost",
  "inv.layer.remaining": "Remaining qty",
  "inv.layer.remainingCost": "Remaining cost",
  "inv.layer.first": "Layer 1: the next issue takes stock from this layer first.",
  "inv.layer.later": "Layer {n}: used only after the {older} older layers are used up.",
} as const;

export const inventoryZh: Record<keyof typeof inventoryEn, string> = {
  "inv.title": "库存",
  "inv.description": "每个库存商品的在库数量与金额、移动账和剩余成本层。",
  "inv.teachingTitle": "教学说明",
  "inv.teaching":
    "库存按先进先出（FIFO）计价：每次入库形成一个成本层，出库先消耗最早的层，出库成本就是这些层的成本。不填日期时显示当前库存；填日期时按截至当天的有符号移动汇总。",
  "inv.filter": "筛选库存",
  "inv.filter.prefix": "商品编码前缀",
  "inv.filter.asOf": "截至日期",
  "inv.filter.apply": "应用",
  "inv.filter.clear": "清除筛选",
  "inv.listRefresh": "刷新列表",
  "inv.filterLinkInvalid": "地址中的筛选条件无效，已忽略；列表显示当前库存。",
  "inv.deepLink.company": "没有此编码的公司",
  "inv.company.choose": "请选择公司",
  "inv.deepLink.product": "地址中的商品编码无效",
  "inv.deepLink.dismiss": "关闭",
  "inv.list": "库存商品",
  "inv.listNow": "当前库存",
  "inv.listAsOf": "截至 {day} 的库存",
  "inv.listEmpty": "本公司没有库存商品。",
  "inv.listEmptyFiltered": "没有符合筛选条件的库存商品。",
  "inv.product": "商品",
  "inv.name": "名称",
  "inv.quantity": "在库数量",
  "inv.value": "在库金额",
  "inv.averageCost": "平均单位成本",
  "inv.open": "查看库存",
  "inv.detail.title": "库存 · {product}",
  "inv.detail.close": "关闭",
  "inv.detail.notFound": "本公司没有此编码的库存商品。",
  "inv.movements": "移动账",
  "inv.movementsEmpty": "没有移动。",
  "inv.date": "日期",
  "inv.kind": "类型",
  "inv.kind.receipt": "入库",
  "inv.kind.issue": "出库",
  "inv.kind.receipt_reversal": "入库冲回",
  "inv.kind.issue_reversal": "出库冲回",
  "inv.kind.purchase_return": "采购退货",
  "inv.kind.sales_return": "销售退货",
  "inv.kind.purchase_return_reversal": "采购退货冲回",
  "inv.kind.sales_return_reversal": "销售退货冲回",
  "inv.kind.count_surplus": "盘盈",
  "inv.kind.count_shortage": "盘亏",
  "inv.kind.count_surplus_reversal": "盘盈冲回",
  "inv.kind.count_shortage_reversal": "盘亏冲回",
  "inv.source": "发票",
  "inv.quantityChange": "数量",
  "inv.costChange": "成本",
  "inv.balanceQuantity": "结余数量",
  "inv.balanceValue": "结余金额",
  "inv.layers": "剩余成本层（当前，按先进先出顺序）",
  "inv.layersEmpty": "没有剩余成本层。",
  "inv.layer.receivedOn": "入库日期",
  "inv.layer.account": "科目",
  "inv.layer.original": "入库数量",
  "inv.layer.originalCost": "入库成本",
  "inv.layer.remaining": "剩余数量",
  "inv.layer.remainingCost": "剩余成本",
  "inv.layer.first": "第 1 层：下一次出库先从这一层取货。",
  "inv.layer.later": "第 {n} 层：前面 {older} 个更早的层用完后才轮到这一层。",
};

export type InventoryKey = keyof typeof inventoryEn;
/** Shared labels this page shows as they are (loading, failure, retry). */
type SharedKey = "master.company" | "master.loading" | "master.error" | "master.retry";
export type InventoryText = (key: InventoryKey | SharedKey, params?: Params) => string;
type Params = Readonly<Record<string, string | number>>;

const resources = { zh: inventoryZh, en: inventoryEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isInventoryKey = (key: string): key is InventoryKey => key in inventoryEn;

/** The page's text function: its own keys, else the shared label. */
export function inventoryText(language: Language): InventoryText {
  return (key, params = {}) =>
    isInventoryKey(key) ? fill(resources[language][key], params) : label(language, key);
}
