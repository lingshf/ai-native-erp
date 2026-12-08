# AI 功能流程（S37：AI-01 至 AI-10）

AI 只产生候选或文字说明，不写业务数据；保存、预览、确认都由你完成。图中名称取自界面中文标签；与代码不一致时以代码和测试为准。用户说明见[AI 功能用户指南](../user/ai.md)，配置见[AI 助手配置与运维](../ai-assistant.md)。

## 总图

```mermaid
flowchart TD
  A[启动: AI_PROVIDER] --> B{AI 状态}
  B -- off --> C[配置指引, 手工记账]
  B -- demo/copilot --> D[AI 入口]
  D --> E[命令栏 Ctrl+K]
  D --> F[AI 解读面板]
  D --> G[首页 需要关注]
  D --> H[结账清单]
  D --> I[AI 建议核销]
  E --> J[候选 未保存]
  I --> J
  J --> K[你核对]
  K --> L[你预览 保存 确认]
  F --> M[文字说明, 不改数据]
  G --> F
  H --> F
```

## 细节：命令栏到未保存表单

```mermaid
flowchart TD
  A[Ctrl+K 或 问 AI] --> B[读取 AI 状态]
  B -- 无 intent --> C[配置指引, 输入禁用]
  B -- 可用 --> D[输入一句话]
  D --> E[发送]
  E --> F{结果}
  F -- 不支持 --> G[提示 + 原因]
  F -- 未通过校验 --> H[原因 + 改写提示]
  H --> D
  F -- 候选 --> I[候选卡: 已通过只读预览]
  I --> J[填入 凭证/发票/订单/报价]
  J --> K{公司相同?}
  K -- 否 --> L[候选属于另一家公司]
  K -- 是 --> M[跳转目标页]
  M --> N[未保存表单 + AI 填写提示]
  N --> O[你保存: 带 AI 起草标记]
```

## 细节：AI 解读面板

```mermaid
flowchart TD
  A[页面 AI 解读按钮] --> B[打开侧栏]
  B --> C[说明栏: 发送哪些数据]
  B --> D[可选追问]
  D --> E[解读]
  E --> F{结果}
  F -- 范围过大 --> G[提示, 不调用模型]
  F -- 失败 --> H[错误条, 输入保留]
  F -- 成功 --> I[文字解读]
  I --> J{教学模式}
  J -- 开 --> K[附 会计原理]
  J -- 关 --> L[只解释数字]
  B --> M[Esc 或 收起, 焦点回按钮]
```

### 解读面板的焦点（FOCUS-03，v0.27.0）

```mermaid
flowchart TD
  A[键盘 Enter 或 Space 发送] --> B[面板 aria-busy, 焦点到 取消]
  B --> C{结果}
  C -- 成功 --> D[焦点到答案 以标题命名]
  C -- 无效 或 503 --> E[焦点回输入框, 错误条保留]
  B --> F[点 取消]
  F --> G[焦点回 发送]
  B --> H[你把焦点移出面板]
  H --> I[面板不抢回]
```

来源：#656；`web/src/ai-interpret/interpret-panel.tsx`。

## 细节：首页需要关注

```mermaid
flowchart TD
  A[首页] --> B[读取 insights]
  B --> C{有事项?}
  C -- 否 --> D[目前没有需要关注的事项]
  C -- 是 --> E[按固定类别列出]
  E --> F[点类别名: 跳到处理页]
  E --> G[前五条逾期明细链接]
  E --> H[问 AI]
  H --> I[insight 解读面板]
```

## 细节：结账清单

```mermaid
flowchart TD
  A[结账页] --> B[读取 close-checklist]
  B --> C{有阻塞项?}
  C -- 否 --> D[空: 无阻塞]
  C -- 是 --> E[前期未结]
  E --> F[凭证草稿]
  F --> G[事件队列]
  E --> H[链接: 最早未结月]
  F --> I[链接: 凭证页]
  G --> J[链接: 事件队列]
  B --> K[AI 解读 close]
  K --> L[只给文字]
```

## 细节：AI 建议核销

```mermaid
flowchart TD
  A[核销页 选往来单位和币种] --> B[点 AI 建议核销]
  B --> C[填金额 日期 说明]
  C --> D[建议]
  D --> E{结果}
  E -- 无未结项/金额无效 --> F[提示原因]
  E -- 失败 --> G[错误条]
  E -- 候选 --> H[未结项表 + 理由]
  H --> I[放入核销选择]
  I --> J{已有选择?}
  J -- 是 --> K[替换当前选择?]
  J -- 否 --> L[已放入]
  K --> L
  L --> M[提示: 由 AI 建议, 请核对]
  M --> N[你预览, 确认]
```

## 盘点候选与填入（AI-11，v0.26.0）

```mermaid
flowchart TD
  A[Ctrl+K 输入: 盘点 P 实盘 8 件] --> B{提交 审批 取消盘点?}
  B -- 是 --> C[不支持: 请在盘点页操作]
  B -- 否 --> D[盘点候选卡]
  D --> E[盘点日 = 意图月末]
  D --> F[账面数 实盘数 差异]
  F --> G{有盘盈行?}
  G -- 是 --> H[提示补填盈余成本]
  G -- 否 --> I[填入盘点 不提交]
  H --> I
  I --> J{已有草稿?}
  J -- 是 --> K[确认覆盖]
  J -- 否 --> L[盘点页 预填]
  K --> L
  L --> M[你核对 保存 提交 审批]
```

## 付款与收款核销候选（AI-13）

```mermaid
flowchart TD
  A[Ctrl+K 输入: 收到客户 C 货款 2,000] --> B{保存 过账 冲销核销?}
  B -- 是 --> C[不支持: 请在核销页操作]
  B -- 否 --> D[读前 51 个未结项 按到期日]
  D --> E{需要第 51 项 / 超未结合计 / 单号不在前 50?}
  E -- 是 --> F[未通过校验, 不截断]
  E -- 否 --> G[逐项全额核销 末项可部分]
  G --> H[只读核销预览 核销日 = 意图月末]
  H --> I[核销候选卡: 单号 到期日 未结 本次 部分]
  I --> J[填入核销 不保存]
  J --> K{已有勾选草稿?}
  K -- 是 --> L[确认替换]
  K -- 否 --> M[核销页 新 paymentId 勾选预填]
  L --> M
  M --> N[你核对 预览 保存]
```

## 解读按钮：税结算与汇率重估（AI-12，v0.26.0）

```mermaid
flowchart TD
  A[税结算页] --> B{选了税期?}
  B -- 否 --> C[按钮置灰: 选择税期后可解读]
  B -- 是 --> D[✦ 解读 taxStatement]
  E[汇率重估页 展开某次运行] --> F[✦ 解读 fxRevaluation]
  D --> G[只读文字面板]
  F --> G
  G --> H[Esc 关闭 焦点回按钮]
```

来源：`ai-command-labels.ts`、`demo-ai-intent-count.ts`、`tax/statement-section.tsx`；#639、#644。

## 解读按钮：财务比率与作业成本法（FAMA-14、15，v0.28.0）

```mermaid
flowchart TD
  A[总账报表 比率分析] --> B[✦ 解读 statements]
  B --> C[服务端生成 ratios 交给适配器 结账后为 null]
  D[作业成本法页] --> E{输入合规且有结果?}
  E -- 否 --> F[按钮置灰 说明原因]
  E -- 是 --> G[✦ 解读 activityCosting]
  G --> H{超过 10 行?}
  H -- 是 --> I[范围过大 不调用模型]
  H -- 否 --> J[服务端重算 再交给 AI]
  C --> K[只读文字面板]
  J --> K
```

来源：`core/src/application/ai-interpret-scopes/`；PR #664、#665。

## 解读按钮：凭证与库存明细（AI-14、AI-15，v0.32.0）

```mermaid
flowchart TD
  A[已过账凭证详情 标题行 ✦ AI 解读] --> B[请求 journalEntry 只带 journalId]
  C[库存明细对话框 标题行 ✦ AI 解读这项存货] --> D[请求 inventoryItem 带 product 与可选 asOf]
  B --> E[服务端读取凭证]
  D --> F[服务端读取截至 asOf 的台账]
  E --> G[按科目汇总最多 40 个 加 凭证链最多 10 条]
  F --> H[币种 计价方法 结存 按类型汇总 前 10 个成本层]
  G --> I[交给 AI 不含来源号 摘要 维度 id]
  H --> J[交给 AI 不含产品代码 名称 往来单位 id]
  K[未知 他公司 草稿 对象] --> L[404]
  I --> M[解读面板 只读 不写库]
  J --> M
  M --> N[Esc 只关面板 焦点回 ✦ 按钮]
```

另有四个计算器范围（`inventoryWriteDown`、`keepOrDrop`、`productMix`、`profitAppropriation`），做法同 v0.28.0 的计算器解读：服务端用同一核心函数重算，夹带 `result` 或多余字段返回 400，输入不合规时不调用 AI。流程图见各页流程图：[存货跌价准备](inventory-write-down-flow.md)、[亏损产品是否停产](keep-or-drop-flow.md)、[产品组合](product-mix-flow.md)、[利润分配](profit-appropriation-flow.md)。
来源：`core/src/application/ai-interpret-scopes/journal-entry.ts`；`web/src/journals/journal-interpret-button.tsx`；PR #719、#732。

## 解读按钮：投资中心与订单（FAMA-26、AI-16，v0.33.0）

```mermaid
flowchart TD
  A[投资中心页 结果标题旁 让 AI 解读这次业绩评价] --> B[请求 investmentCenter 只带 inputs]
  C[订单详情顶部 ✦ AI 解读这张订单] --> D[请求 tradeOrder 只带 orderId]
  B --> E[服务端用同一核心函数重算]
  D --> F[服务端读取订单与开票数量]
  E --> G[交给 AI 现状 ROI 项目剩余收益 接受后 ROI]
  F --> H[白名单 至多 10 行 不含订单号 伙伴 商品 税码 id]
  I[输入有错] --> J[按钮禁用并说明原因]
  K[未知 他公司订单] --> L[404]
  G --> M[解读面板 只读 不开票 不写库]
  H --> M
  M --> N[Esc 只关面板 焦点回 ✦ 按钮]
```

流程图见各页：[投资中心](investment-center-flow.md)、[订单解读](order-interpret-flow.md)。
来源：`web/src/trade-orders/order-interpret-button.tsx`；`web/src/management/InvestmentCenter.tsx`；PR #747、#749。

## 解读按钮：转移定价（FAMA-27，S47）

```mermaid
flowchart TD
  A[转移定价页 结果标题旁 让 AI 解读这次转移定价] --> B[请求 transferPricing 只带 inputs]
  B --> E[服务端用同一核心函数重算]
  I[输入有错] --> J[按钮禁用并说明原因]
  K[多余缺失字段 夹带 result] --> L[400]
  E --> G[交给 AI 区间 三种口径 双方与公司整体变化]
  G --> M[解读面板 只读 不写库]
  M --> N[Esc 只关面板 焦点回 ✦ 按钮]
```

流程图见[转移定价](transfer-pricing-flow.md)。
来源：`core/src/application/ai-interpret-scopes/transfer-pricing.ts`；`web/src/management/TransferPricing.tsx`；FAMA-27。
