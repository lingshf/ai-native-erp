# 财务杠杆与无差别点流程图（v0.46.0 候选）

MA-27 / FAMA-65（D1258）。页面 `#/management/financial-leverage`：只在浏览器里计算，不读账簿，不生成凭证（依据 #1078 正文，未经我方 Demo 验证）。

```mermaid
flowchart TD
  A[侧栏 管理会计] --> B[预算与规划]
  B --> C[财务杠杆与无差别点 页面]
  C --> D[经营 M F]
  C --> E[现有资本结构 I PD T N]
  C --> F[筹资方案 ΔN ΔI]
  D --> G{输入有效?}
  E --> G
  F --> G
  G -->|否| H[字段旁写原因 不显示结果]
  G -->|是| I[EBIT 与 DOL]
  I --> J[两方案三列表]
  J --> K{M 大于 F?}
  K -->|否| L[只显示规则文字]
  K -->|是| M[无差别点 EBIT* EPS* 与结论]
  C --> N[✦ 解读财务杠杆与无差别点]
```

## 与代码核对

- 路由与菜单：`#/management/financial-leverage`，见 `packages/web/src/app/navigation.ts:147`（“管理会计” → “预算与规划”）。
- 系数无定义时页面显示“不适用”。
- Demo：v0.46.0 窗口已运行（场景 106，截图见 [Demo 证据](../demo/v0.46.0/run-through.md)；无 QA 目检）。
