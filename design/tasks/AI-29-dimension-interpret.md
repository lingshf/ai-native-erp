# AI-29 维度配置解读（S58）

- 本文设计 D1121 与 D1123（PO 提议，待评审）。排入 [S58](S58.md) 第 ② 项，乙线。
- 基线：main `b7e81ce`（解读范围 57、迁移 036、首屏 151,493 B）。开工时重核“现状”，不符时以实际为准，并在 PR 正文写明。
- 只读，不加迁移，不改仓储、SQL、维度解析与校验；实现中发现需要，停下报 PO 与 TL（D685）。独立 QA：**需要**（新增解读范围与界面入口）。

## 来由

“每个页面都有 AI”（D1085）。凭证过账时最常见的报错之一是维度：“必须填成本中心”“该科目不允许带项目”“固定值冲突”“维度组合不允许”。这些规则配置在维度页（`/dimensions`）的六类配置里，页面只列编码、名称与启用状态，规则本身藏在编辑器中。本项在每行加 ✦，回答“这一行是什么、过账时起什么作用、何时生效”。

## 现状（main `b7e81ce`，行号开工时实测）

- **页面**：`web/src/Dimensions.tsx`（129 行）按类别切换六类配置：维度 `dimension`、维度值 `value`（须先选所属维度）、科目结构 `structure`、默认值 `defaults`、派生规则 `derivation`、平衡规则 `balance`。`dimensions/dimension-pane.tsx` 按游标分页（每页 100，`LoadMoreButton` 载入更多），超过 100 行时虚拟滚动（`useVirtualizer`，行高 44）；`dimension-table.tsx` 每行有编码、名称（无名称的类别显示类别名）、启用、“编辑”。
- **契约**（`core/src/contracts/dimensions.ts`）：六类共有 `revision`、`active`、`from`、`to`；`dimension {code, name}`；`value {dimension, code, name}`；`defaults {code: LEDGER 或科目编码, values}`；`derivation {code, when, values, mode: fill | replace}`；`structure {code: 科目编码, required, optional, forbidden, allowed ≤ 100, fixed, conditionals ≤ 100}`；`balance {code: LEDGER, dimension, account}`。
- **过账语义**（`core/src/domain/dimensions.ts:88–95`、`dimension-resolution.ts`、`dimension-structure.ts`）：
  - 依次应用：默认值（先 LEDGER、再该科目）→ 主数据 → 凭证头 → 行（手填）→ 派生规则；科目结构只在启用且过账日在其生效区间内时最后应用。后者覆盖前者。
  - 派生 `fill` 只填**尚未出现的维度键**：键已存在即跳过，即使其值是明确的空（null）；`replace` 覆盖。同一次解析中两条派生写同一维度的不同值即报错。
  - 科目结构的固定值：**只与凭证行上手填的值冲突**——行上明确给了该维度（`Object.hasOwn`，含明确的空）且不等于固定值时报错；默认值、主数据、凭证头与派生给出的值则被固定值**覆盖**，不报错（`dimension-structure.ts applyStructure`）。
  - 科目结构的其余规则：`required` 与命中的 `conditionals.required` 结果必须非空；`forbidden` 的键不得出现；`allowed` 非空时结果须匹配其中一种组合。
  - 平衡规则（`dimensionBalance`）：先要求整张凭证借贷平衡；规则不存在、停用或过账日不在生效区间内 → **不生成任何平衡行，也不检查清算科目**。规则适用时：清算科目须存在、启用、与规则一致且用途为 `clearing`，否则报引用错误；每一行都须带该维度；按该维度的每个值汇总净额，**只对净额不为零的值**各生成一条到清算科目的平衡行。
- **读取**：`infra/src/storage/dimensions.ts:98–105` 的 `dimension(company, kind, code, dimension)` 按主键读一行；科目用现有 `account(company, code)`。
- **S57 范式**：AI-27（`accounts/account-interpret.tsx`）的行内 ✦、唯一面板、`onPanel` / `onToggle`、虚拟列表保留面板行（#851 修复后保留每段未渲染区高度）。本项把其中的行面板与虚拟窗口代码搬到共用位置后直接使用（D1123，见“冲突域”）。

## 设计（D1121）

### 1. 请求

新范围 `dimensionConfig`：`{ kind: "dimensionConfig", configKind, code, dimension?, revision }`，外层仍带公司。`configKind` 为六类之一；`dimension` 仅当 `configKind = value` 时必填，其余必须缺省；`code` 按类别用现有编码 schema。格式不符 → 400，不调 AI。

### 2. 服务端（一次只读事务）

- 新只读应用函数，与 AI-27 `chart-account.ts` 同形：在**一次**读事务内先读公司（`repo.company`），再读该行，再至多读一个关联对象：`value` 读母维度；`structure`、科目级 `defaults` 读科目 `code`；`balance` 读科目 `account`。不新写 SQL。
- 公司不存在 → 404；该行不存在 → 404；版次 ≠ 请求的 `revision` → 409（`CONFLICT`）；均不调 AI，也不再读关联对象。关联对象不存在时上下文对应键为 `null`（不报错，论断见 §4）。
- **主键读次数（含公司检查，与 AI-27 口径一致）**：

| 情形 | 读取顺序 | 次数 |
| --- | --- | --- |
| 成功：`dimension`、`derivation`、账簿级 `defaults`（`code = LEDGER`） | 公司 → 该行 | 2 |
| 成功：`value`、`structure`、科目级 `defaults`、`balance` | 公司 → 该行 → 关联对象（无论是否存在） | 3 |
| 公司不存在（404） | 公司 | 1 |
| 该行不存在（404）或版次不符（409） | 公司 → 该行 | 2 |
| 格式错误（400） | — | 0 |

### 3. 上下文（白名单，按类别逐键断言）

| 类别 | 键 |
| --- | --- |
| 共有 | `configKind`、`code`、`active`、`from`、`to` |
| `dimension` | `name` |
| `value` | `name`；`parent`：`{ code, name, active }` 或 null |
| `structure` | `account`：`{ code, name, category, purpose, active }` 或 null；`required`、`optional`、`forbidden`、`fixed`；`allowed` 前 20 个组合 + `omittedAllowed`；`conditionals` 前 20 条 + `omittedConditionals` |
| `defaults` | `scope`：`ledger` 或 `account`；`account`（仅科目级）同上或 null；`values` |
| `derivation` | `when`、`values`、`mode` |
| `balance` | `dimension`；`account` 同上或 null |

- 规则中引用的维度与维度值只发编码，不另读名称（保证读取有界）。
- **不发**：`revision`、公司名称、任何余额或凭证数据。页面隐私文字与面板披露逐字一致（规则 2），披露逐项列出“配置编码与名称、规则内容、关联的维度或科目的编码与名称”。

### 4. 演示回答与论断清单（规则 7）

回答顺序：先说这一行是什么，再说过账时起什么作用，最后说生效区间与状态（S58 可读性）。

| 论断 | 成立条件（由逐行数据判定） | 反例（测试输入） |
| --- | --- | --- |
| “过账到科目 A 时必须带维度 X” | `structure` 且 X ∈ `required` | X 只在 `optional` 中：只说“可选” |
| “当 W 时还必须带 Y” | X 来自某条 `conditionals` | 无 conditionals 时不出现“当…时” |
| “不得带维度 X” | X ∈ `forbidden` | 空 `forbidden` 不出现 |
| “固定为 V：默认值、主数据、凭证头与派生给出的值都会被 V 覆盖” | `fixed` 含该键 | — |
| “凭证行上手填了别的值（包括明确填空）会报冲突” | `fixed` 含该键 | 不得说成“凭证头上的不同值会报冲突”或“任何来源的不同值都会报冲突”（演示测试断言这两句不出现） |
| “固定值会覆盖行上手填的值” | **不允许**（行上手填不同值实际报冲突） | 任一含 `fixed` 的结构 |
| “只允许列出的 N 种组合” | `allowed` 非空，N = 列出数 + `omittedAllowed` | `allowed` 为空时不出现，也不说“任意组合都可以” |
| “只填尚未出现的维度；已出现的（即使明确为空）不改” | `mode = fill` | 不得说成“只填空值”或“值为空时也会填”；`replace` 时不出现 |
| “覆盖已有值” | `mode = replace` | `fill` 时不出现 |
| “账簿级默认，可被科目默认及之后的来源覆盖” | `defaults` 且 `scope = ledger` | 科目级默认说“科目 A 的默认” |
| “规则启用且过账日在 from 至 to 之间时，按维度 D 的每个值汇总净额，只对净额不为零的值生成到清算科目 A 的平衡行；每行都须带 D” | `balance` 且 `active = true` | 不得说“每个值都生成平衡行”；`active = false` 时只说“已停用，不生成平衡行” |
| “科目 A 不是启用的清算科目，规则适用时过账会报引用错误” | `balance`、`active = true`，且 `account` 为 null、停用或 `purpose ≠ clearing` | 启用的清算科目不出现；`active = false` 的规则即使科目无效也**不说会报错**（规则不适用时不检查科目） |
| “科目 A 不存在” | 关联科目为 null | 科目存在时不出现 |
| “已停用” | `active = false` | 启用行不出现 |
| “目前生效 / 已失效” | **不允许**（上下文不含当前日期）；只说“生效区间 from 至 to” | 任一行 |

演示测试对每个反例输入断言不出现对应句子。

### 5. 状态转换（规则 5）

每行一个 `InterpretButton`（在“编辑”旁，`ariaLabel`“解读 <编码>”），`key = 公司 + 类别 + 所属维度 + code`（不含版次）；页面只用 `onPanel`、`onToggle` 记录“哪一行的面板打开、是否在途、已回答基准”，不观察 DOM。

| 状态 | 触发 | ✦ | 说明 |
| --- | --- | --- | --- |
| 列表已渲染 | 数据就绪 | 每行可用 | — |
| 某行面板打开 | 点该行 ✦（`onToggle` 同步认领，D1115） | 该行可用（再按收起）；其他行 `blocked`“先收起当前解读” | 同时至多一个面板 |
| 解读中 | `onPanel.pending = true` | 该行 `aria-disabled`（规则 12） | 面板内“取消”与 Esc / “收起”仍可用 |
| 编辑器打开 | `editing ≠ undefined` | 不受影响 | 保存后版次变化走“已更新” |
| 已更新 | `answered` 非空且其 `revision` ≠ 该行当前版次 | — | 面板上方标“配置已更新，请重新解读” |
| 切换类别或所属维度 | 页面换 pane | — | pane 卸载即收起并中止在途请求 |
| 载入更多 / 刷新 | `LoadMoreButton` 或“刷新” | 不受影响 | 面板所在行仍在列表中时面板不消失、不重发；刷新后该行消失则面板卸载 |
| 409 / 404 / 其他 4xx | — | — | 通用 `AiErrorBar`，无“已更新” |
| 虚拟滚动 | 面板所在行滚出视口 | — | 保留该行（照 AI-27 修复后的写法：保留每段未渲染区高度），面板不消失 |

### 6. 异步事件 × 状态表（规则 11、13）

- **业务键** = 公司 + 类别 + 所属维度 + code + revision；**请求实例**由共用 hook 判定；**已回答基准** = `onPanel.answered`。
- 提示 ⇔ `answered ≠ null` 且其业务键 ≠ 该行当前业务键。

| # | 事件（可达路径） | 期望 | 组件测试要点 |
| --- | --- | --- | --- |
| a1 | 解读 X 在途时，在编辑器中保存 X（版次 n → n+1），再放行 | 回答显示并标“已更新” | 放行前断言无回答 |
| a2 | 解读 X 在途时按 Esc 收起，点 Y 的 ✦ 并发送；先放行 X，再放行 Y | 只显示 Y 的回答 | 两个挂起请求 |
| a3 | 解读 X 在途时切换到另一类别（或另一所属维度），再放行；然后切回 | 任何时刻都不出现 X 的回答；切回后无面板 | pane 卸载即中止 |
| b | 同键迟到：解读 X、按“取消”、再发送 X；先放行第一次，再放行第二次 | 第一次不被采纳；第二次被采纳 | 两个回答文字不同 |
| c | “已更新”后再发送并成功 | 发送开始即隐藏提示与旧回答；回答到达后无提示 | 发送后、放行前提示已消失 |
| d | “已更新”后再发送并失败（409 或 500） | 错误条；无回答、无提示；该行 ✦ 恢复可用 | — |
| e | 等待中把焦点移到编辑器的名称输入框，再放行 | 回答显示；焦点仍在该输入框 | — |
| f | 有回答（或有提示）时收起再打开同一行 | 面板空白、无提示、不自动发送 | 打开后无请求发出 |
| g | 解读在途时在外壳切换公司，再放行 | 新公司页面没有面板与回答；旧请求已中止 | 按钮 key 含公司 |
| h | 首次点 X 的 ✦ 后面板模块尚未就绪：① 点 Y 的 ✦；② 再按 X 的 ✦ 收起；③ 切换类别；各自再放行模块 | ① 只有 X 的面板，Y 为 `blocked`；② 不出现面板；③ 新 pane 无面板 | 可控延迟动态导入（规则 13） |
| i | X 的面板打开（有回答）时点“载入更多”，新页数据到达 | 面板与回答仍在，不重发、无提示 | 断言无新解读请求 |

每行一个用可控挂起请求或可控模块加载的组件测试；PR 正文列“行 → 测试名”。

## 冲突域

专属：`Dimensions.tsx`、`web/src/dimensions/**`、`ai-interpret-scopes/dimension-config.ts`、新只读应用函数、演示回答与披露文件。共用（只追加）：解读注册文件（后合并者把范围总数加一）、`scripts/test-shard-weights.json`。不改：仓储、SQL、`core/src/domain/dimension*.ts`、教材共享面、`use-interpret.ts`、`interpret-panel.tsx`、`interpret-button.tsx`（丙线改后两者，D1124）。

### 共用行面板与虚拟窗口（TL 决定，D1123）

- AI-27 的 `useRowPanel`（`accounts/account-interpret.tsx`）与 `keepRow`、`windowRows`（`accounts/account-window.ts`）在本 PR 中泛化后移到共用位置，维度页直接使用，**不另写一份**：
  - `web/src/ai-interpret/use-row-panel.ts`：`useRowPanel(company, keys)`，以行键（字符串）代替 `AccountDto`；
  - `web/src/ui/pinned-window.ts`：`usePinnedWindow(rows, pinnedIndex)`，含 `keepRow`、`windowRows`，按 44 px、overscan 5、超过 100 行才虚拟，与现状相同。
- 可改文件（仅为这次搬移与改调用）：`Accounts.tsx`、`accounts/account-interpret.tsx`、`accounts/account-window.ts`（可删除）、`accounts/account-rows.tsx`。科目页行为不变，**AI-27 的测试与断言一个不改**（只允许改 import 路径）。
- 搬移作为 PR 中**单独的重构提交**，排在维度功能提交之前；该提交自身通过 typecheck 与科目页全部测试，PR 正文写出它的 SHA 与“行为不变”的证据（科目页测试列表）。
- 字节上限（D1123）：`Accounts` chunk ≤ +96 B，允许缩小；`Accounts` 路由 ≤ +160 B（若 Rollup 把共用代码拆成新 chunk，路由计入它）。若出现新的共用 chunk：`Dimensions` chunk 与该共用 chunk 的增量合计 ≤ +1,180 B（与原上限相同，不另加）；首屏上限由 +4 B 改为 ≤ +48 B，只容许入口 mapDeps 为新 chunk 增加一个文件名与下标（PR 附入口 diff）。未拆出新 chunk 时首屏仍 ≤ +4 B（D1113 ②）。按 bundle-measure 同时列出 `--route Accounts=+160` 与 `--chunk Accounts=+96`。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 六类各一例（另含：值的母维度、结构的科目、科目级默认的科目、平衡的科目各缺失一例；`allowed` 25 个与 `conditionals` 25 条各截为 20 + 5）：上下文逐键等于白名单；序列化上下文不出现 `revision` 与公司名称 | 服务端单测 |
| 2 | 公司不存在 404；行不存在 404；版次不符 409；格式错误（含 `value` 缺 `dimension`、非 `value` 带 `dimension`）400；均不调 AI；主键读次数与 §2 表逐行相等（含公司读：2 / 3 / 1 / 2 / 0） | 服务端单测（计数仓储） |
| 3 | 论断清单逐条由数据判定；每个反例输入下不出现对应句子；含 `fixed` 的结构不出现“覆盖行上手填的值”“凭证头上的不同值会报冲突”；停用的平衡规则不出现“会报引用错误” | 演示测试 |
| 4 | 状态表与异步事件表 a1–i 每行一个组件测试；同时至多一个面板；隐私文字与面板披露一致 | 组件测试 |
| 5 | **规则 14**：真实 Chrome 慢测，在 150 行的维度值列表中打开第 3 行面板（共用的固定右侧抽屉 `.ai-interpret`，宽屏时外壳为它右侧留白），滚到底再滚回：① 列表 `scrollHeight` 打开前后相等；② 滚到同一目标（第 120 行顶端）时，面板关闭与打开两种情况下列表的 `scrollTop` 与 `clientHeight` 分别相等；③ 滚回后第 3 行的 ✦ `getBoundingClientRect()` 位于列表视口（滚动容器矩形）内；④ 仍是同一个抽屉（同一元素、未重挂、回答仍在），且其矩形位于页面视口内。不断言抽屉在列表矩形内。PR 附实测数值 | 真实浏览器慢测 |
| 6 | 中英双语、红绿主题、键盘（Tab 到 ✦、Enter 打开、Esc 关闭后焦点回到该行 ✦）；390 px 真实 Chrome 实测几何：编码与按钮不跨行、页面无横向溢出（规则 3） | 真实浏览器慢测 |
| 7 | 首屏 ≤ +4 B（仅限入口 mapDeps 新增一个下标，PR 附入口 diff，D1113 ②；拆出共用 chunk 时按 D1123 ≤ +48 B）；`Dimensions` chunk（含可能拆出的共用 chunk）≤ +1,180 B；`Accounts` chunk ≤ +96 B、路由 ≤ +160 B（D1123）；路由增量 = chunk 增量 + `_interpret-button.js` 字节（D1113 ①）；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 7a | 共用行面板与虚拟窗口的搬移是单独提交；AI-27 测试与断言零改动（只改 import）；维度页不含第二份 `keepRow` / `windowRows` / `useRowPanel` | 提交 SHA + 测试 + grep |
| 8 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；未列出的变化已有决定号（规则 10） | PR 正文 |
| 9 | 合并前在最终 head 手动触发 Full 并全绿（D1085 ⑥） | Full run 链接 |
| 10 | 独立 QA 本人在 Demo 窗口外、真实 Windows Chrome 走查一个科目结构（含固定值）与一条平衡规则（D1084、规则 16） | QA 回执 |
| 11 | [S58 DoD](S58.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选 | PR 正文 |

## 性能、可读性、R3

- 一次只读事务，至多 3 次主键读（含公司）；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：`Dimensions` chunk = 行内 ✦ 与唯一面板接线 ≈ 450 B、隐私文字（中英）≈ 350 B、“已更新”提示 ≈ 200 B、文案键 ≈ 120 B，余量 60 B，合计 ≤ 1,180 B；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。第一次请求评审前实测；至多补放宽一次。
- 可读性：见 [S58 可读性](S58.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

按某张凭证解释维度解析结果（需要凭证上下文，另议）；维度值的使用次数与余额；整页或整类配置的汇总解读；编辑器内的 ✦；改维度规则或校验。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1121 | AI-29 设计：<br>① 新范围 `dimensionConfig`，请求 `{configKind, code, dimension?, revision}`，✦ 在维度页六类配置每行“编辑”旁；<br>② 一次只读事务先读公司，再读该行与至多一个关联对象（母维度或科目）；主键读含公司 2 或 3 次（§2 表）；公司或行不存在 404、版次不符 409，均不调 AI；关联对象缺失时上下文为 null；<br>③ 上下文按类别白名单见 §3，规则内引用的维度只发编码，`allowed` 与 `conditionals` 各 ≤ 20 + 余数；不发版次；<br>④ 论断由数据判定：固定值只与行上手填值冲突、覆盖其他来源；`fill` 跳过已出现（含明确为空）的键；平衡行只在规则启用且在生效区间内、只对净额非零的值生成，清算科目只在规则适用时检查；不得说“目前生效 / 已失效”；<br>⑤ 按钮 key = 公司 + 类别 + 所属维度 + 编码；同时至多一个面板（`onToggle` 认领）；“已更新”只由 `answered` 的版次判定；带 a1–i 异步事件表（含 h 模块在途、i 载入更多）；虚拟列表保留面板行，真实 Chrome 几何慢测按 AC5（✦ 在列表视口内、同一抽屉在页面视口内、同一滚动目标下比较）；<br>⑥ 预算首屏 ≤ +4 B（仅 D1113 ②；拆出共用 chunk 时见 D1123）、`Dimensions` chunk ≤ +1,180 B、路由按 D1113 ①、面板 ≤ +450 B，其余 ±0 | 设计（PO 提议） | 本文；S58 D1118、D1119；D1085；D1106；D1110；D1113；D1115；AI-27 `chart-account.ts` |
| D1123 | AI-29 复用 AI-27 行面板（TL 决定）：<br>① `useRowPanel`、`keepRow`、`windowRows` 泛化后移到 `ai-interpret/use-row-panel.ts` 与 `ui/pinned-window.ts`，作为 AI-29 PR 中单独的重构提交；AI-27 断言不改，维度页不另写一份；<br>② AI-29 可改 `Accounts.tsx`、`accounts/account-interpret.tsx`、`accounts/account-window.ts`、`accounts/account-rows.tsx`，仅限搬移与改调用；<br>③ `Accounts` chunk ≤ +96 B（允许缩小）、路由 ≤ +160 B；拆出新共用 chunk 时，它与 `Dimensions` chunk 增量合计 ≤ +1,180 B，首屏 ≤ +48 B 仅限入口 mapDeps 新增该文件名与下标；未拆出时首屏仍 ≤ +4 B | 设计 / 预算（TL 决定，PO 定位置与上限） | 本文“冲突域”；D1104 ⑤；D1113；S58 首屏余量 3,207 B |
| D1125 | AI-29 一次性预算放宽（依据 D1123 拆出的共用 chunk，构建名随 Rollup 取模块名，评审时为 `_pinned-window`，终版为 `_use-row-panel`）：<br>① `Dimensions` chunk 与该共用 chunk 增量合计 ≤ +1,640 B（原 ≤ +1,180 B）；<br>② `Accounts` 路由 ≤ +560 B（原 ≤ +160 B）；<br>③ 其余上限不变，首屏仍 ≤ +48 B（D1123）；以 Linux bundle-measure 为准，超出须再报 TL，不得自行调整。<br>理由：共用代码单独成块后多出导入导出绑定，并失去压缩上下文（`Accounts` chunk 只省约 0.7 KB，新块约 1.25 KB）；维度页实际新增约 909 B，仍在原 1,180 B 内；不改 `manualChunks` | 预算（TL 决定） | 本文 AC7 与“性能、可读性、R3”（至多补放宽一次）；D1113；D1123 |
