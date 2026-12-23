# 公允价值计量与投资组合风险流程图（v0.53.0 候选）

FA-40 / FAMA-82（D1321）与 MA-38 / FAMA-83（D1322）。页面 `#/fair-value-measurement`（财务会计专题 → 金融工具与长期投资）与 `#/management/portfolio-risk`（管理会计 → 预算与规划）：都只在浏览器里计算，不读账簿，不生成凭证。字段与样例见[财务会计总账](../user/ledger.md)与[管理会计](../user/management-accounting.md)。

## 公允价值计量（FA-40）

```mermaid
flowchart TD
  A[侧栏 财务会计专题] --> B[金融工具与长期投资]
  B --> C[公允价值计量 页面]
  C --> D[主要市场 无 A B]
  C --> E[市场 A B 价格 交易费 运输费]
  D --> F{字段有效?}
  E --> F
  F -->|否| G[字段旁写原因 结果隐藏 ✦ 阻断]
  F -->|是| H{净额均为正?}
  H -->|否| I[不适用 net_not_positive]
  H -->|是| J{无主要市场 且净额相等?}
  J -->|是| K[不适用 markets_tied]
  J -->|否| L[表 两个市场的比较 N 与 F]
  L --> M[表 公允价值计量 所用市场与 FV]
  M --> N[论断 四种依据]
  N --> O[✦ 解读 只读]
  O --> P[改输入后 提示输入已更改]
```

要点：

- 每个市场的净额 N = 价格 − 交易费用 − 运输费用；扣除运输费用后的价格 F = 价格 − 运输费用。选了主要市场就用它的 F；没选则用净额较高的最有利市场。
- 整组规则只在所有字段合法时检查：先查净额为正，再查两个市场是否并列。不满足时只写“先修改输入”，✦ 阻断；HTTP 返回 200 `invalid`，模型调用 0 次。
- 样例 FA-40：无主要市场；A 为 26 / 3 / 2，B 为 25 / 1 / 2；NA 21、NB 22，选市场 B，FV 23，依据“最有利市场但不是价格最高的市场”。

## 投资组合的风险与报酬（MA-38）

```mermaid
flowchart TD
  A[侧栏 管理会计] --> B[预算与规划]
  B --> C[投资组合的风险与报酬 页面]
  C --> D[证券 A B 报酬率与标准差]
  C --> E[投资于 A 的比例 与 相关系数]
  D --> F{输入有效?}
  E --> F
  F -->|否| G[字段旁写原因 结果隐藏 ✦ 阻断]
  F -->|是| H[表 组合的报酬与标准差]
  H --> I[wB 组合报酬率 组合标准差 加权平均标准差]
  I --> J{标准差比较 精确值}
  J --> K[没有分散风险]
  J --> L[低于较低的标准差]
  J --> M[分散了一部分风险]
  K --> N[✦ 解读 只读]
  L --> N
  M --> N
  N --> O[改输入后 提示输入已更改]
```

要点：

- 五个百分数（两种证券的报酬率与标准差、投资于 A 的比例）取 0–100，不带符号；相关系数取 −1 到 1，可带负号，`-0` 读作 0。本页没有整组规则，也没有 `invalid` 回应。
- 组合标准差用整数开方；三种判定按精确值比较，所以显示相同的两个数仍可判为不同。
- 样例 MA-38：组合标准差 12.65，加权平均标准差 16.00，✦ 引用 14.00、12.65、16.00。

## 与代码核对

- 路由与菜单：`packages/web/src/app/routes.ts:57`、`:89`；`packages/web/src/app/navigation.ts:93`、`:158`。
- 整组规则代码：`packages/core/src/contracts/fair-value-measurement-calc.ts:20`（`net_not_positive`、`markets_tied`），检查顺序见 `:53-54`。
- ✦ 范围 `fairValueMeasurement`、`portfolioRisk`：`packages/core/src/application/ai-interpret-scopes/registry.ts:350-351`。
- 阻断态 ✦ 为 `aria-disabled`，可 Tab 聚焦（UI-18）。
- 样例数字来自 PR 正文（[#1192](https://github.com/lingshf/ai-native-erp/pull/1192)、[#1191](https://github.com/lingshf/ai-native-erp/pull/1191)），不是本候选重新测量；v0.53.0 的 Demo 尚未运行。
