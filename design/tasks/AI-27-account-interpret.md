# AI-27 科目解读（S57）

- 本文设计 D1104（PO 提议，待评审）。排入 [S57](S57.md) 第 ② 项，乙线。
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

| 状态 | 触发 | ✦ | 说明 |
| --- | --- | --- | --- |
| 列表已渲染 | 科目页数据就绪 | 每行可用 | `aria-label` 带科目编码 |
| 解读中 | 请求在途 | 页面全部行 ✦ 禁用（`use-opener-follows-busy.ts`） | 规则 12 |
| 编辑器打开 | `editing ≠ null` | 可用 | 不与编辑互斥；保存后版次变化走“已更新” |
| 换一行 | 点另一行的 ✦ | 可用 | 面板换为新科目的回答 |
| 已更新 | 列表刷新后该行版次 ≠ 解读的版次，或该科目不在当前列表中 | — | 面板标“科目已更新，请重新解读” |
| 409 / 404 / 其他 4xx | — | — | 通用 `AiErrorBar`，`interpret-panel.tsx` 不改 |
| 虚拟滚动 | 被解读的行滚出视口 | — | 面板由页面持有，不随行卸载 |

### 6. 异步事件 × 状态表（S57 规则 11）

请求键 = `公司 + code + revision`；页面当前键 = 同一科目在当前列表中的 `公司 + code + revision`。

| # | 事件 | 期望 |
| --- | --- | --- |
| a | 请求在途时编辑保存该科目（版次 +1），或点另一行 ✦ | 前者：回答显示并标“已更新”；后者：旧回答不被采纳 |
| b | 先解读 A 再解读 B，A 的回答后到 | 不采纳 A |
| c | “已更新”后重发成功 | 提示消失 |
| d | 重发失败（含 409） | 显示错误条；“已更新”仍由键判定 |
| e | 等待中焦点离开面板（如移到编辑器） | 回答照常显示 |
| f | 收起面板再打开 | 回答与提示由键重算 |
| g | 切换公司 | 面板清空；旧公司迟到回答不被采纳 |

每行一个用可控挂起请求的组件测试；PR 正文列“行 → 测试名”。

## 冲突域

专属：`Accounts.tsx`、`web/src/accounts/**`、`pages/accounts.css`、`ai-interpret-scopes/chart-account.ts`、新只读应用函数、演示回答与披露文件。共用（只追加）：解读注册文件（后合并者把范围总数加一）、`scripts/test-shard-weights.json`。只导出不改逻辑：`master-data.ts` 中类别默认方向的函数（若尚未导出）。不改：仓储、SQL、科目校验规则、教材共享面、`interpret-panel.tsx`、`interpret-button.tsx`。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 一般、控制（AR）、清算、暂记、备抵子科目、有 25 个备抵子科目的母科目各一例：上下文逐键等于白名单（子科目按编码排序、20 个 + `omittedChildren = 5`）；序列化上下文不出现 `revision`、余额或公司名称 | 服务端单测 |
| 2 | 不存在 404；版次不符 409；格式错误 400；均不调 AI | 服务端单测 |
| 3 | `editableHere` 与页面“编辑”按钮禁用状态在四种组合（内置 / 非内置 × 教学 / 非教学）下一致 | 服务端单测 + 组件测试 |
| 4 | 论断清单逐条由数据判定；每个反例输入下不出现对应句子 | 演示测试 |
| 5 | 状态表与异步事件表每行一个组件测试；隐私文字与面板披露一致；超过 100 行时被解读行滚出视口面板不消失 | 组件测试 |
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
| D1104 | AI-27 设计：<br>① 新范围 `chartAccount`，请求 `{code, revision}`，✦ 在科目页每行“编辑”旁；<br>② 一次只读事务读科目、母科目与备抵子科目（按编码排序、≤ 20 + 余数）及公司月结方式；不存在 404、版次不符 409，均不调 AI；<br>③ 上下文白名单见 §3，含 `defaultSide` 与 `editableHere`（与页面同一判据），不发版次与余额；<br>④ 方向论断只由 `normalSide` 与 `defaultSide` 判定，不用类别全称句；控制科目论断只在 `purpose = control` 下出现；<br>⑤ 带状态表与 a–g 异步事件表；预算首屏 ±0、`Accounts` 路由与 chunk 各 ≤ +1,180 B、面板 ≤ +450 B，其余 ±0 | 设计（PO 提议） | 本文；S57 D1101；D1085；D1102 |
