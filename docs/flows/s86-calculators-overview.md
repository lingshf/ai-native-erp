# S86 计算器总览流程图（v0.56.0 候选）

两个新页面的共同流程：都在浏览器里计算，不读账簿，不生成凭证。细节见[财务会计一页](s86-fa-calculator-flow.md)与[管理会计一页](s86-ma-calculator-flow.md)。

```mermaid
flowchart TD
  A[侧栏] --> B[财务会计专题]
  A --> C[管理会计]
  B --> D[FA-46 附退货条款的销售]
  C --> G[MA-44 陆续供应与自制外购]
  D --> J[填写输入 或 载入教学样例]
  G --> J
  J --> K{字段与整组规则有效?}
  K -->|否| L[字段旁写原因 结果隐藏 ✦ 阻断]
  K -->|是| M[结果表与论断]
  M --> N[✦ 解读 只读]
  N --> O[改输入后 提示输入已更改]
```

要点：

- 阻断态下 ✦ 为 `aria-disabled`，不调用模型（HTTP 200 `invalid` 的页面见各细节图）。
- 入口也可从公司页的教学样例目录“打开”，样例 88 → 90。
- 路由：`#/sales-with-right-of-return`、`#/management/gradual-supply`；各 PR 的取舍见[CHANGELOG](../../CHANGELOG.md)的 `[0.56.0]`。
- 两页都用 v0.55.0 抽出的共享 ✦ 解读页骨架（Backlog 45，D1349）。
