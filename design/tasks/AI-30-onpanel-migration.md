# AI-30 三页解读改用 onPanel / onToggle（S58）

- 本文设计 D1122 与 D1124（PO 提议，待评审）。排入 [S58](S58.md) 第 ③ 项，丙线。
- 基线：main `b7e81ce`。开工时重核“现状”中的行号，不符时以实际为准，并在 PR 正文写明。
- 只改三页的前端接线，外加共用按钮的一个可选属性 `abortKey`（§4，D1124）；不加解读范围，不改服务端、上下文、演示回答与文案键。实现中发现还需要别的，停下报 PO 与 TL（D685）。独立 QA：**需要**（行为等价须由非作者确认）。

## 来由

S57 的 D1106 / D1115 给共用解读按钮加了 `onPanel`（面板开合、在途、已回答目标、错误）与 `onToggle`（点击时同步告知新的开合状态），FAMA-41 与 AI-27 已按此实现。更早的三页各自从 DOM 拿这些信息：事件页在字段集上捕获按钮点击与 Esc，变动成本页用 `MutationObserver` 观察面板的 `aria-busy` 并在捕获阶段拦截点击，折旧页用 `MutationObserver` 观察 `aria-busy` 与 `article`，并用 `querySelector(...).click()` 点面板的“取消”。本项把三页改为只用回调与属性，**不读 DOM**。

## 行为等价的定义（TL 决定）

- **行为等价 = 现有测试与断言一个不改**，三页现有的用户可见行为（包括下文 E1、V1、F2 这些看起来不统一的地方）原样保留。本项**没有有意的交互变化**；唯一新增的可见差别是 V2（变动成本页在途时 ✦ 多一个与按钮文字相同的 `title`），见 §2。
- 不采用统一的“`answered` 非空且 ≠ 当前业务键”规则：三页的提示条件不同，逐页按现状写在 §1–§3。
- 现有测试只允许把“等 DOM 变化”的等待写法改为等回调（如 `waitFor` 的条件），断言本身不改；PR 正文逐文件逐行说明。

## 1. 业务事件（AI-26，`business-events/event-interpret.tsx`）

**现状**：`answeredStatus` 初值为 `detail.status`；字段集内任一 `button` 的点击、表单提交、Esc 按键都把它重置为当时的 `detail.status`；`detail.status !== answeredStatus` 时显示“已更新”。面板渲染在字段集内，所以 ✦、面板的“收起”、“发送”、“取消”都会重置。组件按事件 id 挂载，换事件即重置。

| 时刻 | 现状（重置来源） | 新接线 |
| --- | --- | --- |
| 点 ✦（打开或收起） | 按钮点击 | `onToggle` |
| 点“发送”或在问题框提交 | 按钮点击 / 提交 | `onPanel` 报 `pending` 由 false 变 true |
| 点“取消” | 按钮点击 | `onPanel` 报 `pending` 由 true 变 false，且 `answered`、`error` 均为 null |
| 点“收起”或在面板内按 Esc | 按钮点击 / Esc | `onPanel` 报 `open: false` |
| 面板外、字段集内按 Esc（如焦点在 ✦ 上） | Esc | **保留**字段集的 `onKeyDown` Esc 处理（键盘事件，不是 DOM 观察） |

- 页面把“上一次报告”存在 ref 里判断升降沿。提示条件不变：`detail.status !== 基准`。
- **基准的同步取证点（D1122 ②）**：`onPanel` 在共用按钮的布局效果里报告，与引起它的点击不在同一时刻；若状态刷新与“发送”落在同一次提交，报告回调读到的 `detail.status` 已是刷新后的值，用它作基准会漏掉提示。因此基准**一律不读回调时的 `detail.status`**，而读页面的 `shownStatus` ref：
  - `shownStatus` 初值为 `detail.status`，由 `event-interpret.tsx` 自己的 `useLayoutEffect`（依赖 `detail.status`）在每次提交末尾更新为本次提交的 `detail.status`；
  - React 在同一次提交中先执行子组件（共用按钮与面板）的布局效果与卸载清理，再执行父组件的，所以 `onPanel` 回调里读到的 `shownStatus.current` 是**上一次已提交、即用户点击时看到的状态**；`onToggle` 在点击时同步调用，读到的也是同一个值；
  - `shownStatus` 只能在渲染 `InterpretButton` 的组件或其祖先中用 `useLayoutEffect` 更新，不得在渲染期间或 `useEffect` 中更新（PR 正文写明所在行）。
- 不增加回调、不改 `use-interpret.ts`、不读 DOM。
- **E1（按现状保留）**：面板打开但未发送时状态变化，也显示提示；收起后状态变化，也显示提示。
- **发送时的状态与被采纳的请求**：共用钩子只采纳最后一次发送（`active.current === controller`），且在途时不能再发送（`sendable` 为假）。基准在每次发送开始的报告中取 `shownStatus.current`，所以最后一次基准就是被采纳请求发送时用户看到的状态（同一次提交里的刷新见 §5 行 k）。不往 `target` 上加字段（`target` 会原样展开进请求体）。
- 回答到达、请求失败都不重置基准（现状如此：没有点击）。

## 2. 变动成本（FAMA-39，`management/VariableCosting.tsx`、`use-variable-costing.ts`）

**现状**：
- ✦ 的 `key` 为公司 + 输入键（输入 JSON），任何输入变化都重挂按钮：面板关闭，在途请求随卸载中止。
- 包裹层的捕获阶段点击：目标是被禁用的打开按钮则拦截，否则 `markExplained()`，把基准记为当前输入键。面板在包裹层内，面板里的点击也记一次；面板只会在当前键下存在，所以这些点击不改变基准。
- 提示 `stale = result && explained && explained !== key`，基准由页面保存，跨重挂保留。
- **V1（按现状保留）**：点 ✦ 后、未发送就改输入，面板关闭并显示提示；在途时改输入，请求中止，回答不会出现，提示显示。
- `useOpenerFollowsBusy` 观察面板 `aria-busy`，在途时给打开按钮加 `aria-disabled`；`isDisabledOpener` 让这时的点击无效。

**新接线**：
- `onToggle` → `markExplained()`（打开、收起都记，与现状的按钮点击一致）。面板内点击不再记——如上所述，它们本来就不改变基准。
- `onPanel` 记下 `pending`；`pending` 为真时给 ✦ 传 `blocked`，共用按钮据此加 `aria-disabled` 并忽略点击。按钮重挂时卸载报告 `open: false, pending: false`，`blocked` 随之解除。
- 删除 `use-opener-follows-busy.ts`、`isDisabledOpener` 与包裹层的 `onClickCapture` / `ref`。按钮 `key` 不变（仍按输入重挂）。
- **V2：`blocked` 的文字复用 `variableCosting.explain`**（“解读两法利润差额” / 英文同键）。共用按钮要求 `blocked` 为非空文字并写入 `title`；三条候选（`variableCosting.stale`、`variableCosting.explainBlocked`、外壳的 `ai.pending`）都会说出不成立的原因。按钮的可访问名称就是这几个字，`title` 与名称相同时屏幕阅读器不另读描述；“正在解读”已由面板的 `aria-busy`、状态条与“取消”按钮表达。不新增文案键。

## 3. 折旧（FAMA-40，`fixed-assets/use-fixed-asset-depreciation.ts`、`FixedAssetDepreciation.tsx`）

**现状**：
- ✦ 的 `key` 为公司 + `explained`（`kept ?? inputs`）。
- **一般编辑**（不是下面的“离开”）：`kept` 清空，键随输入变 → 重挂，面板关闭、在途请求中止；`changed` 置 false，无提示。
- **离开**：在有效的工作量法结果上选按年方法（`back`），或从按年方法切回 `kept` 记住的那个方法。键不变，面板与其中的旧回答保留；`changed` 置 true，显示“结果已更新”——**尚无回答时也显示**（F2 后半）。离开时若有在途请求，用 `querySelector("[aria-busy] .btn-secondary").click()` 点面板“取消”（D1099）：先 `focus.claim()` 再 `cancel()`，迟到的回答不显示、也不清提示。
- **清除提示**：`results` 上的 `MutationObserver` 在 `aria-busy` 变化时若见到 `article`（只有成功回答渲染 `article`）即 `changed = false`。发送开始时旧回答已被清空，所以只有新回答到达时清除。
- **F2（按现状保留）**：重发失败、被取消、返回无效结果，提示都保留。`loadSample` 清空 `kept` 与 `changed`。
- 外壳切换公司时，`companies/app-company-switch.tsx` 的 `onSwitch()` 重挂整页（D842），`Workspace` 随之重挂，`changed` 清空：切换后无面板、无回答、无提示，在途请求已中止（与 #862 测试一致）。

**新接线**：
- 清除提示改为：`onPanel` 报 `pending` 由 true 变 false 且 `answered` 非空时 `changed = false`。与观察器逐时刻相同：`aria-busy` 只在 `pending` 变化时变，`article` 只在 `answered` 非空时存在，发送开始那次 `answered` 为 null。
- 离开时的取消改为 `abortKey`（§4）：钩子里一个计数在“离开”时加一，传给 ✦。
- 删除 `results` ref、`section` 变量、`MutationObserver` 与 `querySelector`。

## 4. 共用按钮的 `abortKey`（D1124）

- `InterpretButton` 增加可选属性 `abortKey?: number`，原样传给 `InterpretPanel`。面板里加一个 `useLayoutEffect`：`abortKey` 与上次提交时的值不同（首次挂载不算）时，做与“取消”按钮完全相同的两步——`focus.claim()`、`state.cancel()`。用布局效果，使取消与引起它的渲染在同一次提交内完成，迟到的回答没有可乘之隙。没有在途请求时 `cancel()` 什么也不做。
- 不传 `abortKey` 的页面行为与现在逐字节相同；`use-interpret.ts` 不改；不往 `target` 或设置对象上加字段。
- 只有折旧页使用。面板未打开（未挂载）时计数变化无事可做，与现状 `querySelector` 找不到按钮相同。
- 按钮文件注释补一句 `abortKey` 的含义（D1124），与 `onPanel`、`blocked`、`onToggle` 的注释同形。
- **字节上限（本项唯一口径，AC6、D1122 ⑤、D1124 ③、S58 预算表同此）**：

  | 度量项 | 上限 | bundle-measure 写法 |
  | --- | --- | --- |
  | 三页 chunk（`BusinessEvents`、`VariableCosting`、`FixedAssetDepreciation`） | 各 ≤ +96 B，允许缩小 | `--chunk k=+96` |
  | 三页路由 | 各 ≤ +144 B（页面 +96 B 加 `_interpret-button` +48 B，D1113 ①），允许缩小 | `--route k=+144` |
  | `_interpret-button` chunk | ≤ +48 B | `--chunk k=+48` |
  | 其余凡计入 `_interpret-button.js` 的路由 | 各 ≤ +48 B，PR 正文全部列出 | 逐个 `--route k=+48` |
  | 面板 chunk 与面板路由 `src/ai-interpret/interpret-panel.tsx` | 各 ≤ +96 B | `--chunk k=+96`、`--route src/ai-interpret/interpret-panel.tsx=+96` |
  | 首屏 | ±0（文件名哈希已屏蔽） | — |
  | 其余路由与 chunk | ±0（规则 10） | — |

## 5. 异步事件 × 状态表（规则 11、13；按页写现状，断言不改）

“改业务键”：业务事件 = 事件状态变化（如撤回、过账）；变动成本 = 改一个输入为另一个有效值；折旧分两种——“一般编辑”与“离开”（§3）。

| # | 事件 | 业务事件 | 变动成本 | 折旧 |
| --- | --- | --- | --- | --- |
| a | 在途时改业务键，再放行 | 回答显示，并显示“已更新”（基准是发送时的状态） | 按钮重挂：面板关闭、请求中止；放行后什么也不出现；显示提示 | 一般编辑：重挂、中止，放行后无面板、无提示。离开：请求被取消，面板留着、无回答，显示提示；放行后不显示迟到回答，提示仍在 |
| a′ | 面板打开、未发送时改业务键 | 显示提示（E1） | 面板关闭，显示提示（V1） | 一般编辑：面板关闭、无提示。离开：面板留着，显示提示（F2） |
| b | 同键迟到：发送、取消、再发送；先放行第一次，再放行第二次 | 只采纳第二次；基准为第二次发送时的状态 | 只采纳第二次 | 只采纳第二次 |
| c | 显示提示后再发送并成功 | 发送开始即隐藏提示与旧回答；回答到达后无提示 | 提示在点 ✦ 时消失（面板已随改输入关闭，须重新打开）；回答到达后无提示 | 发送开始隐藏旧回答，**提示保留**直到回答到达，到达时消失 |
| d | 显示提示后再发送并失败 | 发送开始即隐藏提示；错误条；✦ 可用 | 点 ✦ 时提示消失；错误条；在途结束后 ✦ 解除 `blocked` | 错误条，**提示保留**（F2）；✦ 可用 |
| e | 等待中把焦点移到页面输入框，再放行 | 回答显示；焦点不动（FOCUS-03） | 同左 | 同左 |
| f | 有回答时收起再打开 | 面板空白、无提示、不自动发送 | 面板空白、无提示、不自动发送 | 面板空白、不自动发送；提示状态不因收起改变 |
| g | 在途时在外壳切换公司，再放行 | 新公司页面无面板与回答；旧请求已中止 | 同左 | 同左；无提示（`onSwitch()` 重挂整页，`changed` 清空，D842） |
| h | 首次打开、面板模块未就绪时：① 改业务键；② 再按 ✦ 收起；③ 离开页面；各自再放行模块 | ① 面板出现，显示提示（基准是点 ✦ 时的状态，E1）；② 不出现面板，无提示；③ 无报错、无残留 | ① 按钮已重挂，面板不出现，显示提示；② 不出现面板，无提示；③ 同左 | ① 一般编辑：面板不出现，无提示；离开：面板出现、空白，显示提示；② 不出现面板；③ 同左 |
| i | 仅业务事件：在途时状态刷新，再同键重发。在途时面板“发送”不可用（`sendable` 为假），所以重发只有两条路径：① 先按“取消”再发送；② 等第一笔回答到达再发送 | 刷新后显示提示。① 按“取消”时基准取刷新后的状态，提示消失；重发后回答到达无提示。② 回答到达时显示提示（基准是第一次发送时的状态）；重发开始即隐藏，回答到达后无提示 | 不适用（改输入即重挂） | 不适用 |
| k | 仅业务事件：同一次提交里发送与状态刷新（测试在同一个 `act` 内点“发送”并放行刷新查询），再放行回答 | `onPanel` 报 `pending` 时 `detail.status` 已是新值，但基准取 `shownStatus.current`，即刷新前的状态；回答显示，并显示“已更新” | 不适用 | 不适用 |
| j | 仅变动成本：在途时按 ✦ | — | ✦ 有 `aria-disabled` 与 `title`（§2 V2），点击无效；面板“取消”与 Esc 仍可用 | — |

- 已有测试（`business-events-interpret.test.tsx`、`business-events.test.tsx`、`variable-costing.test.tsx`、`variable-costing-keys.test.tsx`、`fixed-asset-depreciation.test.tsx`、`fixed-asset-depreciation-keys.test.tsx`、`fixed-asset-depreciation-units.test.tsx`、`fixed-asset-depreciation-races.test.tsx`）断言一个不改。已覆盖的行在 PR 正文写出对应测试名；缺的行补组件测试（h 用可控延迟动态导入，仿 `account-interpret-loading.test.tsx`）。PR 正文列“页面 × 行 → 测试名”。
- `abortKey` 在共用按钮层面另有一个组件测试：计数变化时在途请求被中止、面板仍在；首次挂载不中止；不传时无影响。

## 冲突域

专属：上述三页的文件与各自测试；删除 `management/use-opener-follows-busy.ts`；`ai-interpret/interpret-button.tsx` 与 `ai-interpret/interpret-panel.tsx` 中**只加** `abortKey`（§4）。共用（只追加）：`scripts/test-shard-weights.json`（新测试文件才需要）。不改：`use-interpret.ts`、服务端、演示回答、文案键、教材共享面、`Dimensions`、`accounts/**` 与 `/management/support-allocation`（甲、乙线）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 三页文件中 `MutationObserver`、`querySelector`、`closest(`、`onClickCapture`、`useOpenerFollowsBusy`、`isDisabledOpener` 均为零；`use-opener-follows-busy.ts` 已删除；共用代码的 diff 只有 `abortKey`（§4） | grep 结果与共用文件 diff 写入 PR 正文 |
| 2 | 已有 8 个测试文件断言不变且通过；只改等待写法，逐行说明 | 测试运行 + 改动说明 |
| 3 | §5 表每个“页面 × 行”（含 a′、i 的两条路径、j、k）有组件测试；`abortKey` 有共用层测试 | 组件测试 |
| 4 | 文案键与演示回答零 diff；V2 的 `title` 用 `variableCosting.explain`；前后截图一致（除 V2 的悬停提示） | diff + 截图 |
| 5 | 键盘与焦点（Tab、Enter、Esc 后焦点回到 ✦；离开时的取消不抢焦点）不变；中英双语、红绿主题抽查 | 真实浏览器慢测或现有慢测 |
| 6 | 按 §4 字节上限表：三页 chunk 各 ≤ +96 B、三页路由各 ≤ +144 B（均允许缩小）；`_interpret-button` chunk ≤ +48 B，其余计入它的路由各 ≤ +48 B 并全部列出；面板 chunk 与路由 `src/ai-interpret/interpret-panel.tsx` 各 ≤ +96 B；首屏与其余 ±0 | bundle-measure |
| 7 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8） | PR 正文 |
| 8 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 9 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查三页的 a、a′、c、d、f（规则 16） | QA 回执 |
| 10 | [S58 DoD](S58.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选 | PR 正文 |

## 性能、可读性、R3

- 行为与请求次数不变；删除观察器后无持续的 DOM 回调。
- 可读性：文案不变；三页的提示条件各为一行表达式，升降沿判断写成一个具名小函数并注明对应的旧触发点。见 [S58 可读性](S58.md#可读性三份任务书共同要求)。
- R3：需要（行为等价改造，且改共用按钮）。迁移：无。

## 不在范围

新增解读范围；改文案、提示条件或面板样式；统一三页的提示规则；`abortKey` 以外的共用按钮改动；其他早于 D1115 的页面（另列 Backlog）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1122 | AI-30 设计：<br>① 行为等价 = 现有测试与断言一个不改；三页按各自现状改接线（§1–§3），不采用统一的“answered 非空”规则；E1、V1、F2 原样保留；<br>② 业务事件：基准在 `onToggle`、发送开始、取消、`open: false` 时取 `shownStatus.current`（页面自己的 `useLayoutEffect` 在子组件报告之后更新，即用户点击时看到的状态），不读回调时的 `detail.status`；保留字段集的 Esc 处理；不往 `target` 加字段，不加回调；<br>③ 变动成本：`onToggle` 记基准，`onPanel.pending` 驱动 `blocked`，文字复用 `variableCosting.explain`，不新增文案键（V2）；删 `use-opener-follows-busy.ts`；<br>④ 折旧：`pending` 由真变假且 `answered` 非空时清提示；离开时用 `abortKey` 取消（D1124）；删观察器与 `querySelector`；<br>⑤ §5 表逐页逐行有组件测试（h 模块在途，k 同一提交内发送与刷新）；三页 chunk 各 ≤ +96 B、三页路由各 ≤ +144 B，均允许缩小；首屏 ±0；其余见 D1124 ③；需独立 QA；本项是 S58 共用 DoD 中规则 11 的例外：三页按各自现状验收，不按统一的提示规则 | 设计（PO 提议；① 为 TL 决定） | 本文；S58 D1118、D1119；D1099；D1106；D1110；D1115；TL 对丙线 E1–F2 的裁定 |
| D1124 | 共用按钮加可选属性 `abortKey`：<br>① 值变化（首次挂载不算）时面板在同一次提交内执行与“取消”按钮相同的 `focus.claim()`、`cancel()`；不传时行为不变；`use-interpret.ts` 不改；<br>② 随 AI-30 同一 PR，只供折旧页替换 D1099 的 DOM 点击；<br>③ `_interpret-button` chunk ≤ +48 B；依 D1113 ①，三页以外计入 `_interpret-button.js` 的路由各 ≤ +48 B，并在 PR 中全部列出；面板 chunk 与面板路由 `src/ai-interpret/interpret-panel.tsx` 各 ≤ +96 B；首屏 ±0 | 设计 / 预算（TL 决定，PO 定名与上限） | 本文 §4；D1099；D1113 ①；TL 对 F1 的裁定 |
