# 债券与股票价值评估流程图（v0.50.0 候选）

MA-30 / FAMA-71（D1285）与 MA-31 / FAMA-72（D1290）。页面 `#/management/bond-valuation`、`#/management/stock-valuation`：都只在浏览器里计算，不读账簿，不生成凭证。字段与样例见[管理会计](../user/management-accounting.md)。

```mermaid
flowchart TD
  A[侧栏 管理会计] --> B[预算与规划]
  B --> C[债券价值评估 页面]
  B --> D[股票价值评估 页面]
  C --> E[M c r n P 债券条款与市场]
  D --> F[D0 g rs P 股利与市场]
  E --> G{输入有效?}
  F --> H{输入有效? 且 g 低于 rs}
  G -->|否| I[字段旁写原因 结果隐藏 ✦ 阻断]
  H -->|字段有误| I
  H -->|g 不低于 rs| J[不适用 ✦ 不在本页范围]
  G -->|是| K[债券 6 行 I PVI PVM V P D]
  H -->|是| L[股票 4 行 D1 V P D]
  K --> M[论断 溢折价 与 值不值得买]
  L --> N[论断 零增长或固定增长 与 值不值得买]
  M --> O[✦ 解读 只读]
  N --> O
  O --> P[改输入后 提示输入已更改]
```

## 与代码核对

- 路由与菜单：`packages/web/src/app/navigation.ts:153-154`（“预算与规划”，紧接资金需要量预测之后）。
- 债券样例复核（算术）：M 1,000.00、c 8%、r 10%、n 5、P 920.00：I 80.00；PVI 303.26；PVM 620.92；V 924.18；D 4.18。
- 股票样例复核（算术）：D0 2.00、g 5%、rs 10%、P 40.00：D1 2.10；V 42.00；D 2.00。
- 阻断态 ✦ 为 `aria-disabled`，可 Tab 聚焦（UI-18）。
- Demo：见 [v0.50.0 Demo](../demo/v0.50.0/README.md)。
