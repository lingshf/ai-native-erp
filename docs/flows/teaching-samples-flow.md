# 教学样例、沙盒与管理会计流程图（S37）

页面：`#/companies`、`#/management/cvp`、`#/management/budget`、`#/management/segments`、`#/management/variance`。图中按钮名取自界面中文标签；与代码不一致时以代码和测试为准。文字说明见[教学样例](../user/teaching-samples.md)与[管理会计](../user/management-accounting.md)。

## 总图

```mermaid
flowchart TD
  A[公司页] --> B[新建公司]
  B --> C[真实公司]
  B --> D[沙盒公司 练习]
  A --> E[一键生成教学样例]
  E --> F[TBnn 沙盒公司 FA-1]
  F --> G[AI 讲解样例]
  A --> H[顶栏切换公司]
  H --> I[公司页面按 company 打开]
  I --> J[本量利]
  I --> K[标准成本差异]
  I --> L[分摊与部门损益]
  I --> M[预算与实际]
  K --> N[凭证候选 填入凭证页]
  L --> N
```

## 细节：新建与切换公司

```mermaid
flowchart TD
  A[公司页 新建公司] --> B{勾选 沙盒?}
  B -- 是 --> C[沙盒公司 标记不可改]
  B -- 否 --> D[真实公司]
  A --> E[一键生成]
  E --> F[TBnn 取最大加 1]
  F --> G{全部过账?}
  G -- 是 --> H[当月不结账]
  G -- 否 --> I[提示未完成 点再次生成下一家]
  J[顶栏 当前公司] --> K{页面有未保存录入?}
  K -- 否 --> M[地址只留新公司]
  K -- 是 --> L{确认离开?}
  L -- 取消 --> N[留在原公司 草稿保留]
  L -- 确认 --> M
  M --> O[页面重新打开 草稿不带过去]
```

## 细节：标准成本差异（MA 页示例）

```mermaid
flowchart TD
  A[打开差异页] --> B[填标准成本卡与实际数]
  A --> C[载入教材例题 MA-2]
  B --> D[计算]
  C --> D
  D --> E[四项差异 + 有利 不利 持平]
  E --> F[AI 解读 只返回文字]
  E --> G[选 7 个科目]
  G --> H[填入凭证 不保存]
  H --> I{预览规则通过?}
  I -- 否 --> J[提示 分录未能填入]
  I -- 是 --> K[凭证页新草稿]
  K --> L[你保存 预览 确认]
```

## 细节：预算与实际

```mermaid
flowchart TD
  A[打开预算页] --> B[选月份]
  B --> C[读取预算 实际 差异]
  C --> D[编辑预算格]
  C --> E[AI 起草预算]
  E --> F[候选填入表格 未保存]
  F --> D
  D --> G[保存预算 整月替换]
  G --> H{修订号一致?}
  H -- 否 --> I[冲突提示 输入保留 重新载入]
  H -- 是 --> J[修订号加一 差异按已保存预算]
  J --> K[AI 解读差异]
  D --> L[离开 有未保存修改]
  L --> M[确认后放弃]
```

## 一键生成 7 个样例（FAMA-09，v0.26.0）

```mermaid
flowchart TD
  A[一键生成教学样例公司] --> B[TBnn: FA-1 FA-3 MA-4]
  A --> C[TBnn+1: FA-2]
  A --> D[TBnn+2: MA-3]
  B --> E{中途失败?}
  C --> E
  D --> E
  E -- 是 --> F[列出已完成公司 再点从下一个继续]
  E -- 否 --> G[7 行样例目录]
  G --> H[✦ 讲解这个例子]
  G --> I[MA-1 MA-2 打开 预填数字]
```

来源：#637；`core/src/textbook/catalogue.ts`。

## 样例目录扩展到 10 行（FAMA-11、12、13，v0.27.0）

```mermaid
flowchart TD
  A[公司页 样例目录 10 行] --> B[账内样例 6 个]
  A --> C[计算器样例 4 个]
  B --> D[FA-1 FA-3 FA-4 MA-4 宿主 TBnn]
  B --> E[FA-2 宿主 TBnn+1]
  B --> F[MA-3 宿主 TBnn+2]
  C --> G[MA-1 本量利]
  C --> H[MA-2 差异]
  C --> I[MA-5 弹性预算]
  C --> J[MA-6 资本预算]
  D --> K[FA-4 打开 到报表页]
```

一键生成仍是 3 家公司；新增 3 个样例没有增加公司。弹性预算与资本预算见[budget-calculators-flow](budget-calculators-flow.md)，FA-4 见[cash-flow-indirect-flow](cash-flow-indirect-flow.md)。

## 样例目录扩展到 12 行（FAMA-14、15，v0.28.0）

```mermaid
flowchart TD
  A[公司页 样例目录 12 行] --> B[账内样例 7 个]
  A --> C[计算器样例 5 个]
  B --> D[FA-1 FA-3 FA-4 MA-4 宿主 TBnn]
  B --> E[FA-2 FA-5 宿主 TBnn+1]
  B --> F[MA-3 宿主 TBnn+2]
  C --> G[MA-1 MA-2 MA-5 MA-6]
  C --> H[MA-7 作业成本法]
  E --> I[FA-5 打开 到比率分析视图]
  H --> J[MA-7 打开 预填计算器]
```

一键生成仍是 3 家公司；新增的 FA-5 复用 FA-2 的公司，MA-7 是计算器样例，都没有增加公司。FA-5 见[ratio-analysis-flow](ratio-analysis-flow.md)，MA-7 见[activity-costing-flow](activity-costing-flow.md)。S41 起（FAMA-16，D936）FA-5 的“打开”带 `month=2026-01`，直接落在一月的比率分析；FA-3、FA-4 同样直达一月的现金流量表视图。

## 样例目录扩展到 16 行（FAMA-16、17、18、19，v0.29.0–v0.30.0）

```mermaid
flowchart TD
  A[公司页 样例目录 16 行] --> B[账内样例 7 个]
  A --> C[计算器样例 9 个]
  B --> D[FA-1 FA-3 FA-4 MA-4 宿主 TBnn]
  B --> E[FA-2 FA-5 宿主 TBnn+1]
  B --> F[MA-3 宿主 TBnn+2]
  C --> G[MA-1 MA-2 MA-5 MA-6 MA-7]
  C --> H[FA-6 MA-8 v0.29.0]
  C --> I[FA-7 MA-9 v0.30.0]
  H --> J[打开 预填计算器]
  I --> J
```

一键生成仍是 3 家公司；FA-6、MA-8、FA-7、MA-9 都是计算器样例，不占公司；“打开”带 `?sample=`，页面读取一次后从地址里去掉。见[bank-reconciliation-flow](bank-reconciliation-flow.md)、[process-costing-flow](process-costing-flow.md)、[bad-debt-allowance-flow](bad-debt-allowance-flow.md)、[special-order-flow](special-order-flow.md)。

## 样例目录扩展到 18 行与公司状态（FAMA-20、21，TBLINK-01，COMPANY-SWITCHER-01，v0.31.0）

```mermaid
flowchart TD
  A[公司页 样例目录 18 行] --> B[账内样例 7 个]
  A --> C[计算器样例 11 个]
  C --> D[FA-8 MA-10 v0.31.0]
  D --> E[打开 预填计算器]
  A --> F{目标公司已确定?}
  F -- 否 --> G[打开 是禁用按钮 并有提示]
  F -- 是 --> H1{目标是教学沙盒?}
  H1 -- 是 --> H[打开 是带 company 的链接]
  H1 -- 否 普通公司 --> H2[计算器样例的打开保持禁用 并说明 不跳到其他公司]
  I[地址 company] --> J{公司状态}
  J -- 加载中 --> K[正在加载公司 role status]
  J -- 已读页未找到 仍有下一页 --> L[公司 X 不在已加载的页中 加载更多 可能存在也可能不存在]
  J -- 全部页读完仍没有 --> M[不存在 role alert 选择公司]
  J -- 加载失败 --> N[重试]
```

一键生成仍是 3 家公司；FA-8、MA-10 是计算器样例，不占公司。公司确定前不退回默认公司或第一家公司。见[inventory-costing-flow](inventory-costing-flow.md)、[make-or-buy-flow](make-or-buy-flow.md)。

## 样例目录扩展到 22 行（FAMA-22、23、24、25，v0.32.0）

新增四行都是计算器样例（不占公司，一键生成仍是 3 家公司）：FA-9 → `#/inventory-write-down`，MA-11 → `#/management/keep-or-drop`，MA-12 → `#/management/product-mix`，FA-10 → `#/profit-appropriation`。

```mermaid
flowchart TD
  A[公司页 样例目录 22 行] --> B{选择样例}
  B -- FA-9 --> C[存货跌价准备页 ?sample=FA-9]
  B -- MA-11 --> D[亏损产品是否停产页 ?sample=MA-11]
  B -- MA-12 --> E[产品组合页 ?sample=MA-12]
  B -- FA-10 --> F[利润分配页 ?sample=FA-10]
  C --> G[读取一次后从地址里去掉]
  D --> G
  E --> G
  F --> G
  G --> H[计算器预填 只计算 不读账]
```

## 样例目录扩展到 23 行（FAMA-26，v0.33.0）

新增一行 MA-13 是计算器样例（不占公司，一键生成仍是 3 家公司）：MA-13 → `#/management/investment-center`。

```mermaid
flowchart TD
  A[公司页 样例目录 23 行] --> B[MA-13 打开]
  B --> C[投资中心页 ?sample=MA-13]
  C --> D[读取一次后从地址里去掉]
  D --> E[计算器预填 只计算 不读账]
  F[投资中心页 载入教学样例 MA-13] --> E
```

流程图见 [investment-center-flow](investment-center-flow.md)。
