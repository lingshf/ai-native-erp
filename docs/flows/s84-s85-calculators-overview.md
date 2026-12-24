# S84–S85 计算器总览流程图（v0.55.0 候选）

四个新页面的共同流程：都在浏览器里计算，不读账簿，不生成凭证。细节见[财务会计两页](s84-s85-fa-calculators-flow.md)与[管理会计两页](s84-s85-ma-calculators-flow.md)。

```mermaid
flowchart TD
  A[侧栏] --> B[财务会计专题]
  A --> C[管理会计]
  B --> D[FA-44 可变对价]
  B --> E[FA-45 奖励积分]
  C --> G[MA-42 营运资本筹资策略]
  C --> H[MA-43 保险储备]
  D --> J[填写输入 或 载入教学样例]
  E --> J
  G --> J
  H --> J
  J --> K{输入与整组规则有效?}
  K -->|否| L[字段旁写原因 结果隐藏 ✦ 阻断]
  K -->|是| M[结果表与论断]
  M --> N[✦ 解读 只读]
  N --> O[改输入后 提示输入已更改]
```

要点：

- 阻断态下 ✦ 为 `aria-disabled`，不调用模型（HTTP 200 `invalid` 的页面见各细节图）。
- 入口也可从公司页的教学样例目录“打开”，样例 84 → 88。
- 路由：`#/variable-consideration`、`#/customer-loyalty-points`、`#/management/working-capital-financing`、`#/management/safety-stock`；各 PR 的取舍见[CHANGELOG](../../CHANGELOG.md)的 `[0.55.0]`。
