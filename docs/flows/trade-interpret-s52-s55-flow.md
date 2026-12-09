# 核销、调整与明细账的 ✦ AI 解读流程图（AI-23、AI-24、AI-25，v0.37.0）

页面：`#/trade-settlements`（付款与收款，预览结果）、`#/trade-adjustments`（预付、贷项与纠错，预览结果）、`#/ledger`（明细账）。三个入口都**只读**：不确认核销、不确认调整、不记分录、不改科目。图中文字取自 PR #821、#828（摘要）、#836 正文与代码、测试；与代码不一致时以代码和测试为准。文字说明见[贸易](../user/trade.md)、[总账](../user/ledger.md)、[AI 功能](../user/ai.md)。同属 v0.37.0 的运行详情 ✦（AI-22）见[成本结转过账流程图](costing-postings-flow.md)。

| 编号 | 范围 | 入口 | PR |
| --- | --- | --- | --- |
| AI-23 | `tradeSettlement` | 核销预览结果页签 | #821 |
| AI-24 | `tradeAction` | 调整预览结果页签 | #828 |
| AI-25 | `ledgerAccount` | 明细账期间栏 | #836 |

## 总图

```mermaid
flowchart TD
  A[核销页 点预览 结果页签 ✦ 解读这笔核销] --> C[请求 tradeSettlement 带命令和指纹]
  B[调整页 点预览 结果页签 ✦ 解读这项调整] --> D[请求 tradeAction 带命令和指纹]
  L[明细账 刷新为最新账簿旁 ✦ 解读这个科目的明细] --> M[请求 ledgerAccount 带科目 快照号]
  C --> E[服务端按同一命令重新预览 指纹不符 409]
  D --> E
  M --> F[服务端按页面快照重读 科目被改 409]
  E --> G[白名单上下文]
  F --> G
  G --> H[交给 AI]
  H --> I[解读面板 只读]
  I --> J[Esc 只关面板]
```

共同点：打开面板**不发送**，在面板里提交解读才发送白名单字段；服务端任何拒绝（400、预览被拒、409）都不调用 AI；解读不写库（测试用全表哈希与 `total_changes()` 断言）。

## 细节：核销预览 ✦（AI-23，PR #821）

```mermaid
flowchart TD
  A[付款与收款页 填核销 点预览] --> B{预览成功?}
  B -- 否 --> N[没有 ✦]
  B -- 是 --> C[结果页签 三个 KPI 之后出现 ✦ 解读这笔核销]
  C --> D{已确认的回执?}
  D -- 是 --> N
  D -- 否 --> E[点击 打开面板 面板列出发送内容]
  E --> F[提交 请求 命令加 64 位指纹]
  F --> G{服务端重新预览}
  G -- 预览被拒 --> H[沿用预览的状态码 不调用 AI]
  G -- 指纹不符 --> I[409 面板显示 数据已变化 请重新预览]
  G -- 一致 --> J[白名单上下文 交给 AI]
  J --> K[解读面板 只读]
```

```mermaid
flowchart TD
  subgraph SENT[发送 白名单]
    S1[方向 币种 记账日期 项数 itemCount]
    S2[核销金额 现金合计 折扣合计]
    S3[前 10 项 核销金额 不含税 税额 折扣 现金]
    S4[前 10 项 可否取折扣 是否取折扣 累计核销 剩余金额]
    S5[外币时 汇率 本位币 已实现汇兑净额及方向]
    S6[追问 教学模式 界面语言]
  end
  subgraph NOT[不发送]
    X1[伙伴 付款编号 未结项编号]
    X2[单据号 科目 折扣截止日]
    X3[维度 指纹 凭证计划 逐项外币明细]
  end
```

- 外币的已实现汇兑净额按**全部项**计算，即使只发前 10 项；`itemCount` 是实际项数（测试：11 项外币只发 10 项，净额 90.00 计入第 11 项）。
- 演示 AI 有本位币带折扣、部分核销、外币三种脚本回答（中英，教学开时加“会计原理”）。
- 测试：`infra/test/http/ai-interpret-trade-settlement*.test.ts`、`web/test/settlement-interpret.test.tsx`、`infra/test/demo-ai-trade-settlement.test.ts`。

## 细节：调整预览 ✦（AI-24，PR #828）

```mermaid
flowchart TD
  A[预付 贷项与纠错页 填调整 点预览] --> B{预览成功?}
  B -- 否 --> N[没有 ✦]
  B -- 是 --> C[结果页签 KPI 之后出现 ✦ 解读这项调整]
  C --> D{已确认的回执?}
  D -- 是 --> N
  D -- 否 --> E[点击 打开面板 面板列出发送内容]
  C --> F{预览后又改了字段?}
  F -- 是 --> G[✦ 消失 已打开的面板关闭]
  E --> H[提交 请求 命令加 64 位指纹]
  H --> I{服务端重新预览}
  I -- 预览被拒 --> J[沿用预览的状态码 不调用 AI]
  I -- 指纹不符 --> K[409 面板显示 数据已变化 请重新预览]
  I -- 一致 --> L[白名单上下文 交给 AI]
  L --> M[解读面板 只读]
```

适用五种动作：预付、贷项、冲抵、专用取消、反向。

```mermaid
flowchart TD
  subgraph SENT[发送 白名单]
    S1[动作种类 方向 币种 记账日期 金额 changeCount]
    S2[前 10 项 项目类型 调整前剩余 调整后剩余 状态]
    S3[贷项时 前 10 行 数量 不含税 税额 可抵扣税额 退货成本 毛利影响 及行数]
    S4[外币 预付或贷项 汇率 本位币金额]
    S5[外币 冲抵 取消 反向 已实现汇兑净额及方向]
    S6[追问 教学模式 界面语言]
  end
  subgraph NOT[不发送]
    X1[伙伴 单据号 原因说明]
    X2[任何编号 版次 科目 维度]
    X3[指纹 凭证计划 逐项外币明细]
  end
```

- 贷项预览不改原发票余额，而是新开一个贷项未结项（`beforeRemaining` 为空）；上下文与演示回答按此表述。
- 页首边界（PR 走查修正）：预览与确认不调用 AI；点 ✦ 只打开面板、可先看披露；只有在面板内提交才按披露的白名单发送。
- 测试：`infra/test/http/ai-interpret-trade-action*.test.ts`、`web/test/action-interpret.test.tsx`、`infra/test/demo-ai-trade-action.test.ts`；真实浏览器慢测 `ai-interpret-trade-action-gui.slow.test.ts` 覆盖核销 ✦ 与贷项 ✦（键盘打开、Esc 回焦点、390 px 无横向滚动、全程无写入）。

## 细节：明细账 ✦（AI-25，PR #836）

```mermaid
flowchart TD
  A[打开 明细账 选科目 月份 阶段] --> B{屏幕上快照成功显示 且与地址栏一致?}
  B -- 否 --> N[没有 ✦ 加载中 读取失败 数据已变化 换筛选重新加载期间]
  B -- 是 --> C[期间栏 刷新为最新账簿旁出现 ✦ 解读这个科目的明细]
  C --> D[点击 打开面板 此时不发送]
  D --> E[提交 请求 科目 阶段 维度 水位 科目版次]
  E --> F{服务端在一次读内按快照重读}
  F -- 科目版次不符或水位过大 --> G[409 不调用 AI 面板显示通用 AI 错误条]
  G --> H[点 刷新为最新账簿 重新固定快照后再解读]
  F -- 一致 --> I[白名单上下文 交给 AI]
  I --> J[解读面板 只读]
  C --> K{换了筛选?}
  K -- 是 --> L[旧答案清空 按新目标重置]
```

```mermaid
flowchart TD
  subgraph SENT[发送 白名单 提交时才发]
    S1[科目代码 名称 类别]
    S2[月份 阶段 币种]
    S3[期初 借方合计 贷方合计 期末 行数 total]
    S4[是否按维度筛选 filtered]
    S5[前 3 行 日期 借方 贷方 余额]
    S6[追问 教学模式 界面语言]
  end
  subgraph NOT[不发送]
    X1[来源单据 摘要 分录号 行号]
    X2[维度与维度值 公司名称]
    X3[第 3 行之后的明细]
  end
```

- 按页面快照重读：固定快照后新记的分录不进入答案（旧水位解读仍返回旧快照的数据）。
- 只发前 3 行，所以 AI 被要求不据此推断全月；0 行时摘录为空数组。
- 余额带符号：期初 + 借方 − 贷方，负数即贷方余额，不按科目类别翻转。
- 演示 AI 的日期用文字（如“2026年1月”“1月10日”），避免 390 px 面板在连字符后断行。
- 测试：`core/test/contracts/ai-interpret-ledger-account.test.ts`、`infra/test/http/ai-interpret-ledger-account*.test.ts`、`web/test/ledger-reports-interpret.test.tsx`、`infra/test/http/ai-interpret-gui.slow.test.ts`。

来源：PR #821、#828（摘要）、#836；`core/src/application/ai-interpret-scopes/{trade-settlement,trade-action,ledger-account}.ts`；`web/src/ai-interpret/interpret-labels-{trade-settlement,trade-action,ledger-account}.ts`。
