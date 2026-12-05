# 弹性预算与资本预算流程图（S39，v0.27.0）

页面：`#/management/flexible-budget`（MA-5，FAMA-12）、`#/management/capital-budgeting`（MA-6，FAMA-13）。两页都**只在浏览器里计算，不读账，不生成凭证**。图中文字取自界面中文标签；与代码不一致时以代码和测试为准。文字说明见[管理会计](../user/management-accounting.md)。

## 总图

```mermaid
flowchart TD
  A[公司页 样例目录] --> B[MA-5 打开]
  A --> C[MA-6 打开]
  N[侧栏 只读报表] --> D[弹性预算页]
  N --> E[资本预算页]
  B --> D
  C --> E
  D --> F[两张结果表]
  E --> G[结果与逐年表]
  F --> H[✦ AI 解读]
  G --> H
  H --> I[只返回文字 不写库]
```

## 细节：弹性预算（MA-5）

```mermaid
flowchart TD
  A[打开弹性预算页] --> B[填 14 项输入]
  A --> C[载入教学样例 MA-5]
  C --> B
  B --> D{全部合规?}
  D -- 空项 --> E[不报错 不出表]
  D -- 越界 --> F[框下写原因 清空结果]
  D -- 是 --> G[弹性预算对比表]
  D -- 是 --> H[制造费用差异表]
  G --> I[判定: 有利 不利 持平]
  H --> I
  I --> J[✦ 让 AI 解读这些差异]
  J --> K[服务端重算 两张表交给 AI]
```

## 细节：资本预算（MA-6）

```mermaid
flowchart TD
  A[打开资本预算页] --> B[填投资 折现率]
  B --> C[填 1 到 30 年现金流]
  A --> D[载入教学样例 MA-6]
  D --> B
  C --> E{全部合规?}
  E -- 否 --> F[框下写原因 清空结果]
  E -- 是 --> G[NPV PI 现值合计]
  G --> H[静态与折现回收期]
  G --> I{现金流变号一次?}
  I -- 是 --> J[IRR 显示 两位小数]
  I -- 否 --> K[IRR 不适用 写原因]
  H --> L{期内回收?}
  L -- 否 --> M[期内未回收]
  G --> N[✦ 让 AI 解读这项投资]
```

来源：`core/src/contracts/flexible-budget.ts`、`capital-budgeting.ts`；`web/src/management/`；PR #651、#653。
