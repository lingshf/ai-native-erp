# 股利政策流程图（v0.47.0 候选）

MA-28 / FAMA-68（D1265）。页面 `#/management/dividend-policy`：同一组净利润与投资计划，比较剩余股利政策与固定股利支付率政策，只在浏览器里计算，不读账簿，不生成凭证。字段与样例见[管理会计](../user/management-accounting.md)。

```mermaid
flowchart TD
  A[侧栏 管理会计] --> B[预算与规划]
  B --> C[股利政策 页面]
  C --> D[利润与投资计划 NI I e]
  C --> E[固定股利支付率政策 p]
  D --> F{输入有效?}
  E --> F
  F -->|否| G[字段旁写原因 结果隐藏 ✦ 阻断]
  F -->|是| H[表 股利政策对比 7 行]
  H --> I[E 投资所需权益资金]
  H --> J{NI 不小于 E?}
  J -->|是| K[Dr = NI − E 留存 E 外部筹资 0 相等时为 exact]
  J -->|否| L[Dr 为 0 外部权益筹资 Xr = E − NI]
  H --> M[固定股利 Dp 与留存]
  H --> N[差额 Dr 减 Dp 负数带负号]
  H --> O[✦ 解读股利政策]
```

## 与代码核对

- 路由与菜单：`/management/dividend-policy`，见 `packages/web/src/app/navigation.ts:150`（“管理会计” → “预算与规划”，紧接财务杠杆与无差别点之后）。
- 样例复核：NI 2,000,000.00、I 1,800,000.00、e 60%、p 40%：E 1,080,000.00；Dr 920,000.00；Dp 800,000.00；差额 120,000.00（算术复核）。
- Demo：见 [v0.47.0 Demo 计划](../demo/v0.47.0/README.md)。
