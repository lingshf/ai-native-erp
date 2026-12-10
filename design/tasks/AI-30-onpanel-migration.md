# AI-30 三页解读改用 onPanel / onToggle（S58）

- 本文设计 D1122（PO 提议，待评审）。排入 [S58](S58.md) 第 ③ 项，丙线。
- 基线：main `276acc8`。开工时重核“现状”中的行号，不符时以实际为准，并在 PR 正文写明。
- 只改三页的前端接线，不加解读范围，不改服务端、上下文、演示回答、文案与 `web/src/ai-interpret/` 共用代码；实现中发现需要，停下报 PO 与 TL（D685）。独立 QA：**需要**（行为等价须由非作者确认）。

## 来由

S57 的 D1115 给共用解读按钮加了 `onPanel`（面板开合、在途、已回答基准）与 `onToggle`（点击时同步认领），FAMA-41 与 AI-27 已按此实现。更早的三页各自用别的办法拿这些信息：事件页存状态快照，变动成本页用 `MutationObserver` 观察按钮的 `aria-disabled`，折旧页用 `MutationObserver` 观察 `aria-busy` 与 `article`。三种写法依赖 DOM 细节，S57 回顾把它们列为待还的技术债。本项把三页统一到同一范式，**用户可见行为不变**。

## 现状（main `276acc8`）

| 页面 | 文件 | 现有写法 |
| --- | --- | --- |
| 业务事件解读（AI-26） | `business-events/event-interpret.tsx:42、66` | `answeredStatus` 在发送时记下事件状态；状态变化即显示“已更新” |
| 变动成本（FAMA-39） | `management/VariableCosting.tsx:12、84、90`；`management/use-opener-follows-busy.ts`（33 行，仅此一处使用） | `useOpenerFollowsBusy` 观察面板在途，同步“打开”按钮的禁用；`isDisabledOpener` 在捕获阶段拦截禁用按钮的点击 |
| 折旧（FAMA-40） | `fixed-assets/use-fixed-asset-depreciation.ts:138–146` | `results` ref 里的 `MutationObserver` 观察 `aria-busy`，见到 `article` 即清除 `changed` |

参照实现：FAMA-41 `RevenueRecognition.tsx`（提示 ⇔ `answered !== undefined && answered !== 业务键`）；AI-27 `accounts/account-interpret.tsx`（`onToggle` 认领）。

## 设计（D1122）

### 1. 每页的业务键

| 页面 | 业务键（决定“已更新”） | 说明 |
| --- | --- | --- |
| 业务事件 | 事件 id + 事件状态 | 与现有 `answeredStatus` 语义相同，改由 `onPanel.answered` 给出 |
| 变动成本 | 公司 + 输入键（`use-variable-costing.ts` 现有键） | 打开按钮禁用改由 `onPanel.pending` 驱动（规则 12），删除 `use-opener-follows-busy.ts` |
| 折旧 | 输入（含产量法输入）+ 折旧方法 | `changed` 改为“`answered` 非空且 ≠ 当前业务键”；删除 `MutationObserver` 与 `results` ref 中的观察逻辑 |

- 三页都不再读取 DOM 属性或观察 DOM 变化；`grep MutationObserver` 在 `business-events`、`management`、`fixed-assets` 下为零。
- 需要“点击即认领”的地方（变动成本的打开按钮）用 `onToggle`（D1115），不另写捕获阶段拦截。

### 2. 不变的部分

✦ 的位置与 `aria-label`、隐私文字、提示文字、演示回答、面板布局、键盘与焦点行为全部逐字、逐像素不变。PR 附三页各两张（打开前、显示“已更新”时）的前后截图（中文、浅色、1280 px）。

### 3. 异步事件 × 状态表（规则 11、13；三页各一张，事件相同）

“改变业务键”在三页分别为：事件状态变化（如过账）、改一个输入值、改一个输入值或切换折旧方法。

| # | 事件 | 期望 |
| --- | --- | --- |
| a | 在途时改变业务键，再放行 | 回答显示并标“已更新” |
| b | 同键迟到：发送、取消、再发送；先放行第一次，再放行第二次 | 只采纳第二次 |
| c | “已更新”后再发送并成功 | 发送开始即隐藏提示与旧回答；回答到达后无提示 |
| d | “已更新”后再发送并失败 | 错误条；无回答、无提示；按钮恢复可用 |
| e | 等待中把焦点移到页面输入框，再放行 | 回答显示；焦点不动（FOCUS-03） |
| f | 有回答时收起再打开 | 面板空白、无提示、不自动发送 |
| g | 在途时在外壳切换公司，再放行 | 新公司页面无面板与回答；旧请求已中止 |
| h | 首次打开时面板模块尚未就绪：① 改变业务键；② 再按 ✦ 收起；③ 离开页面；各自再放行模块 | ① 面板出现且无提示（尚无回答）；② 不出现面板；③ 无报错、无残留 |

- 已有测试（`business-events-interpret.test.tsx`、`variable-costing.test.tsx`、`variable-costing-keys.test.tsx`、`fixed-asset-depreciation-units.test.tsx`、`fixed-asset-depreciation-races.test.tsx`）**断言不改**，只允许改为不依赖 DOM 观察的等待写法；PR 正文逐条说明改了哪些测试的哪几行及原因。
- 缺的行补组件测试（h 用可控延迟动态导入）；PR 正文列“页面 × 行 → 测试名”。

## 冲突域

专属：上述三页的文件与各自测试、删除 `management/use-opener-follows-busy.ts`。共用（只追加）：`scripts/test-shard-weights.json`（新测试文件才需要）。不改：`web/src/ai-interpret/**`、服务端、演示回答、文案、教材共享面、`Dimensions` 与 `/management/support-allocation`（甲、乙线）。若需改共用按钮，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 三页不再使用 `MutationObserver`、`answeredStatus`、`useOpenerFollowsBusy`、`isDisabledOpener`；`use-opener-follows-busy.ts` 已删除 | grep 结果写入 PR 正文 |
| 2 | 已有测试断言不变且通过 | 测试运行 + 改动说明 |
| 3 | 三页 a–h 每行一个组件测试 | 组件测试 |
| 4 | 文案逐字不变（文案键与演示回答零 diff）；前后截图一致 | diff + 截图 |
| 5 | 键盘与焦点（Tab、Enter、Esc 后焦点回到 ✦）不变；中英双语、红绿主题抽查 | 真实浏览器慢测或现有慢测 |
| 6 | 三条路由与三个 chunk 各 ≤ +96 B，允许缩小；度量时 `--route k=+96` 与 `--chunk k=+96` 同时列出；首屏 ±0 | bundle-measure |
| 7 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8） | PR 正文 |
| 8 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 9 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查三页的“已更新”与收起再打开（规则 16） | QA 回执 |
| 10 | [S58 DoD](S58.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选 | PR 正文 |

## 性能、可读性、R3

- 行为与请求次数不变；删除观察器后无持续的 DOM 回调。
- 可读性：文案不变；代码上三页的“已更新”判定各为一行表达式，与 FAMA-41 同形。见 [S58 可读性](S58.md#可读性三份任务书共同要求)。
- R3：需要（行为等价改造）。迁移：无。

## 不在范围

新增解读范围；改文案或面板样式；改共用按钮；其他早于 D1115 的页面（另列 Backlog）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1122 | AI-30 设计：<br>① 业务事件、变动成本、折旧三页改用 `onPanel` / `onToggle`，“已更新”统一为“`answered` 非空且 ≠ 当前业务键”，业务键见 §1；<br>② 删除 `use-opener-follows-busy.ts` 与折旧页 `MutationObserver`，三页不观察 DOM；<br>③ 用户可见行为、文案、截图不变，已有测试断言不改；<br>④ 三页各补 a–h 异步事件测试（h 模块在途）；<br>⑤ 三条路由与 chunk 各 ≤ +96 B，允许缩小，首屏 ±0；需独立 QA | 设计（PO 提议） | 本文；S58 D1118、D1119；D1106；D1115；FAMA-41 |
