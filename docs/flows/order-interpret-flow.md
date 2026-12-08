# 订单的 ✦ AI 解读流程图（AI-16，v0.33.0）

页面：`#/trade-orders`。“✦ AI 解读这张订单 / ✦ Interpret this order”在订单详情顶部，出现在“查询订单”结果和保存后的“已保存订单”两处。**只读：不开票、不改订单。**图中文字取自界面中文标签；与代码不一致时以代码和测试为准。文字说明见[贸易](../user/trade.md)、[AI 功能](../user/ai.md)。订单页本身的流程见[订单页流程](trade-order-flow.md)。

## 总图

```mermaid
flowchart TD
  A[查询订单 结果] --> C[订单详情]
  B[保存订单后 已保存订单] --> C
  C --> D[顶部 ✦ AI 解读这张订单]
  D --> E[浏览器请求 外层有 company month scope]
  E --> E2[scope 内只带 tradeOrder 与 orderId]
  E --> F[服务端读取订单与开票数量]
  F --> G[白名单上下文]
  G --> H[交给 AI]
  H --> I[解读面板 只读]
  I --> J[Esc 只关面板 焦点回 ✦]
```

## 细节：发送的白名单

```mermaid
flowchart TD
  A[顶层] --> B[方向 币种 订单日期 价格含税 舍入 是否 AI 填入]
  A --> C[净额 税额 价税合计]
  A --> D[开票状态 行数 省略行数]
  E[每行 至多 10 行] --> F[行号 数量 单价 折扣 %]
  E --> G[净额 税额 价税合计]
  E --> H[已开票 已贷项 未开票 数量]
  I[不发送] --> J[订单号 伙伴 商品 税码]
  I --> K[行 id 命令哈希 记录时间]
  I --> L[发票 贷项 的号码与 id]
```

## 细节：未开票数量与开票状态

```mermaid
flowchart TD
  A[已开票数量 已扣贷项] --> C[未开票 = 数量 减 已开票]
  B[订单行数量] --> C
  C --> D{开票状态}
  D -- 所有行已开票数量为 0 --> E[未开票]
  D -- 所有行已开票不少于订单数量 --> G[已开完]
  D -- 其他 --> F[部分开票]
  C --> H[解读用 orderLineRemaining 订单页用 orderLineRemainingMicros]
  D --> I[开票状态 tradeOrderInvoicingStatus 解读与存储层共用]
```

## 细节：错误、顺序与教学模式

```mermaid
flowchart TD
  A[未知订单 或 他公司订单] --> B[404 不调用 AI]
  C[超过 10 行] --> D[只发前 10 行 加省略行数]
  D --> E[演示 AI 写 另有 N 行见页面表格]
  F[演示 AI 回答] --> G[方向 价税合计 开票状态 各行未开票数量]
  H[教学模式打开] --> I[再讲 订单不过账 开票才确认 部分开票 含税与不含税]
  J[切换订单或公司] --> K[按钮按订单重建]
```

来源：`web/src/trade-orders/order-interpret-button.tsx`、`order-view.tsx`；`core/src/contracts/trade-order-remaining.ts`；PR #747、#748。
