# 外币流程（FX-01～FX-13b）

页面：`#/fx-rates`（汇率）、`#/fx-revaluations`（汇率重估）、各贸易页的币种下拉。图中名称取自界面中文标签；与代码不一致时以代码和测试为准。用户说明见[外币](../user/foreign-currency.md)。

## 总图

```mermaid
flowchart TD
  A[登记币种] --> B[录入即期汇率]
  B --> C[汇兑设置: 4 个科目]
  C --> D[选币种录入单据]
  D --> E[预览: 汇率行 + 会计币金额]
  E --> F[确认过账]
  F --> G[外币未结项]
  G --> H[结算: 已实现损益]
  G --> I[汇率重估: 未实现]
  I --> J[取消重估]
  G --> K[账龄: 会计币列]
```

## 单据预览与汇率

```mermaid
flowchart TD
  A[选外币] --> B{有当日即期汇率?}
  B -- 否 --> C[提示 + 去录入汇率]
  B -- 是 --> D[预览汇率行]
  D --> E[确认]
  E --> F{汇率被更正?}
  F -- 是 --> G[自动重新预览并提示]
  F -- 否 --> H[按预览汇率入账]
```

## 汇率重估

```mermaid
flowchart TD
  A[选范围与日期] --> B[预览 100 行/页]
  B --> C{预览为空?}
  C -- 是 --> X[确认不可点]
  C -- 否 --> D[确认重估]
  D --> E{指纹一致?}
  E -- 否 --> F[汇率已变: 重新预览]
  E -- 是 --> G[写重估凭证与行]
  G --> H[历史: 有效]
  H --> I[取消: 预览冲销]
  I --> J[确认取消]
```

来源：`fx-revaluation/*`、`fx-revaluations*.test.tsx`、`core/src/domain/fx-revaluation.ts:14`（每张凭证最多 500 行）。“总账科目”范围当前总是空（`fx-revaluation-objects.ts:93-94`）。
