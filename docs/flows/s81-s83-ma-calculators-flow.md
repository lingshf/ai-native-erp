# 管理会计三页流程图（v0.54.0 候选）

MA-39 可转换债券筹资、MA-40 投资项目敏感分析、MA-41 管理用财务报表分析。总览见[总览图](s81-s83-calculators-overview.md)。字段与规则以 `docs/user/management-accounting.md` 和代码为准。

## MA-39 可转换债券筹资

```mermaid
flowchart TD
  A[侧栏 预算与规划] --> B[可转换债券筹资 页面]
  B --> C[12 个输入]
  C --> D{字段有效?}
  D -->|否| E[字段旁写原因 结果隐藏]
  D -->|是| F{4 条整组规则}
  F -->|不满足| G[先修改输入 ✦ 阻断]
  F -->|满足| H[结果表 表头按词换行]
  H --> I[✦ 解读 只读]
```

## MA-40 投资项目敏感分析

```mermaid
flowchart TD
  A[侧栏 预算与规划] --> B[投资项目敏感分析 页面]
  B --> C[8 个输入]
  C --> D{字段有效?}
  D -->|否| E[字段旁写原因 结果隐藏]
  D -->|是| R{2 条整组规则}
  R -->|净现值不为正<br/>或敏感系数越界| X[先修改输入 ✦ 阻断]
  R -->|满足| F[三张表]
  F --> G[净现值 各变量临界值 敏感系数]
  G --> H[✦ 解读 只读]
```

## MA-41 管理用财务报表分析

```mermaid
flowchart TD
  A[侧栏 预算与规划] --> B[管理用报表分析 页面]
  B --> C[10 个输入 上期与本期]
  C --> D{字段有效?}
  D -->|否| E[字段旁写原因 结果隐藏]
  D -->|是| R{3 条整组规则}
  R -->|权益非正 比率或倍数超 100| X[先修改输入 ✦ 阻断]
  R -->|满足| F[三张表]
  F --> G[ROE 与各因素影响]
  G --> H[✦ 解读 只读]
```

要点：

- 样例数字：MA-39 为 1,402.59、13.14、20.00；MA-40 净现值 82,341.62，单价临界值 97.10、敏感系数 34.53；MA-41 的 ROE 为 19.50 / 19.60，各因素影响 −1.50 / −0.50 / 2.10。数字来自 PR 正文（[#1199](https://github.com/lingshf/ai-native-erp/pull/1199)、[#1207](https://github.com/lingshf/ai-native-erp/pull/1207)、[#1221](https://github.com/lingshf/ai-native-erp/pull/1221)），不是本候选重新测量。
- MA-40 的 2 条整组规则按序判断（npv_not_positive → sensitivity_out_of_range，见 project-sensitivity-calc.ts）；MA-41 的 3 条依次为 equity_not_positive → rate_over_hundred → times_over_hundred（见 managerial-statement-analysis-calc.ts）。先破哪条就阻断，不显示结果。
