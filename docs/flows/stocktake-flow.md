# 盘点与退货流程（INV-09～INV-19）

页面：`#/inventory?company=…&view=counts[&count=…]`（盘点）；退货在 `#/trade-adjustments`（预付、贷项与专用纠错）。图中名称取自界面中文标签；与代码不一致时以代码和测试为准。用户说明见[库存与成本](../user/inventory.md)第 5、9 节。

## 盘点总图

```mermaid
flowchart TD
  A[库存 | 盘点页签] --> B[列表: 按状态筛选]
  B --> C[新建盘点]
  C --> D[载入全部在库商品]
  D --> E[填实盘 Enter 下一行]
  E --> F[提交: 记账面快照]
  F --> G[待批准]
  G --> H[批准并过账]
  G --> I[退回: 必填原因]
  H --> J[已过账]
  J --> K[取消: 冲回]
  I --> L[复制为新草稿]
```

## 批准与取消

```mermaid
flowchart TD
  A[批准] --> B[勾选: 我理解这是模拟批准]
  B --> C[差异汇总 + 凭证预览]
  C --> D{可过账?}
  D -- 否 --> E[按商品列出原因 最多 20 个]
  D -- 是 --> F{差异成本全为 0?}
  F -- 是 --> G[过账无凭证]
  F -- 否 --> H[盘亏借盘亏科目 盘盈贷盘盈科目]
```

## 退货（贷项）

```mermaid
flowchart TD
  A[贷项页选原发票] --> B[库存行: 实物退货]
  B --> C{采购或销售?}
  C -- 采购 --> D[扣原入库层]
  C -- 销售 --> E[按原出库成本退回新层]
  D --> F[预览: 退货成本 毛利影响]
  E --> F
  F --> G[确认]
```

来源：`inventory-counts*.test.tsx`；迁移 029 注释（零成本盘点无凭证，`journal_id` 为空）；`inventory-labels.ts`。

> AI 盘点候选的流程见 [ai-flow.md](ai-flow.md)（AI-11，v0.26.0）。
