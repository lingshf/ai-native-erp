# FOCUS-03 ✦ 解读面板：发送后焦点丢失

- Sprint：[S39](S39.md) 第 5 项（D901）　来源：FAMA-10 实现中发现，登记于 [S38 下个 Sprint 候选](S38.md#下个-sprint-候选)　建议分支：`focus-03-interpret-panel-send-focus`
- 冲突域：web-ui:ai-interpret（`packages/web/src/ai-interpret/interpret-panel.tsx`、`packages/web/test/ai-interpret-panel.test.tsx`）
- 类型：页面 tsx / 测试　优先级：P2，小项

## 观察

1. 面板（main `99e0fdd`，`interpret-panel.tsx`）按 Enter 或点“✦ 发送”提交后，`useInterpret` 把 `pending` 设为真，提交按钮因 `sendable = ready && !pending && fits` 变为 `disabled`；焦点原在该按钮上，浏览器把焦点移到 `body`。
2. 发送期间出现的“取消”按钮、完成后的回答 `article`、失败时的 `AiErrorBar`（`role="alert"`）与无效结果（`role="alert"`）都不接收焦点；键盘用户需从页面顶部重新 Tab。
3. 所有解读范围（报表、账龄、对账、本量利、差异、预算、部门损益、结账、税、重估、首页洞见、样例讲解）共用此面板，一处修复全部生效。

## 设计（D907）

焦点按状态转换明确移动，规则唯一，只在下列转换发生时移动一次：

| 转换 | 焦点去向 | 说明 |
| --- | --- | --- |
| 发送（`pending` 变真） | “取消”按钮 | 面板 `aside` 同时加 `aria-busy="true"`；现有 `role="status"` 的“正在请求”条照常朗读 |
| 成功（得到 `status: "answer"` 的结果） | 回答 `article`（`tabIndex={-1}`，`aria-labelledby` 指向其 `h3`） | 读屏从标题开始读回答 |
| 无效（`status: "invalid"`）或请求失败（`AiErrorBar`） | 问题输入框 `textarea` | 原因由现有 `role="alert"` 朗读；用户可直接改问题再发 |
| 取消（`pending` 变假且无结果、无错误） | “✦ 发送”按钮（此时 `sendable` 为真） | |

- 用 `useLayoutEffect` 监听上述转换（参考 FOCUS-01/#117 的同步提交做法），不在每次渲染都聚焦；打开面板时聚焦 `aside`、Esc 关闭后页面把焦点还给 ✦ 按钮的现有行为不变。
- 焦点只在面板内部移动；用户在等待期间已把焦点移到面板外（如 Tab 到页面其他控件）时，完成后**不**抢回焦点（判断：转换发生时 `document.activeElement` 不在面板内则不移动）。
- 不改文案、样式、`useInterpret` 的请求逻辑与 `interpret-labels.ts`。

## 工具输入边界

不适用：不改任何请求、schema 或载荷；只改焦点。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 |
| --- | --- | --- | --- |
| 1 | 键盘发送（Tab 到问题框、Enter 提交 / Tab 到发送按钮按 Enter）后：发送期间 `document.activeElement` 为“取消”按钮，`aside` 有 `aria-busy="true"`；成功后为回答 `article`，`aria-busy` 移除 | 组件测试（`ai-interpret-panel.test.tsx`，`userEvent` 只用键盘） | Linux CI |
| 2 | 无效结果与请求失败（503）各一例：焦点在 `textarea`，`role="alert"` 内容可见 | 组件测试 | Linux CI |
| 3 | 发送期间按 Enter 于“取消”：焦点回到“✦ 发送”按钮，无结果、无错误 | 组件测试 | Linux CI |
| 4 | 等待期间焦点移出面板，完成后焦点不被抢回 | 组件测试 | Linux CI |
| 5 | Tab 顺序与 Esc 关闭后焦点回到 ✦ 按钮不变（现有测试不删不改断言，D11） | 组件测试 | Linux CI |
| 6 | 真实浏览器取证：任一解读页（如报表页）键盘发送，演示适配器，发送后与完成后 `document.activeElement` 不是 `body`；base 与 head 各 5 次 | 本地真实 Chrome（同 FOCUS-02 方法），PR 附日志 | 本机 |

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | ±0 |
| 受影响路由 | ±0（各路由只引入 `InterpretButton`，面板懒加载） |
| 共用解读面板与 `InterpretButton` | 共用面板块（`interpret-panel.tsx`，base 14,130 B）≤ +120 B；`_interpret-button.js` ±0 |
| 共享契约块 | 不适用（不改契约） |
| 自动加载的闭包 | 不适用（面板仍在点击 ✦ 后加载） |

**迁移**：不加。**R3**：需要（界面）：发送中（焦点在“取消”）、成功（焦点在回答）、失败（焦点在问题框）三张，zh-red 1440 与 en-green 1440 各一套；焦点环用现有主题变量。

**冲突**：与 FAMA-11..13 只在 `interpret-labels.ts` 相邻（本项不改该文件），可并行；FAMA-12/13 的面板块预算按 base 计，后合并者在 PR 中报告叠加后的总增量。
