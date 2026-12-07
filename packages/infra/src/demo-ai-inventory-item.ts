import type { InventoryItemContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Kind = InventoryItemContext["movementsByKind"][number]["kind"];
type Layer = InventoryItemContext["layers"][number];

/** The answer limit less the rest of the longest answer, principles included (D990, D999). */
const kindsRoom: Record<DemoLanguage, number> = { zh: 470, en: 300 };
const layersRoom: Record<DemoLanguage, number> = { zh: 440, en: 300 };

/** The inventory page's own movement kind names (web inventory-labels.ts). */
const kindNames: Record<Kind, Record<DemoLanguage, string>> = {
  receipt: { zh: "入库", en: "receipts" },
  issue: { zh: "出库", en: "issues" },
  receipt_reversal: { zh: "入库冲回", en: "receipts reversed" },
  issue_reversal: { zh: "出库冲回", en: "issues reversed" },
  purchase_return: { zh: "采购退货", en: "purchase returns" },
  sales_return: { zh: "销售退货", en: "sales returns" },
  purchase_return_reversal: { zh: "采购退货冲回", en: "purchase returns reversed" },
  sales_return_reversal: { zh: "销售退货冲回", en: "sales returns reversed" },
  count_surplus: { zh: "盘盈", en: "count surpluses" },
  count_shortage: { zh: "盘亏", en: "count shortages" },
  count_surplus_reversal: { zh: "盘盈冲回", en: "count surpluses reversed" },
  count_shortage_reversal: { zh: "盘亏冲回", en: "count shortages reversed" },
};

function kindItem(language: DemoLanguage, entry: InventoryItemContext["movementsByKind"][number]) {
  const { count, quantity, value } = entry;
  const name = kindNames[entry.kind][language];
  if (language === "zh")
    return `${name} ${count} 笔，数量 ${demoAmount(quantity)}，金额 ${demoAmount(value)}`;
  return `${name} ${count}, quantity ${demoAmount(quantity)}, value ${demoAmount(value)}`;
}

function layerItem(language: DemoLanguage, layer: Layer) {
  const left = `${demoAmount(layer.remainingQuantity)} / ${demoAmount(layer.remainingCost)}`;
  if (language === "zh") return `${layer.receivedOn} 入账的一层剩 ${left}`;
  return `${left} left from ${layer.receivedOn}`;
}

function balanceText(language: DemoLanguage, { asOf, balance, currency }: InventoryItemContext) {
  const { quantity, value, averageCost } = balance;
  const [shownQuantity, shownValue] = [demoAmount(quantity), demoAmount(value)];
  if (language === "zh") {
    const average = averageCost
      ? `平均单位成本 ${demoAmount(averageCost)}`
      : "没有结存，无平均成本";
    return `${asOf ? `截至 ${asOf}，` : "目前"}结存数量 ${shownQuantity}，金额 ${shownValue} ${currency}，${average}。`;
  }
  const average = averageCost ? `average cost ${demoAmount(averageCost)}` : "no average cost";
  return `${asOf ? `As of ${asOf}` : "Now"} the balance is ${shownQuantity} units worth ${shownValue} ${currency}, ${average}.`;
}

function movementsText(language: DemoLanguage, context: InventoryItemContext) {
  if (context.movementCount === 0) return language === "zh" ? "没有收发。" : " No movements.";
  const items = context.movementsByKind.map((entry) => kindItem(language, entry));
  const listed = demoFitted(items, kindsRoom[language], language === "zh" ? "；" : "; ", language);
  if (language === "zh") return `共 ${context.movementCount} 笔收发：${listed}。`;
  return ` ${context.movementCount} movements: ${listed}.`;
}

/** The listed layers, the open ones not sent, the used-up ones, and that they are today's. */
function layersText(language: DemoLanguage, context: InventoryItemContext) {
  const { layers, omittedLayers, exhaustedLayers, asOf } = context;
  const items = layers.map((layer) => layerItem(language, layer));
  const listed = demoFitted(items, layersRoom[language], language === "zh" ? "；" : "; ", language);
  if (language === "zh")
    return [
      layers.length ? `先进先出，现存成本层：${listed}。` : "目前没有剩余成本层。",
      omittedLayers > 0 ? `另有 ${omittedLayers} 个成本层未发送。` : "",
      exhaustedLayers > 0 ? `${exhaustedLayers} 个成本层已用完。` : "",
      asOf ? "成本层是当前状态，没有回溯到该日。" : "",
    ].join("");
  return [
    layers.length ? ` FIFO layers now: ${listed}.` : " No cost layers are left.",
    omittedLayers > 0 ? ` ${omittedLayers} more open layers were not sent.` : "",
    exhaustedLayers > 0 ? ` ${exhaustedLayers} layers are used up.` : "",
    asOf ? " The layers are current, not rolled back to that day." : "",
  ].join("");
}

const principles: Record<DemoLanguage, string> = {
  zh: "会计原理：先进先出（FIFO）——出库先耗用最早的成本层，结存由最近的成本层组成；平均单位成本 = 结存金额 ÷ 结存数量；销售退货按原出库成本重新入库，形成新的成本层。",
  en: "Accounting principles: first in, first out (FIFO) — issues use the oldest cost layer first, so the balance is made of the latest layers; average cost = balance value ÷ balance quantity; a sales return re-enters stock at its original issue cost as a new layer.",
};

/**
 * AI-15 (D995): the demo interpretation of one inventory item, quoting its balance, each kind of
 * movement and its current FIFO layers; long lists keep what fits and name the rest (D999).
 */
export function demoInventoryItem(context: InventoryItemContext): Script {
  const body = (language: DemoLanguage) =>
    `${balanceText(language, context)}${movementsText(language, context)}${layersText(language, context)}`;
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这项存货的数字填进来，不是真实分析。${body("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with this item's numbers filled in, not a real analysis. ${body("en")}`,
      principles: principles.en,
    },
  };
}
