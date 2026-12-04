# FOCUS-03 ✦ 解读面板：发送后焦点丢失

- Sprint：[S39](S39.md) 第 5 项（D901）　来源：FAMA-10 实现中发现，登记于 [S38 下个 Sprint 候选](S38.md#下个-sprint-候选)　建议分支：`focus-03-interpret-panel-send-focus`
- 冲突域：web-ui:ai-interpret（`packages/web/src/ai-interpret/interpret-panel.tsx`、`packages/web/test/ai-interpret-panel.test.tsx`）
- 类型：页面 tsx / 测试　优先级：P2，小项

## 观察

1. 面板（main `99e0fdd`，`interpret-panel.tsx`）在“✦ 发送”按钮上按 Enter / 空格或点击提交后（问题框是原生 `textarea`，其中 Enter 是换行，不提交），`useInterpret` 把 `pending` 设为真，提交按钮因 `sendable = ready && !pending && fits` 变为 `disabled`；焦点原在该按钮上，浏览器把焦点移到 `body`。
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
- **焦点归属在状态提交前记录，不在提交后看 `activeElement`**：提交后的 `activeElement` 不可用作判断——原缺陷正是发送按钮变 `disabled` 后焦点落到 `body`，完成或取消时“取消”按钮卸载也会让焦点落到 `body`，这些都是**控件卸载 / 禁用导致的失焦**，应当移动焦点。规则：
  - 面板持有一个 ref `ownsFocus`。发送（表单 `submit` 处理函数内、调用 `send()` 之前）与点“取消”（`onClick` 内、调用 `cancel()` 之前）时，同步记录 `ownsFocus = aside.contains(document.activeElement)`。
  - 等待期间在 `aside` 上监听 `focusout`：`relatedTarget` **非空且不在面板内** → 用户主动移出（Tab、点击别处），`ownsFocus = false`；`relatedTarget` 为空（禁用、卸载导致落到 `body`）→ 不改变。`focusin` 到面板内 → `ownsFocus = true`。
  - 状态转换时只在 `ownsFocus` 为真时移动焦点；为假时不抢回。
- 键盘发送走现有“✦ 发送”按钮（Tab 到按钮按 Enter 或空格）；问题框 `textarea` 中 Enter 仍是换行，本项不加发送快捷键。
- 不改文案、样式、`useInterpret` 的请求逻辑与 `interpret-labels.ts`。

## 工具输入边界

不适用：不改任何请求、schema 或载荷；只改焦点。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 |
| --- | --- | --- | --- |
| 1 | 键盘发送（问题框输入后 Tab 到“✦ 发送”，按 Enter；另一例按空格）：发送期间直接断言“取消”按钮获得焦点（`expect(cancel).toHaveFocus()`），`aside` 有 `aria-busy="true"`；成功后直接断言回答 `article` 获得焦点，`aria-busy` 移除。另断言问题框中按 Enter 插入换行、不发送 | 组件测试（`ai-interpret-panel.test.tsx`，`userEvent` 只用键盘） | Linux CI |
| 2 | 无效结果与请求失败（503）各一例：直接断言问题框 `textarea` 获得焦点，`role="alert"` 内容可见 | 组件测试 | Linux CI |
| 3 | 发送期间在“取消”上按 Enter：直接断言“✦ 发送”按钮获得焦点（“取消”已卸载，焦点不得停在 `body`），无结果、无错误 | 组件测试 | Linux CI |
| 4 | 区分两种失焦：① 等待期间 Tab / 点击到面板外的按钮（`relatedTarget` 在面板外）→ 完成后直接断言该外部按钮仍有焦点；② 发送按钮禁用、取消按钮卸载使焦点落到 `body`（`relatedTarget` 为空）→ 焦点仍按上表移动（由 1–3 覆盖） | 组件测试 | Linux CI |
| 5 | Tab 顺序与 Esc 关闭后焦点回到 ✦ 按钮不变（现有测试不删不改断言，D11） | 组件测试 | Linux CI |
| 6 | 真实浏览器取证：报表页键盘发送，演示适配器，逐步记录焦点元素的可访问名称：“✦ 发送”→“取消”→ 回答 `article`；另做无效→问题框、取消→“✦ 发送”各一条路径；head 每条 5 次全部落在预期元素上（不只“不是 `body`”）；base 同路径 5 次作对照（预期落到 `body`） | 本地真实 Chrome（同 FOCUS-02 方法），PR 附日志 | 本机 |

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
