# S87–S88 计算器总览流程图（v0.57.0 候选）

四个新页面的共同流程：都在浏览器里计算，不读账簿，不生成凭证。细节见[财务会计一页](s88-fa-calculator-flow.md)与[管理会计一页](s88-ma-calculator-flow.md)。

```mermaid
flowchart TD
  A[侧栏] --> B[财务会计专题]
  A --> C[管理会计]
  B --> D[FA-47 合同成本]
  B --> E[FA-48 重大融资成分]
  C --> F[MA-45 寿命期不同的互斥项目]
  C --> G[MA-46 资本结构决策]
  D --> J[填写输入 或 载入教学样例]
  E --> J
  F --> J
  G --> J
  J --> K{字段与整组规则有效?}
  K -->|否| L[字段旁写原因 结果隐藏 ✦ 阻断]
  K -->|是| M[结果表与论断]
  M --> N[✦ 解读 只读]
```

要点：

- 阻断态下 ✦ 为 `aria-disabled`，不调用模型；改输入后提示“输入已更改”。
- FA-48 没有整组规则，只有字段有效性。
- 入口也可从公司页的教学样例目录“打开”，样例 90 → 94。
- 路由：`#/contract-costs`、`#/significant-financing`、`#/management/unequal-life-projects`、`#/management/capital-structure`。
