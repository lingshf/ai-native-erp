# 非货币性资产交换流程图（v0.46.0 候选）

FA-31 / FAMA-62（D1240）。页面 `#/nonmonetary-exchange`：只在浏览器里计算，不读账簿，不生成凭证。字段与公式见[总账与结账](../user/ledger.md)；本页只画界面路径（依据 #1064 正文，未经我方 Demo 验证）。

```mermaid
flowchart TD
  A[侧栏 财务会计专题] --> B[资产]
  B --> C[非货币性资产交换 页面]
  C --> D[商业实质 是否]
  D --> G[填 C F 补价方向 税费 T]
  G --> H{输入有效?}
  H -->|否| I[字段旁写原因 不显示结果]
  H -->|是| N{补价比例低于25%?}
  N -->|否| O[只显示规则说明]
  N -->|是| F[两列小表 公允 账面]
  F --> J[计量基础句]
  J --> K[损益论断]
  J --> L[分录预览]
  J --> M[✦ 解读非货币性资产交换]
```

## 与代码核对

- 路由与菜单：`#/nonmonetary-exchange`；菜单项见 `packages/web/src/app/navigation.ts:82`（“财务会计专题” → “资产”，紧接其后是 `/held-for-sale`）。
- Demo：v0.46.0 窗口已运行（场景 103，截图见 [Demo 证据](../demo/v0.46.0/run-through.md)；无 QA 目检）。
