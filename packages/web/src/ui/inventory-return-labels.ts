import type { Language } from "./labels.ts";

type ReturnKey =
  | "boundary"
  | "creditHint"
  | "teaching"
  | "returnTag"
  | "returnCost"
  | "marginEffect"
  | "layerShort"
  | "cancelOrder"
  | "laterCredits"
  | "creditUnsupported";
export type ReturnText = Readonly<Record<ReturnKey, string>>;

// INV-12 (INV-AC-28): imported only by the lazy adjustments route (the shared rejection view takes
// them as props), so neither the entry chunk nor the invoice route carries them (PG-05).
export const returnLabels: Readonly<Record<Language, ReturnText>> = {
  zh: {
    boundary:
      "仅账面记账，不执行银行支付。预收不确认收入或预收税。预付/贷项须显式应用；取消前逐项撤销有效依赖，不自动级联。金额输入整数最小币种单位。预览与确认不调用 AI；点“✦ 解读这项调整”只打开面板，可先查看披露；只有在面板内提交解读请求时，才按披露的白名单字段发送。",
    creditHint:
      "选择原发票并填写原行 ID，仅输入可贷数量；服务器按原价格、税、科目与维度分配，不采用现行价格或税率；库存商品行按实物退货。",
    teaching:
      "取消与反向都生成新凭证，不修改已过账凭证。库存商品退货按入库层或原出库成本冲回存货。",
    returnTag: "实物退货",
    returnCost: "退货成本",
    marginEffect: "毛利影响",
    layerShort: "入库成本层剩余数量不足，无法按此数量退货。",
    cancelOrder: "之后还有涉及相同商品的单据，请从最晚的一张开始逆序取消。",
    laterCredits: "后续贷项",
    creditUnsupported: "库存商品行只能按实物退货做贷项。请在列表中重新选择发票，以识别库存行。",
  },
  en: {
    boundary:
      "Book entries only, not bank execution. Customer advances do not recognize revenue or advance tax. Apply credits/advances explicitly; undo dependencies individually before cancellation. Amounts are integer minor units. Previewing and confirming do not call AI; “✦ Explain this adjustment” only opens a panel where you can review the disclosure first. The disclosed allow-listed fields are sent only when you submit a request in that panel.",
    creditHint:
      "Select the original invoice and its line IDs. Enter only quantities: the server allocates original prices, tax, accounts and dimensions, not current prices or tax rates. Stock product lines are returned as goods.",
    teaching:
      "Cancel and reverse post new journals; posted journals are never edited. Stock lines return at their receipt layer or original issue cost.",
    returnTag: "Physical return",
    returnCost: "Return cost",
    marginEffect: "Margin effect",
    layerShort: "Not enough remains in the receipt layer to return this quantity.",
    cancelOrder: "Later documents move the same products. Cancel them first, latest first.",
    laterCredits: "Later credits",
    creditUnsupported:
      "Stock lines can only be credited as a physical return. Reselect the invoice from the list so its stock lines are recognized.",
  },
};
