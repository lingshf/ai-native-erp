# 银行对账单流程图：总图（FG-26，v0.43.0 候选）

页面：`#/bank-statements`（侧栏“总账与结账”组，在“银行存款余额调节表”之后，侧栏名“银行对账单”）。登记银行账户，导入 CSV v1 对账单，与总账的银行凭证一对一匹配，对差异过账调整或更正，最后完成对账。与既有的 FA-6 [银行存款余额调节表](bank-reconciliation-flow.md)（`#/bank-reconciliation`）是两个页面，后者不变，两者之间没有跳转与预填。文字说明见[银行对账单](../user/bank-statements.md)；与代码不一致时以代码和测试为准。细节图见[银行对账单：细节](bank-statements-detail-flow.md)。

分三个子任务发布：FG26-A（登记、导入、作废，[#955](https://github.com/lingshf/ai-native-erp/pull/955)）、FG26-B（匹配与只读对账，[#964](https://github.com/lingshf/ai-native-erp/pull/964)）、FG26-C（调整、更正、冲销、完成、重新打开与 ✦，[#973](https://github.com/lingshf/ai-native-erp/pull/973)）。

## 总图

```mermaid
flowchart TD
  N[侧栏 银行对账单] --> L[对账单列表]
  L --> A[登记银行账户]
  L --> I[导入页 选账户]
  I --> P[预览 CSV]
  P --> E{有错误?}
  E -- 是 --> X[列出问题 改正后重来]
  E -- 否 --> C[确认导入]
  C --> D[对账单详情]
  D --> M[自动匹配 或 手动匹配]
  M --> J[调整 更正 冲销]
  J --> R[对账汇总 差额为 0]
  R --> F[完成对账]
  F --> O[重新打开]
  D --> V[作废]
```

## 页面与地址

```mermaid
flowchart TD
  A["/bank-statements"] --> B["?bankAccount= 按账户筛选"]
  A --> C["/bank-statements/import"]
  C --> D["?bankAccount= 预选账户"]
  A --> E["/bank-statements/:id"]
  E --> F["?page= 行分页"]
  G[导入成功] --> E
```

## 状态

```mermaid
flowchart TD
  A[未完成] -- 完成对账 --> B[已完成]
  B -- 重新打开 须写原因 --> A
  B -- 已有匹配失效 --> C[已完成 有失效]
  A -- 作废 --> D[已作废]
```

对账单号 1–40 位可打印 ASCII，永久占用（含已作废的）；重新导入时可填“替代的已作废编号”（可选）。作废只对该账户**最新**的、没有有效匹配与调整的未完成对账单可用；已作废的对账单不能恢复，重新导入须换新的对账单号。重新打开只对该账户最新的已完成对账单可用。
