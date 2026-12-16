# 外币报表折算流程图（v0.46.0 候选）

FA-32 / FAMA-63（D1251）。页面 `#/fx-statement-translation`：现行汇率法折算全资境外子公司报表，只在浏览器里计算，不读账簿，不生成凭证。字段与样例见[总账与结账](../user/ledger.md)。

```mermaid
flowchart TD
  A[侧栏 财务会计专题] --> B[金融工具与长期投资]
  B --> C[外币报表折算 页面]
  C --> D[外币报表 资产 负债 实收资本 净利润]
  C --> E[期初 未分配利润 折算差额]
  C --> F[汇率 期末 历史 平均]
  D --> G{输入有效?}
  E --> G
  F --> G
  G -->|否| H[字段旁写原因 不显示结果]
  G -->|是| I[三列表 外币 汇率 人民币]
  I --> J[期末减期初 等于本年差额]
  J --> K{差额符号}
  K -->|正| L[贷记其他综合收益]
  K -->|负| M[借记其他综合收益]
  I --> N[✦ 解读外币报表折算]
```

## 与代码核对

- 路由与菜单：`/fx-statement-translation`，见 `packages/web/src/app/navigation.ts:96`（“财务会计专题” → “金融工具与长期投资”）。
- 差额符号有三种取值：`gain`、`loss`、`none`（`packages/core/src/contracts/fx-statement-translation-claims.ts:7`，零值判断在第 26 行）；图里只画正与负，零值的措辞见页面。
- 样例数字已用算术复核（资产 2,000,000.00 × 7.1000 = 14,200,000.00 等）；v0.46.0 窗口已运行（场景 104，截图见 [Demo 证据](../demo/v0.46.0/run-through.md)；无 QA 目检）。
