# REFAC-45：拆分期间关闭页的贸易准入 `TradePeriodAdmission`（不改行为）

- Sprint：S36（[计划](S36.md)）
- 类型：重构（web 页面；期间关闭 → 贸易与税模块准入）
- 优先级：P2
- 决定：[D688](S36.md#s36-期间决定)。不改行为：DOM、请求、`sessionStorage` 读写顺序、焦点、键盘、离开守卫、Hook 序列、组件边界、chunk 归属都不变；`TradePeriodAdmission` 拆到 ≤ 80 行，Hook 全部留在组件内，保存流程与渲染区抽出。详见“范围与决定”1–8。
- 建议分支：`refac-45-split-trade-period-admission`
- 来源：[S36 任务与验收](S36.md#任务与验收)、② 存量；本任务书不放宽。
- 模板：[REFAC-41](REFAC-41-business-event-editor-split.md)、[REFAC-44](REFAC-44-master-settings-split.md)。
- 迁移：**不加**。
- 浏览器时段：**不需要申请**。行为等价由 R3、R4 在 jsdom 中证明；R4 与构建在本机运行，D442 时段进行中须停下（[S36 泳道](S36.md#泳道按冲突域)）。
- 数据：只用虚构数据；不读取真实旧账、4173 账套或 `.bak` 文件。

## 为什么是它

- 按 [S30 统一量法](S30.md#s30-统一量法)（D615），`TradePeriodAdmission` **188** 行、3 层（内含具名函数 `save` 58 行、`clearPending` 10 行），与 S36 功能任务写入域不相交（[S36 选题依据](S36.md#选题依据可复现main-5794792)）。
- 它保护一条容易出错的流程：先把确认写入 `sessionStorage` 并回读，再发 `PUT`，响应丢失时可凭存档重试。拆开后各段职责更清楚，后续税结算设计如要在准入页加内容，评审面更小。
- 月度税结算的设计（[TAX-DES](TAX-DES-monthly-tax-settlement-design.md)）在本任务合并前不改这个文件。

## 现状（main `5794792`）

- `packages/web/src/TradePeriodAdmission.tsx` 共 **199** 行，最后一次改动为 `0d2cdd3`（REFAC-06b，[#251](https://github.com/lingshf/ai-native-erp/pull/251)）。
- **导出**只有 `TradePeriodAdmission`（`:11-199`，props 解构与类型 `:11-25`）；唯一的导入方是 `PeriodClose.tsx:2`，渲染于 `:52`。路由 chunk 为 `src/PeriodClose.tsx`（`App.tsx:59-60` 懒加载）。
- **Hook 序列**（`useInvoiceLeaveGuard` 在调用处展开，`trade-invoices/use-invoice-leave-guard.ts:8-52`）：
  1. `useQueryClient` `:29`
  2. `useState`（`loaded`，初始化函数读取并校验 `sessionStorage`）`:30-41`
  3. `useState` ×4（`modules`、`reason`、`pending`、`busy`）`:42-45`
  4. `useRef`（`running`）`:46`
  5. `useState`（`error`）`:47-49`
  6. `useInvoiceLeaveGuard` `:51-54`：`useRef`（`latest`）、`useRef`（`history`）、`useLayoutEffect`（无依赖）、`useLayoutEffect`（依赖 `[guard.busy, guard.unsaved, message]`）
  7. `useEffect`（`lock(...)`，依赖 `[busy, dirty, pending, lock, loaded.failed]`）`:55-58`
  共 13 项。
- **存储键**：`erp.tradePeriod.v1.${company}.${period.month}` `:26`。
- **`clearPending`** `:59-68`：删除并回读，失败设 `trpt.storage`，返回布尔值。
- **`save`** `:69-127`：
  - 守卫 `:70`（正在运行，或没有存档且理由为空或未改动，则返回）；
  - 组装命令（有存档则用存档）、写入 `sessionStorage` 并回读，失败设 `trpt.storage` 并返回 `:71-91`；
  - 设 `pending`、`busy`，清 `error` `:92-95`；
  - `PUT /api/v1/periods`，回执的月、状态、版本号 +1、模块集合不符则当作失败 `:97-104`；
  - 成功：`clearPending`，清 `pending`、`reason`，模块恢复为 `period.modules`，`invalidateQueries(["close-periods", company])`，`onSaved()` `:105-111`（`:108` 有“为什么”注释）；
  - HTTP < 500：`clearPending`，清 `pending`，设 `master.error`，刷新查询 `:113-121`；其余失败设 `trpt.unknown` `:122`；
  - `finally` 复位 `running`、`busy` `:123-126`。
- **渲染**：`FastTab` `:129-144`（`summary` 为 `trade`、`tax` 两个 `Badge`，含仅供读屏的状态文字）；`TeachingTip` `:145-150`；`fieldset` `:151-196`（`disabled` 条件 `:153`）：说明、两个模块勾选（存档中禁用）`:156-172`、理由输入 `maxLength={160}` `:173-182`、`MessageBar` `:183-187`、保存 / 重试按钮 `:188-195`。
- **重复**：`[...x].sort().join()` 三处（`:50` 两次、`:102`）；`(["trade", "tax"] as const)` 两处（`:132`、`:156`）。
- **产品代码中的随机值与时间**：没有 `randomUUID`、`Math.random`、`Date.now`、`new Date(`。
- **测试**：`packages/web/test/trade-period-admission.test.tsx`（270 行；起始 `/#/period-close?company=DEFAULT&month=2026-01`，`:13`；`fetch` 桩 `mockApi` `:22`；用例 `:95`、`:111`、`:123`、`:132`、`:180`、`:248`），另有 `period-close.test.tsx`（300 行）。
- **新目录**：`packages/web/src/trade-period-admission/` 在 `5794792` 上不存在。

## 范围与决定

1. **只拆不改**：不改 DOM、请求、`sessionStorage` 的读写与回读顺序、焦点、键盘、离开守卫、文案与样式；不修缺陷。发现疑似缺陷时在 PR 正文记录并报协调者，另开 Backlog。
2. **Hook 序列不变**：上面 13 项的调用顺序与依赖源文本都不变，全部留在 `TradePeriodAdmission`（R5a）。`useState` 的初始化函数可以把函数体原文搬进模块级函数（例如 `loadPending(key, company, month)`），调用处改为 `useState(() => loadPending(key, company, period.month))`；这是参数源文本唯一允许的变化，PR 正文贴两侧原文。不得包成新的自定义 Hook。
3. **组件边界不变**：`PeriodClose.tsx` 无 diff；新抽出的组件是无 Hook、无状态的函数组件，不加 `memo`、不加 `key`。
4. **建议拆法**（不强制）：
   - 存储：`loadPending`（`:31-40`）、`writePending(key, body)`（`:84-87` 的写入与回读）、`removePending(key)`（`:61-62` 的删除与回读）放到 `trade-period-admission/pending-storage.ts`；`setError("trpt.storage")` 留在调用方。
   - 保存：`save` 的函数体搬成模块级的 `async function saveAdmission(context)`，以参数接收 `running`、`pending`、`reason`、`dirty`、`modules`、`period`、`company`、`key`、`client`、`onSaved` 与各个 setter；不是 Hook。组件内只留 `const save = () => saveAdmission({ … })`。
   - 渲染：`AdmissionBadges`（`:132-143` 的 `summary` 内容）与 `AdmissionFields`（`:155-195`，`fieldset` 的子节点）。`FastTab`、`TeachingTip`、`fieldset` 本身与其 `disabled` 表达式留在 `TradePeriodAdmission`。
   按 S30 统一量法，具名内层函数的行计入外层，所以 `save`、`clearPending` 只有搬到组件外才能减少行数。
5. **重复抽取**：`[...x].sort().join()` 三处，按 ④ 抽成纯函数（例如 `sameModules(a, b)`），三处都改用它，比较结果不变；PR 正文贴三处两侧原文。`(["trade", "tax"] as const)` 两处可以抽成具名常量，也可以不抽，写明理由。
6. **签名不变**：`TradePeriodAdmission` 的导出名、props 名称与类型不变。
7. **文件布局**：`TradePeriodAdmission.tsx` 保留组件；新文件放在 `packages/web/src/trade-period-admission/`（[S36 泳道](S36.md#泳道按冲突域) D）。新文件不从 `../TradePeriodAdmission.tsx` 导入运行时值；新文件之间单向无环（R5d）。
8. **不改的路径**：`PeriodClose.tsx`、`trade-invoices/use-invoice-leave-guard.ts`、`leave-guard-history.ts`、`packages/web/src/**` 其余文件、`packages/web/test/**`、`packages/core/**`、`packages/infra/**`、`docs/**`、CSS、`scripts/test-shard-weights.json`。

## 冲突域

写入域：`packages/web/src/TradePeriodAdmission.tsx` 与新目录 `packages/web/src/trade-period-admission/`。与 REFAC-44、INV-B 与各设计任务都不相交，可以并行。TAX-DES 若提出改准入页的切片，须排在本任务合并之后。

## 验收

### base 失败、head 通过

量法用 [S30 统一量法](S30.md#s30-统一量法)（命令见“可读性”）；base 为最终送审 head 的实际合并基（当前 `5794792`）。

| 编号 | 检查 | base `5794792` | head 要求 |
| --- | --- | --- | --- |
| R6a | 函数长度（不计空行与纯注释行，外层含内层） | `TradePeriodAdmission` **188**（失败）；`save` 58 | `TradePeriodAdmission` ≤ 80；`TradePeriodAdmission.tsx` 与新文件中每个函数 ≤ 80 |
| R6b | 嵌套深度 | `TradePeriodAdmission` 3、`save` 3（已满足） | 每个函数 ≤ 3（保持） |
| R6c | 文件行数（`(Get-Content <file>).Count`） | `TradePeriodAdmission.tsx` **199** | `TradePeriodAdmission.tsx` ≤ **120**；新文件各 ≤ **150** |

上表 head 要求都是**硬上限**，由设计角色按决定 4 估定（拆后组件约 65 行），未经试拆实测。实测超出即停下，报设计角色与协调者；不得自行放宽，也不得为凑数字机械拆分。是否调整由 TL 决定，并记入 PR。

### 两侧都须成立的不变量

- **R1 范围**：`git diff --name-only <base>...<head>` 只含 `TradePeriodAdmission.tsx` 与 `trade-period-admission/` 下的新文件；决定 8 所列路径 diff 为空。不加迁移。
- **R2 导出不变**：用 `@babel/parser` 解析，`TradePeriodAdmission.tsx` 的导出名集合两侧都为 `["TradePeriodAdmission"]`，签名源文本相同（只归一空白）；`PeriodClose.tsx` 无 diff。`npm run typecheck`、`npm run check` 通过。
- **R3 既有测试原样通过**：`npx vitest run --project web` 全部通过；测试文件 diff 为空。PR 正文附汇总行原文，base 与 head 各一次。
- **R4 DOM、请求、存储、焦点、键盘等价**（送审证据；驱动不提交，不加常驻 CI 用例）：
  - **驱动**：临时 jsdom 脚本（`web` 项目），在 base 与 head 上按同一序列操作；渲染 `App`，起始同 `trade-period-admission.test.tsx:13`。`fetch` 桩返回固定夹具：公司（同 `:33-47`）、2026-01 期间（`open`，`modules` 为空，`revision` 1）；`PUT /api/v1/periods` 可返回正确回执、模块不符的回执、409 `CONFLICT` 信封、挂起，或以 `TypeError` 拒绝（模拟响应丢失）。
  - **记录**：除 [REFAC-41 R4](REFAC-41-business-event-editor-split.md#两侧都须成立的不变量)所列各项外，另以委托包装记录 `Storage.prototype.setItem`、`getItem`、`removeItem` 的调用序列（键、值）与 `window.confirm` 的调用（桩返回值按步骤固定）。可以用 `vi.spyOn` 让某一步的 `setItem` 或 `removeItem` 抛错。
  - **每步采样与夹具确定性**：同 REFAC-41 R4（不出现随机值与当前时间，冻结 `Date`，夹具 SHA-256 两次独立重建相同，不满足不送审）。本组件没有产品代码随机值。
  - **判定**：base 与 head 逐步、逐项、逐字节相同，并且**直接断言**下列期望值。预期值由设计角色从 `5794792` 源码推出，**未用驱动在 base 上实测**；开发须先在 base 上跑通，任一条不成立即停下报协调者与设计角色，不得改断言迁就，也不得改产品代码。语言 zh，公司 `DEFAULT`。
    1. **初始**：两个模块都未勾选；两个 `Badge` 都是 `warning`；保存按钮 `disabled`（`:191`）。
    2. **保存成功**：勾选“贸易”并填理由：按钮可用；点击后存储调用依次为 `setItem(key, 命令)`、`getItem(key)`，之后才有 1 次 `PUT /api/v1/periods`，请求体为 `{ company, month, revision: 1, status: "open", reason, confirmed: true, modules: ["trade"] }`（`:75-87`）；挂起期间 `fieldset` 为 `disabled`；回执正确后依次 `removeItem(key)`、`getItem(key)`，理由清空，重新请求期间列表。
    3. **写入失败**：让 `setItem` 抛错：出现 `trpt.storage` 的 `danger` 提示，没有 `PUT`（`:88-90`）。
    4. **响应丢失**：`PUT` 以 `TypeError` 拒绝：出现 `trpt.unknown` 的 `warning` 提示；存档保留；勾选与理由为 `disabled`（`:161`、`:179`）；按钮文字为“重试”；点“重试”发出与上次逐字节相同的请求体。
    5. **回执不符**：回执模块与请求不同：同断言 4 的 `trpt.unknown`（`:98-104`、`:122`）。
    6. **HTTP 409**：出现 `master.error` 的 `danger` 提示；存档被删除；重新请求期间列表（`:113-121`）。
    7. **恢复存档**：挂载前写入合法存档：勾选与理由取自存档且为 `disabled`，按钮为“重试”；写入非法 JSON：出现 `trpt.storage`，`fieldset` 为 `disabled`（`loaded.failed`，`:153`）。
    8. **离开守卫**：有未保存的勾选时点击应用内链接：`window.confirm` 调用 1 次；桩返回 `false` 时地址不变（`:51-54`）。
    9. **已关闭期间**：期间为 `closed` 且无存档：`fieldset` 为 `disabled`（`:153`）。
    10. **键盘**：Tab 顺序（按 DOM 顺序列出可聚焦元素）在初始态与断言 4 之后两侧相同；本组件没有主动聚焦代码，焦点记录两侧都为空。
    驱动另跑一遍 en、教学模式开与关各一遍，只比两侧相同。
  - **PR 正文附**：驱动全文与步骤清单；两侧输出的 SHA-256 与比较结果；直接断言 2、4、7 的逐步输出原文（含存储调用序列）；驱动原件的字节 SHA-256。
- **R5 结构规则**（静态）：
  - **R5a Hook 序列**：PR 正文列出 base 与 head 中 `TradePeriodAdmission` 的 Hook 调用序列（`useInvoiceLeaveGuard` 在调用处展开），附参数与依赖源文本（只归一空白）。两侧逐行相同，唯一例外是决定 2 的 `useState` 初始化函数；base 一侧须与“现状”的 13 项一致。
  - **R5b 新组件与模块级函数无 Hook**：新文件中没有任何 `use*` 调用；附 Babel AST 检查脚本输出。
  - **R5c 原文搬移**：下列各项两侧逐字比较，只归一缩进，并且变量引用改为同名参数；决定 5 的 `sameModules` 替换是仅有的例外，PR 正文逐处贴出两侧原文：
    - `loaded` 初始化函数体（`:31-40`）、`clearPending` 体（`:60-67`）、`save` 体（`:70-126`）；
    - `fieldset` 的 `disabled` 表达式（`:153`）、勾选与理由输入的全部属性（`:158-169`、`:175-181`）、按钮的 `disabled`、`onClick` 与文字（`:191-194`）；
    - `Badge` 的 `tone` 与读屏文字（`:133-141`）、`MessageBar` 的 `tone` 与条件（`:183-187`）。
  - **R5d 依赖方向**：新文件不从 `../TradePeriodAdmission.tsx` 导入运行时值；新文件之间单向无环；附导入图。
- **R6 尺寸**：见上表；PR 正文列出超过 60 行的函数，附行数与最深层数（base 与 head 两列）。
- **R7 打包字节**：用 `scripts/measure/bundle-measure.mjs`（写明脚本所在提交 SHA；`5794792` 上该文件最后一次改动为 `6156759`），base 取最终送审 head 的实际合并基，合并基变了就重测。预算（未列出项为 ±0；预期增长按 [PROC-11](S36.md#proc-11-模板条款) 写明估算方法）：

  | 项 | manifest 键 | 上限 | 依据 |
  | --- | --- | --- | --- |
  | 首屏 | — | **±0**（D454，`--d454`） | 改动文件不在首屏闭包 |
  | 期间关闭页路由 | `src/PeriodClose.tsx` | ≤ **+450 B**（硬上限） | 估定，见下 |
  | 期间关闭页入口 chunk | `src/PeriodClose.tsx` | ≤ **+450 B** | 同上 |
  | CSS 与其他路由、共用 chunk | 全部 | ±0 | 不改 CSS，只导入 |

  命令参数：`--route src/PeriodClose.tsx=+450 --chunk src/PeriodClose.tsx=+450 --d454`。估算：REFAC-28 拆 263 行实测 +450 B（gzip），按行数比例本任务约 +320 B；本任务的模块级函数要以参数传入较多 setter，取 +450 B。未做试改构建。出现 base 没有的新 chunk、或超出上限，即停下报设计角色与协调者；不得自行放宽，也不得为压字节改变拆分结构或行为。
- **R8 质量门**：R8a 合并前 `npm run typecheck`、`npm run check`、CI-02 预检通过，PR CI 绿；R8b 合并后第一次覆盖该合并提交的 main Full 须绿，失败报协调者，按 D456 暂停后续合并。
- **R9 可读性一节**：PR 正文按下文“可读性”逐项给出改前 / 改后数据。

### 测试命令

```powershell
npx vitest run --project web packages/web/test/trade-period-admission.test.tsx packages/web/test/period-close.test.tsx
npx vitest run --project web
npm run typecheck; npm run check
node scripts/measure/bundle-measure.mjs --base <合并基全 SHA> --head <head 全 SHA> --work <新目录> --route src/PeriodClose.tsx=+450 --chunk src/PeriodClose.tsx=+450 --d454
```

全量 web 测试有失败时，逐个列出失败文件与用例，并附 `--no-file-parallelism` 的串行重跑原文；串行仍失败的按真实失败处理。

## 性能考虑

- 渲染次数不变：组件边界不变，不加 `memo`，Hook 与依赖不变（决定 2、3）。`save` 改为每次渲染新建的箭头函数，与 base 中每次渲染新建的具名函数相同，`onClick` 本来就每次新建。
- 请求次数与时机、存储调用序列不变（R4 断言 2–7）。
- 不跑 Bench。打包变化由 R7 约束。

## 可读性

按[路线图 §5 完成定义](../roadmap.md#5-团队流程) ①–⑥。PR 正文“可读性”一节按下表逐项给出**改前 / 改后**数据。

| 维度 | 要求 | 改前（`5794792`，设计角色实测） | PR 正文改后须列 |
| --- | --- | --- | --- |
| 函数长度（②） | `TradePeriodAdmission.tsx` 与新文件每个函数 ≤ 80 | `TradePeriodAdmission` 188、`save` 58、`clearPending` 10 | 量法对 `TradePeriodAdmission.tsx` 与全部新文件的**完整输出**；超过 60 行的逐个列行数 |
| 嵌套深度（②） | 每个函数 ≤ 3 | `TradePeriodAdmission` 3、`save` 3 | 同一输出第 2 列；超过 2 层的逐个说明 |
| 文件长度（③） | `TradePeriodAdmission.tsx` ≤ 120；新文件各 ≤ 150 | `TradePeriodAdmission.tsx` 199；`trade-period-admission/` 不存在 | `git diff --numstat <base> <head>` 与拆后行数 |
| 重复（④） | 第三次出现即抽取 | `[...x].sort().join()` 3 处；`(["trade", "tax"] as const)` 2 处 | 前者的抽取结果；后者写明抽或不抽及理由 |
| 命名（①） | 新组件、新函数、新文件名表达业务含义；不用 `step1`、`part2`、`helper`、`utils` | — | 新增名称清单，每个一句职责；附 `git diff --name-only <base>...<head> \| grep -i -E "step[0-9]\|part[0-9]\|helper\|util"` 输出（预期为空） |

### 量法

用 [S30 统一量法](S30.md#s30-统一量法) 的 `s30-measure.cjs`。在仓库根目录运行：

```powershell
node <保存位置>\s30-measure.cjs 5794792 packages/web/src/TradePeriodAdmission.tsx
node <保存位置>\s30-measure.cjs <head> packages/web/src/TradePeriodAdmission.tsx @(git diff --name-only --diff-filter=A <base> <head> -- packages/web/src/trade-period-admission)
```

base 完整输出（`行数 / 层数 / 范围 / 名称`）：

```text
188  3  :11-199   TradePeriodAdmission
2    0  :27-28    t
10   2  :59-68    clearPending
58   3  :69-127   save
```

开发在 base 上重跑的输出与上表不符时，先停下报告。

### 其余各条

- **②**：拆后 `TradePeriodAdmission` 只做“Hook → 保存入口 → 外壳（`FastTab`、`TeachingTip`、`fieldset`）→ 字段区”。
- **⑤**：`maxLength={160}` 与 HTTP 状态 `500` 原样保留；不新增未命名数字。
- **⑥**：`:108` 的“为什么”注释随所在语句搬移；不新增注释，除非拆分需要说明“为什么”。不留调试输出。
- **测试耗时**：PR 正文附两个测试文件在 base 与 head 上的耗时（vitest 汇总行原文）；两侧差异 > 20% 时说明原因。

## 用户可见变化

- 无。准入勾选、理由、保存与重试、存档恢复、错误提示、离开确认、中英文与教学提示都不变（R3、R4）。

## 证据要求

- **原始输出固定**：R3 汇总行、R4 两侧输出、夹具两次重建输出、R5 抽取输出、R6 量法输出、R7 测量输出的原文，固定到带修订号的链接，PR 正文给出链接与该文件的 SHA-256。
- **分支清单**：PR 正文附 base 上的条件分支清单及枚举命令 `git grep -n -e "&&" -e "?" -e "if (" -e "catch" 5794792 -- packages/web/src/TradePeriodAdmission.tsx`，并把 R4 直接断言逐一对到分支：存档为空、合法、非法（`:33-39`，断言 1、7）；保存守卫（`:70`，断言 1、2）；写入失败（`:88-90`，断言 3）；回执校验（`:98-104`，断言 5）；`clearPending` 失败（`:64-66`、`:105`、`:118`，没有直接断言时写明原因）；HTTP < 500 与其余失败（`:113-122`，断言 4、6）；`fieldset` 禁用条件（`:153`，断言 2、7、9）；存档中禁用输入（`:161`、`:179`，断言 4、7）；按钮文字（`:194`，断言 4、7）。
- **QA 留证**：QA 在 base、head 两侧实跑 R3 与 R4，并独立重建夹具后，在开发 PR 下发评论（PASS / FAIL、所跑命令、用例数、夹具哈希、对比结果）；时点为评审批准后、合并前；未发不合并。
- **可行性**：设计角色在 `5794792` 上实测了 R6 的 base 数字；R4 直接断言与 R7 base 字节**未实测**，开发先在 base 上跑，不成立或缺数时先停下报告。

## 合并后项

- QA 结论（PR 评论链接）。
- Product/Design 在合并提交上用 S30 统一量法复测，确认 main Full 结果，结论以评论发在开发 PR，并更新 [README 的 S36 一节](README.md)。

## 设计自查

- [x] 冲突域与 REFAC-44、INV-B、各设计任务逐文件不相交；不改 `PeriodClose.tsx`、离开守卫、测试文件、CSS、`docs/` 与分片权重；TAX-DES 若要改本文件，排在本任务之后。
- [x] R6a 有 base 实测值（base 失败）；R6b base 已满足，要求保持；文件 ≤ 120 与 R7 +450 B 为估定硬上限，未试拆、未实测 base 字节，超出即停下由 TL 决定。
- [x] Hook 序列 base 一侧逐项列出（13 项，含 `useInvoiceLeaveGuard` 展开的 4 项）；唯一允许的参数变化是 `useState` 初始化函数体搬出。
- [x] 存储读写顺序、响应丢失后的重试与离开守卫都有直接断言，注明未实测。
- [x] 可读性五项都有要求、改前数据（S30 统一量法完整输出）与改后须列；无用户可见变化。
- [x] 不加迁移，不碰 `scripts/`。
