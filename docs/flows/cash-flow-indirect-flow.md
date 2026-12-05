# 现金流量表补充资料（间接法）流程图（S39，v0.27.0）

页面：`#/ledger-reports` 的现金流量表视图（`view=cash-flow`，FAMA-11，FA-4；S41 起样例目录直达，带 `month=2026-01`，D936）。图中文字取自界面中文标签；与代码不一致时以代码和测试为准。文字说明见[总账与结账](../user/ledger.md)与[教学样例](../user/teaching-samples.md)。

## 总图

```mermaid
flowchart TD
  A[公司页 样例目录 FA-4 打开] --> B[总账报表 现金流量表视图 一月 调整后]
  H[侧栏 总账报表 报表选现金流量表] --> B
  B --> C[直接法 三类现金流]
  B --> D[补充资料 间接法]
  D --> E[净利润调节到经营现金流]
  E --> F[与直接法并列核对 差额]
  B --> G[✦ AI 解读 含调节过程]
```

## 细节：调节与差额

```mermaid
flowchart TD
  A[净利润] --> B[减 投资筹资损益]
  B --> C[加 非现金投资筹资项 如折旧]
  C --> D[加减 营运资本各组 增加或减少]
  D --> E[经营现金流 间接法]
  E --> F{等于直接法?}
  F -- 是 --> G[差额 0.00]
  F -- 否 --> H[警告 有未分类凭证]
  H --> I[链接 未分类清单]
  I --> J[拆成单类凭证]
  J --> G
  K[选 结账后] --> L[按结账前口径 并标注]
```

来源：`core/src/domain/cash-flow-indirect.ts`；`web/src/ledger-reports/cash-flow-indirect.tsx`；PR #654。
