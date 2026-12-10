# AI-27 科目解读（S57）

- 本文设计 D1104（PO 提议，待评审）。排入 [S57](S57.md) 第 ② 项，乙线；乙线先做 ⓪ AI-27a（D1106）。
- 基线：main `47ba719`（解读范围 54、迁移 036、首屏 151,404 B）。开工时重核“现状”，不符时以实际为准，并在 PR 正文写明。
- 只读，不加迁移，不改仓储、SQL 与科目校验；实现中发现需要，停下报 PO 与 TL（D685）。独立 QA：**需要**（新增解读范围与界面入口）。

## 来由

“每个页面都有 AI”（D1085 高优先级）。科目表是会计入门第一课：类别、正常余额方向、备抵科目、控制科目与能否手工记账。科目页（`/accounts`）只列编码、名称、类别与状态，这些规则藏在编辑器里，而月结教学公司的内置科目编辑器被禁用，学员连看都看不到。本项在每行加 ✦，回答“这个科目是什么、余额通常在哪边、为什么不能手工记账、它抵减谁”。

## 现状（main `47ba719`，行号开工时实测）

- **页面**：`web/src/Accounts.tsx` 的 `AccountRows`（约 219–315 行）列出编码、名称（内置科目带“· 内置”）、类别、状态与“编辑”按钮；超过 100 行时虚拟滚动（`useVirtualizer`，行高 44）。内置科目在 `closeMode = "monthly-teaching"` 的公司中“编辑”被禁用（约 299 行），所以 ✦ 必须在行上，不能放在编辑器里。
- **契约**：`core/src/contracts/master-data.ts:33–70`：`category`（5 类）、`reportGroup`（17 组）、`normalSide`、`purpose`（`general` / `control` / `clearing` / `suspense`）、`controlModule`（AP、AR、INVENTORY、ASSET、BANK、TAX、LEASE、IC 或 null）、`contraOf`、`manualAllowed`、`active`、`cashFlowClass`（null 或缺省表示按 `reportGroup`，D843）、`revision`、`builtin`。
- **校验**（`core/src/domain/master-data.ts` 约 123–190 行）：
  - `control` 必须有 `controlModule` 且 `manualAllowed = false`；非 `control` 的 `controlModule` 必须为 null。
  - 备抵科目必须为 `general`，母科目同类别、`general`、本身不是备抵科目、余额方向为类别默认方向，备抵科目方向与母科目相反。
  - 有备抵子科目的科目必须为 `general`、不是备抵科目、方向为类别默认方向。
  - **既无母科目也无子科目的 `general` 科目可以使用非默认方向**——这是“资产类科目借方余额”这类全称说法的反例。
  - 类别默认方向：ASSET / EXPENSE → DEBIT，其余 → CREDIT。
- **读取**：`infra/src/storage/master-data-accounts.ts`：`account(company, code)` 读当前行；`contraChildren(company, code)` 按 `contra_of` 读子科目，**无 ORDER BY**（应用层按编码排序）。
- **区别**：已有的 `ledgerAccount` 范围（AI-25）解读的是某科目某月的**明细账余额**；本项解读的是**科目主数据本身**，不读余额，两者不合并。

## 设计（D1104）

### 1. 请求

新范围 `chartAccount`：`{ kind: "chartAccount", code, revision }`，外层仍带公司。`code` 用 `accountCodeSchema`，`revision` 为页面该行显示的版次。格式不符 → 400，不调 AI。

### 2. 服务端（一次只读事务）

- 新只读应用函数：在**一次**读事务内调用 `repo.account`（不带 `at`）、母科目的 `repo.account` 与 `repo.contraChildren`，读取公司的 `closeMode`；不新写 SQL。
- 科目不存在 → 404；版次 ≠ 请求的 `revision` → 409（`CONFLICT`）；均不调 AI。
- 子科目按编码升序，至多 20 个，余数计入 `omittedChildren`。

### 3. 上下文（白名单，逐键断言）

| 键 | 内容 |
| --- | --- |
| `code`、`name`、`category`、`reportGroup`、`normalSide`、`purpose`、`controlModule`、`manualAllowed`、`active`、`builtin` | 原值 |
| `defaultSide` | 由类别推出的默认方向（与校验函数同一算法，导出复用，不复制） |
| `cashFlowClassOverride` | 原值；null 表示按报表分组 |
| `editableHere` | `!(builtin && closeMode === "monthly-teaching")`，与页面“编辑”按钮同一判据 |
| `contraOf` | 母科目 `{ code, name, category, normalSide }` 或 null |
| `contraChildren` | 每项 `{ code, name, normalSide, active }`，≤ 20；`omittedChildren` |

**不发**：`revision`、`closeMode` 原值、余额与任何分录数据、公司名称。科目页隐私文字与面板披露逐字一致（S57 规则 2）。

### 4. 演示回答与论断清单（S57 规则 7）

回答顺序：先说类别与正常余额方向，再说用途与能否手工记账，最后说备抵关系（S57 可读性）。

| 论断 | 成立条件（由逐行数据判定） | 反例（测试输入） |
| --- | --- | --- |
| “正常余额在借方 / 贷方” | 取 `normalSide` | — |
| “与该类别的默认方向一致” | `normalSide = defaultSide` | 无备抵关系的 `general` 资产科目设为 CREDIT：说“与默认方向相反”，不出现“资产类科目余额在借方”这类全称句 |
| “是控制科目，由 X 模块过账，不能手工记账” | `purpose = control` | `general` 且 `manualAllowed = false`：只说“不允许手工记账”，不提模块与“控制科目” |
| “允许手工记账” | `manualAllowed = true` | 控制科目不出现 |
| “是 Y 的备抵科目，余额方向与其相反” | `contraOf ≠ null` | 无母科目不出现 |
| “有 N 个备抵科目” | `contraChildren` 非空，N = 列表长度 + `omittedChildren` | 无子科目不出现 |
| “已停用” | `active = false` | 启用科目不出现 |
| “内置科目，本公司按月结教学不可编辑” | `editableHere = false` | 非教学公司的内置科目不出现“不可编辑” |
| 现金流量分类 | 只在 `cashFlowClassOverride ≠ null` 时说“单独指定为 …” | null 时不说“单独指定” |

`clearing` 与 `suspense` 各说一句含义（清算 / 暂记，期末应为零），只在对应用途下出现。演示测试对每个反例输入断言不出现对应句子。

### 5. 状态转换（S57 规则 5）

每行一个 `InterpretButton`，`key = 公司 + code`（不含版次，版次变化走“已更新”）；页面只用 D1106 的 `onPanel` 记录“哪一行的面板打开、是否在途、已回答基准”，不观察 DOM。

| 状态 | 触发 | ✦ | 说明 |
| --- | --- | --- | --- |
| 列表已渲染 | 科目页数据就绪 | 每行可用 | `aria-label` 带科目编码 |
| 某行面板打开 | 点该行 ✦ | 该行 ✦ 可用（再按即收起）；**其他行 ✦ `aria-disabled`**，`title`“先收起当前解读” | 页面同时至多一个面板（面板是固定在右侧的同一位置） |
| 解读中 | `onPanel.pending = true` | 该行 ✦ 也 `aria-disabled`（规则 12） | 面板内“取消”与 Esc / “收起”仍可用 |
| 编辑器打开 | `editing ≠ null` | 不受影响 | 不与解读互斥；保存后版次变化走“已更新” |
| 换一行 | 先收起（Esc、“收起”或再按该行 ✦），再点另一行 ✦ | — | 收起即卸载面板并中止在途请求，回答丢弃；新面板从空白开始 |
| 已更新 | `answered` 非空且其 `revision` ≠ 该行当前版次 | — | 面板上方标“科目已更新，请重新解读” |
| 409 / 404 / 其他 4xx | — | — | 通用 `AiErrorBar`，无“已更新” |
| 虚拟滚动 | 面板打开的行滚出视口 | — | 页面用 `rangeExtractor` 把该行始终保留在渲染范围内，按钮不卸载，面板不消失 |

### 6. 异步事件 × 状态表（S57 规则 11）

- **业务键** = `公司 + code + revision`（页面当前键取该行当前数据）；**请求实例**由共用 hook 判定（D1106 ③）；**已回答基准** = `onPanel.answered`。
- 提示 ⇔ `answered ≠ null` 且其业务键 ≠ 该行当前业务键。发送开始、失败、收起、卸载时 `answered = null`，所以都不显示提示。

| # | 事件（可达路径） | 期望 | 组件测试要点 |
| --- | --- | --- | --- |
| a1 | 解读科目 X 在途时，在编辑器中保存 X（版次 n → n+1），然后放行 | 回答显示，并标“已更新” | 放行前断言无回答；放行后断言回答文字与提示都在 |
| a2 | 解读 X 在途时按 Esc 收起，点 Y 的 ✦ 并发送；放行 X 的请求，再放行 Y | 只显示 Y 的回答；任何时刻都不出现 X 的回答 | 两个挂起请求，先放 X 后放 Y |
| b | 同键迟到：解读 X、按“取消”、再发送 X；先放行第一次，再放行第二次 | 第一次的回答不被采纳（面板仍在等待）；第二次的被采纳 | 两个回答文字不同，以区分 |
| c | “已更新”后再按发送并成功 | 发送开始即隐藏提示与旧回答；回答到达后无提示（基准 = n+1 = 当前） | 断言发送后、放行前提示已消失 |
| d | “已更新”后再按发送并失败（409 或 500） | 错误条；无回答、无提示；该行 ✦ 恢复可用 | — |
| e | 等待中把焦点移到编辑器的名称输入框，再放行 | 回答显示；`document.activeElement` 仍是该输入框 | — |
| f | 有回答（或有提示）时收起再打开同一行 | 面板空白、无提示、不自动发送 | 断言打开后无请求发出 |
| g | 解读在途时在外壳切换公司，再放行 | 新公司列表中没有任何面板与回答；旧请求已中止 | 按钮 key 含公司，卸载即中止 |

每行一个用可控挂起请求（先发出、后放行）的组件测试；PR 正文列“行 → 测试名”。

## 冲突域

专属：`Accounts.tsx`、`web/src/accounts/**`、`pages/accounts.css`、`ai-interpret-scopes/chart-account.ts`、新只读应用函数、演示回答与披露文件。共用（只追加）：解读注册文件（后合并者把范围总数加一）、`scripts/test-shard-weights.json`。只导出不改逻辑：`master-data.ts` 中类别默认方向的函数（若尚未导出）。不改：仓储、SQL、科目校验规则、教材共享面；AI-27a（D1106）合并后不再改 `interpret-panel.tsx`、`interpret-button.tsx`、`use-interpret.ts`。

AI-27a 是本线的首个 PR，单独成 PR、先合并，内容与验收见 [S57 D1106](S57.md#决定)；本项的界面 PR 建在它之后。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 一般、控制（AR）、清算、暂记、备抵子科目、有 25 个备抵子科目的母科目各一例：上下文逐键等于白名单（子科目按编码排序、20 个 + `omittedChildren = 5`）；序列化上下文不出现 `revision`、余额或公司名称 | 服务端单测 |
| 2 | 不存在 404；版次不符 409；格式错误 400；均不调 AI | 服务端单测 |
| 3 | `editableHere` 与页面“编辑”按钮禁用状态在四种组合（内置 / 非内置 × 教学 / 非教学）下一致 | 服务端单测 + 组件测试 |
| 4 | 论断清单逐条由数据判定；每个反例输入下不出现对应句子 | 演示测试 |
| 5 | 状态表与异步事件表每行一个组件测试（含 a2 的换行、b 的同键迟到、e 的焦点已离开面板时不抢回、g 的切换公司）；同时至多一个面板；隐私文字与面板披露一致；超过 100 行时面板打开的行滚出视口后面板不消失 | 组件测试 |
| 6 | 中英双语、红绿主题、键盘（Tab 到 ✦、Enter 打开、Esc 关闭后焦点回到该行 ✦）；390 px 真实 Chrome 实测几何：编码、类别与按钮不跨行、页面无横向溢出（规则 3） | 真实浏览器慢测 |
| 7 | 首屏 ±0；`Accounts` 路由与 chunk 各 ≤ +1,180 B；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 8 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；未列出的变化已有决定号（规则 10） | PR 正文 |
| 9 | 合并前在最终 head 手动触发 Full 并全绿（D1085 ⑥） | Full run 链接 |
| 10 | 独立 QA 本人在真实 Windows Chrome 走查一个控制科目与一个备抵科目（D1084） | QA 回执 |

## 性能、可读性、R3

- 一次只读事务，至多 2 次主键读 + 1 次子科目读；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：`Accounts` 路由 = 行内 ✦ 与面板接线 ≈ 450 B、隐私文字（中英）≈ 350 B、“已更新”提示 ≈ 200 B、文案键 ≈ 120 B，余量 60 B，合计 ≤ 1,180 B；chunk 同；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。第一次请求评审前实测；至多补放宽一次。
- 可读性：见 [S57 可读性](S57.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

科目余额与发生额解读（已由 `ledgerAccount` 覆盖）；整张科目表解读；改科目校验；科目编辑器内的 ✦。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1104 | AI-27 设计：<br>① 新范围 `chartAccount`，请求 `{code, revision}`，✦ 在科目页每行“编辑”旁；<br>② 一次只读事务读科目、母科目与备抵子科目（按编码排序、≤ 20 + 余数）及公司月结方式；不存在 404、版次不符 409，均不调 AI；<br>③ 上下文白名单见 §3，含 `defaultSide` 与 `editableHere`（与页面同一判据），不发版次与余额；<br>④ 方向论断只由 `normalSide` 与 `defaultSide` 判定，不用类别全称句；控制科目论断只在 `purpose = control` 下出现；<br>⑤ 带状态表与 a–g 异步事件表：按钮 key = 公司 + 编码；同时至多一个面板，换行须先收起；“已更新”只由 D1106 `answered` 的版次与该行当前版次判定；虚拟滚动保留面板所在行；<br>⑥ 预算首屏 ±0、`Accounts` 路由与 chunk 各 ≤ +1,180 B、面板 ≤ +450 B，其余 ±0；AI-27a（D1106）为本线首个 PR | 设计（PO 提议） | 本文；S57 D1101；D1085；D1102 |
