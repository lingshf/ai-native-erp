# 报价、发票列表与订单列表的 ✦ AI 解读流程图（AI-17、AI-18、AI-19，v0.34.0）

页面：`#/trade-quotes`（报价详情）、`#/trade-invoices`（发票列表）与 `#/trade-orders`（订单列表）。三个入口都**只读**：不转订单、不改报价、不改发票、不开票。图中文字取自界面中文标签；与代码不一致时以代码和测试为准。文字说明见[贸易](../user/trade.md)、[AI 功能](../user/ai.md)。

## 总图

```mermaid
flowchart TD
  A[报价详情标题行 ✦ AI 解读这张报价] --> C[请求 tradeQuote 只带 quoteId]
  B[发票列表卡片头 ✦ AI 解读当前列表] --> D[请求 tradeInvoiceList 带已应用的筛选]
  K[订单列表首行 ✦ AI 解读当前列表] --> L[请求 tradeOrderList 带已应用的筛选]
  C --> E[服务端读取报价]
  D --> F[服务端一条 SQL 聚合]
  L --> F
  E --> G[白名单上下文]
  F --> G
  G --> H[交给 AI]
  H --> I[解读面板 只读]
  I --> J[Esc 只关面板 焦点回 ✦]
```

## 细节：报价发送的白名单

```mermaid
flowchart TD
  A[顶层] --> B[币种 报价日期 有效期至 营业日]
  A --> C[状态 剩余天数]
  A --> D[含税 舍入 是否 AI 起草]
  A --> E[不含税 税额 含税合计 总行数]
  F[每行 至多 10 行] --> G[数量 单价 折扣 金额]
  F --> H[未列出的行数]
  I[不发送] --> J[报价号 客户 产品]
  I --> K[税码 订单号]
```

## 细节：报价状态与错误

```mermaid
flowchart TD
  A[报价] --> B{服务器营业日}
  B -- 已转订单 --> C[已转订单]
  B -- 不晚于有效期至 --> D[有效 剩余天数]
  B -- 晚于有效期至 --> E[已过期]
  E --> F[演示回答 不能再转订单]
  G[未知报价 或 他公司报价] --> H[404 不调用 AI]
  I[教学模式打开] --> J[再讲 会计原理]
```

## 细节：发票列表解读的筛选

```mermaid
flowchart TD
  A[筛选栏输入] --> B{点 应用}
  B -- 否 --> C[不计入解读]
  B -- 是 --> D[写入地址栏]
  D --> E[按钮只读地址栏筛选]
  E --> F[方向 记账日期区间 往来单位]
  F --> G[往来单位只发 是否筛选]
```

## 细节：发送的聚合与币种上限

```mermaid
flowchart TD
  A[按方向与币种分组] --> B[张数 AI 起草张数 含税合计]
  A --> C[未结 已结清 已冲销张数 冲销金额]
  A --> D[未结余额]
  D --> E[未到期]
  D --> F[逾期 1–30 31–60 61–90]
  D --> G[逾期 91 天以上]
  H[币种超过 10 种 含本位币] --> I[拒绝 提示收窄筛选 不调用 AI]
  J[筛选结果为空] --> K[演示回答 当前筛选下没有发票]
  L[不发送] --> M[单据号 往来单位 行明细]
```

## 细节：订单列表解读（AI-19）

```mermaid
flowchart TD
  A[订单列表首行 ✦ 筛选栏之上] --> B{点 应用}
  B -- 否 --> C[不计入解读]
  B -- 是 --> D[写入地址栏]
  D --> E[方向 订单日期区间 往来单位 开票状态]
  E --> F[按方向与币种分组]
  F --> G[张数 AI 起草张数 行数]
  F --> H[净额 税额 价税合计]
  F --> I[未开票 部分开票 全部开票 张数与合计]
  J[币种超过 10 种 含本位币] --> K[范围过大 不调用 AI]
  L[筛选结果为空] --> M[演示回答 当前筛选下没有订单]
  N[不发送] --> O[订单号 往来单位 行明细 逐张金额]
```

来源：`web/src/trade-quotes/quote-interpret-button.tsx`、`web/src/trade-invoices/invoice-list-interpret-button.tsx`、`web/src/trade-orders/order-list-interpret-button.tsx`；`web/src/ai-interpret/interpret-labels-trade-quote.ts`、`interpret-labels-trade-invoice-list.ts`、`interpret-labels-trade-order-list.ts`；PR #754、#762、#767。
