# 所得税费用与递延所得税流程图（FA-11，FAMA-28，v0.35.0）

页面：`#/deferred-tax`（侧栏“总账与结账”组）。页面**只在浏览器里计算，不读账，不写账，不生成凭证**。图中文字取自 PR #769 正文的界面描述；与代码不一致时以代码和测试为准。文字说明见[总账](../user/ledger.md)。

## 总图

```mermaid
flowchart TD
  A[公司页 样例目录 FA-11 打开] --> C[所得税页 预填样例]
  N[侧栏 所得税费用与递延所得税] --> O[所得税页 空表]
  C --> D[输入 税率 利润总额 不可扣除费用 免税收入]
  O --> D
  D --> E[暂时性差异 1 到 5 行]
  E --> F{全部合规?}
  F -- 否 --> G[错误写在该行 ✦ 禁用]
  F -- 是 --> H[结果 差异表 DTA DTL 与本期变动]
  H --> I[利润总额调整为应纳税所得额]
  I --> J[当期 递延 所得税费用]
  J --> K[分录预览 不记账]
  K --> L[✦ 解读这笔所得税]
```

## 细节：应纳税所得额与结果

```mermaid
flowchart TD
  A[利润总额] --> B[加 不可扣除费用 减 免税收入]
  B --> C[加减 暂时性差异]
  C --> D{应纳税所得额}
  D -- 小于 0 --> E[提示 亏损结转不在本页范围]
  D -- 其余 --> F[当期所得税]
  F --> G[递延所得税]
  G --> H[所得税费用]
  H --> I[净利润 实际税负率 税率核对]
```

## 细节：输入错误与 AI 范围

```mermaid
flowchart TD
  A[item 重复] --> B[错误在该行 role=alert]
  B --> C[✦ 禁用 并说明原因]
  D[请求 deferredTax 带 inputs] --> E[服务端同一函数重算]
  E --> F[发给 AI 面板披露]
  G[多余字段 夹带结果] --> H[400 不调用 AI]
```

来源：PR #769 正文“用户可见变化”；`core/src/contracts/deferred-tax.ts`、`ai-interpret-scopes/deferred-tax.ts`；`web/src/` 中的 `DeferredTax.tsx` 与 `use-deferred-tax.ts`（路径取自 #769 正文的“web 拆分”）。
